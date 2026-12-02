import argparse
import hashlib
import json
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description="Independent V5 classroom browser verification")
parser.add_argument("--url", default="http://127.0.0.1:8770/index.html")
parser.add_argument("--chromium", type=Path)
parser.add_argument("--build", default="dist/index.html")
parser.add_argument("--out", default="evidence/independent")
options = parser.parse_args()
root = Path.cwd()
out = root / options.out
out.mkdir(parents=True, exist_ok=True)
pages = dict([
    ("brief", ("共享修理日", (0, 3))),
    ("choose", ("给任务选工具", (3, 6))),
    ("universe", ("AI 数字宇宙", (6, 10))),
    ("prompt-basics", ("写一份可验收的提示词", (10, 14))),
    ("prompt", ("Prompt 工程实验室", (14, 20))),
    ("factcheck", ("用资料复核招募稿", (20, 25))),
    ("skill", ("把核查做成 Skill", (25, 30))),
    ("agents", ("Multi-Agent 指挥中心", (30, 38))),
    ("release", ("谁能批准发布？", (38, 40))),
    ("recap", ("交付一张工作卡", (40, 45))),
])
guide = (root / "presenter-guide.md").read_text(encoding="utf-8")
guide_pages = re.findall(r"^## 第 \d+ 页｜(.+?) · (\d\d)–(\d\d) 分钟", guide, flags=re.M)
assert [(title, (int(start), int(end))) for title, start, end in guide_pages] == list(pages.values())
assert sum(end - start for _, (start, end) in pages.values()) == 45
slides = {}
checks = []
with sync_playwright() as engine:
    chromium = engine.chromium.launch(executable_path=options.chromium, args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    for width, height in [(1440, 900), (1280, 720), (360, 800)]:
        context = chromium.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        for slide_id, (title, (start, end)) in pages.items():
            response = page.goto(options.url + "#" + slide_id, wait_until="networkidle")
            assert response is None or response.ok
            expect(page.get_by_role("heading", level=1)).to_have_text(title)
            expect(page.locator("[data-timing]")).to_have_text(f"{start:02}–{end:02} 分钟")
            assert page.locator("audio,video").count() == 0
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, slide_id)
            slides[f"{width}x{height}/{slide_id}"] = {
                "height": page.evaluate("document.documentElement.scrollHeight"),
                "viewport": height,
                "title": title,
            }
            if slide_id in ("brief", "universe", "prompt", "agents"):
                page.screenshot(path=str(out / f"{width}-{slide_id}.png"), full_page=(width < 500))
        assert not errors, errors
        context.close()
    checks.append("10 slide titles and page schedule match the 45-minute script at three viewports")
    checks.append("30 slide renders, no horizontal overflow, embedded video/audio, or JS exceptions")

    offline = chromium.new_context(viewport={"width": 1280, "height": 720}, offline=True, reduced_motion="reduce")
    page = offline.new_page()
    address = (root / options.build).as_uri()
    page.goto(address + "#universe")
    stage = page.locator('[data-atlas-mode="webgl"]')
    expect(stage).to_be_visible()
    expect(stage.locator("canvas")).to_have_attribute("data-atlas-projection", "perspective")
    for task in ("起草招募", "核实场地", "整理排班"):
        button = page.get_by_role("button", name=task)
        button.click()
        expect(button).to_have_attribute("aria-pressed", "true")
    canvas = stage.locator("canvas")
    before = canvas.get_attribute("data-atlas-camera")
    canvas.focus()
    page.keyboard.press("ArrowLeft")
    assert canvas.get_attribute("data-atlas-camera") != before
    checks.append("offline WebGL perspective, three task paths, and keyboard camera control")

    page.goto(address + "#prompt")
    page.get_by_role("button", name="保存为 A").click()
    page.get_by_role("button", name="按案例生成").click()
    page.get_by_role("button", name="保存为 B").click()
    page.get_by_role("tab", name="版本对比").click()
    expect(page.get_by_role("tabpanel")).to_contain_text("场地待确认")
    page.get_by_role("tab", name="模型样本").click()
    raw = json.loads((root / "src/scenes/prompt-samples.json").read_text(encoding="utf-8"))
    for key in ("A", "B"):
        expect(page.locator(f'[data-sample-output="{key}"]')).to_have_text(raw["runs"][key]["output"], use_inner_text=True)
    page.get_by_role("tab", name="质量检查").click()
    page.get_by_role("button", name="载入冲突反例").click()
    expect(page.get_by_role("tabpanel")).to_contain_text("6 / 6")
    page.get_by_role("button", name="对照 R05").click()
    expect(page.get_by_role("tabpanel")).to_contain_text("社区活动室")
    checks.append("offline editable A/B, actual prior model responses, and R05 contradiction after lexical 6/6")

    page.goto(address + "#factcheck")
    page.locator('[data-choice="3"]').click()
    expect(page.get_by_role("status")).to_contain_text("可以保留")
    for index in range(3):
        page.locator(f'[data-choice="{index}"]').click()
    expect(page.get_by_role("status")).to_contain_text("3/3")
    page.goto(address + "#skill")
    page.get_by_role("button", name="代入本次活动").click()
    expect(page.locator("output")).to_contain_text("通过场地检查")
    page.get_by_role("button", name="跑一次反例").click()
    expect(page.locator("output")).to_contain_text("拦截")
    page.goto(address + "#release")
    page.get_by_role("button", name="批准文案，暂缓发布").click()
    expect(page.get_by_role("status")).to_contain_text("通过")
    checks.append("offline fact check, reusable rule and human release decision")
    offline.close()
    chromium.close()
result = {"artifact_sha256": hashlib.sha256((root / options.build).read_bytes()).hexdigest(),
          "checks": checks, "pages": slides}
(out / "browser.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"sha256": result["artifact_sha256"], "checks": checks, "views": len(slides)}, ensure_ascii=False, indent=2))

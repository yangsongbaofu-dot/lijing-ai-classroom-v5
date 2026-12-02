import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description="Independent replay and live browser acceptance")
parser.add_argument("--chromium", type=Path)
parser.add_argument("--url", default="http://127.0.0.1:8766")
options = parser.parse_args()
root = Path.cwd()
out = root / "evidence/independent"
trace = json.loads((root / "src/scenes/agent-replay.json").read_text(encoding="utf-8"))
address = (root / "dist/index.html").as_uri()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=options.chromium)
    replay = browser.new_context(viewport={"width": 1280, "height": 720}, offline=True, reduced_motion="reduce")
    page = replay.new_page()
    calls = []
    exceptions = []
    page.on("request", lambda request: calls.append(request.url))
    page.on("pageerror", lambda error: exceptions.append(str(error)))
    page.goto(address + "#agents")
    scene = page.locator(".agents")
    expect(scene.get_by_text("真实运行记录回放", exact=True)).to_be_visible()
    expect(scene.locator("[data-agent-source]")).to_contain_text("测试脚本")
    expect(scene.get_by_role("button", name="本机实时")).to_have_count(0)
    play = scene.get_by_role("button", name="播放回放")
    play.click()
    expect(scene).to_have_attribute("data-agent-state", "awaiting-approval", timeout=25000)
    expect(scene.locator("[data-agent-current]")).to_have_attribute("data-agent-current", "20")
    expect(play).to_be_enabled()
    expect(scene.get_by_role("button", name="批准演练稿")).to_have_count(0)
    page.screenshot(path=str(out / "1280-agents-replay-paused.png"))
    step = scene.get_by_role("button", name="单步推进")
    step.click()
    step.click()
    expect(scene).to_have_attribute("data-agent-state", "accepted")
    expect(scene.locator("[data-agent-evidence]")).to_contain_text("暂缓")
    for index in (7, 14, 16, 21):
        scene.locator(f'[data-agent-event="{index}"]').click()
        expect(scene.locator("[data-agent-current]")).to_have_attribute("data-agent-current", str(index))
        expect(scene.locator("[data-agent-evidence]")).to_contain_text(trace["events"][index - 1]["detail"])
    page.screenshot(path=str(out / "1280-agents-replay-evidence.png"))
    page.set_viewport_size({"width": 360, "height": 800})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not [call for call in calls if call.startswith(("http:", "https:"))]
    assert not exceptions, exceptions
    replay.close()

    live = browser.new_context(viewport={"width": 1440, "height": 900})
    page = live.new_page()
    actual = []
    page.on("pageerror", lambda error: exceptions.append(str(error)))
    page.on("response", lambda response: actual.append((response.url, response.status)))
    page.goto(options.url + "/#agents", wait_until="networkidle")
    scene = page.locator(".agents")
    scene.get_by_role("button", name="本机实时").click()
    expect(scene).to_have_attribute("data-agent-mode", "live")
    approve = scene.get_by_role("button", name="批准演练稿")
    expect(approve).to_be_disabled()
    scene.get_by_role("checkbox", name="注入场地错误").check()
    scene.get_by_role("button", name="启动本机运行").click()
    expect(scene).to_have_attribute("data-agent-state", "awaiting-approval", timeout=45000)
    expect(approve).to_be_enabled()
    page.screenshot(path=str(out / "1440-agents-live-paused.png"))
    approve.click()
    expect(scene).to_have_attribute("data-agent-state", "accepted", timeout=10000)
    expect(scene.locator("[data-agent-evidence]")).to_contain_text("暂缓")
    expect(approve).to_be_disabled()
    assert any(url.endswith("/api/runs") and status == 202 for url, status in actual)
    assert any(url.endswith("/decision") and status == 200 for url, status in actual)
    text = scene.locator("[data-agent-source]").inner_text()
    assert trace["id"] not in text, text
    assert not exceptions, exceptions
    page.screenshot(path=str(out / "1440-agents-live-delivery.png"))
    live.close()
    browser.close()

result = {"replayEventCount": len(trace["events"]), "replay": "complete; no network",
          "live": text, "actualHttp": actual, "approval": "paused and resumed from browser", "publish": False}
(out / "agent-browser.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(result, ensure_ascii=False, indent=2))

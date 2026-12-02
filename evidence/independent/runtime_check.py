import json
import time
from pathlib import Path

import httpx

destination = Path("evidence/independent/runtime-review.json")
with httpx.Client(base_url="http://127.0.0.1:8766", timeout=15, trust_env=False) as client:
    health = client.get("/api/health")
    health.raise_for_status()

    def start(fault):
        result = client.post("/api/runs", json={"fault": fault})
        result.raise_for_status()
        return result.json()["id"]

    def state(run_id):
        result = client.get(f"/api/runs/{run_id}")
        result.raise_for_status()
        return result.json()

    def wait_for(run_id, want):
        deadline = time.monotonic() + 40
        while time.monotonic() < deadline:
            current = state(run_id)
            if current["status"] in (want, "failed"):
                assert current["status"] == want, current
                return current
            time.sleep(.25)
        raise AssertionError((want, state(run_id)))

    def decide(run_id, approved):
        return client.post(f"/api/runs/{run_id}/decision", json={"approved": approved})

    approve_id = start(True)
    paused = wait_for(approve_id, "awaiting-approval")
    assert paused["decision"] is None
    time.sleep(.8)
    assert state(approve_id) == paused
    events = paused["events"]
    assert len({event["seq"] for event in events}) == len(events)
    actual_models = [
        event["output"]["responseId"]
        for event in events if event["kind"] == "model"
    ]
    assert len(actual_models) >= 3
    assert len(set(actual_models)) == len(actual_models)
    assert any(event["kind"] == "tool" and "R05" in json.dumps(event["output"]) for event in events)
    assert any(event["node"] == "review" and event["kind"] == "failed" for event in events)
    assert events[-1]["kind"] == "interrupt"
    assert "场地待确认" in paused["draft"]
    decide(approve_id, True).raise_for_status()
    accepted = wait_for(approve_id, "accepted")
    assert accepted["decision"]["publish"] is False
    assert accepted["events"][-1]["node"] == "delivery"
    assert decide(approve_id, True).status_code == 409

    reject_id = start(False)
    assert reject_id != approve_id
    rejected_paused = wait_for(reject_id, "awaiting-approval")
    decide(reject_id, False).raise_for_status()
    rejected = wait_for(reject_id, "returned")
    assert rejected["decision"]["publish"] is False
    assert not any(event["node"] == "delivery" and "draft" in event["output"] for event in rejected["events"])
    cross_origin = client.get("/api/health", headers={"Origin": "https://example.org"})
    assert cross_origin.status_code == 403

report = {
    "endpoint": "http://127.0.0.1:8766",
    "health": health.json(),
    "approval": accepted,
    "return": rejected,
    "checked": ["new real runs", "actual model completion ids", "R05 tool results", "failure and retry",
                "persistent approval pause", "resume", "return without delivery", "no public publishing",
                "duplicate decision conflict", "foreign origin denied"],
}
destination.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"approval": approve_id, "return": reject_id, "modelIds": actual_models,
                  "approvalEvents": len(accepted["events"]), "returnEvents": len(rejected["events"]),
                  "checked": report["checked"]}, ensure_ascii=False, indent=2))

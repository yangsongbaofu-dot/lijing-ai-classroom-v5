"""End-to-end checks against the real local model and LangGraph."""
import argparse
import json
from pathlib import Path
import time

import httpx

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:8766")
parser.add_argument("--record", type=Path, help="Save the genuine approved run as replay JSON.")
options = parser.parse_args()

with httpx.Client(base_url=options.url, timeout=10, trust_env=False) as client:
    response = client.post("/api/runs", json={"fault": True})
    response.raise_for_status()
    run_id = response.json()["id"]

    def snapshot():
        reply = client.get(f"/api/runs/{run_id}")
        reply.raise_for_status()
        return reply.json()

    def until(status):
        deadline = time.monotonic() + 90
        while time.monotonic() < deadline:
            data = snapshot()
            if data["status"] == status:
                return data
            assert data["status"] not in ("failed", "returned"), data
            time.sleep(.2)
        raise AssertionError(f"Expected {status}, got {snapshot()}")

    paused = until("awaiting-approval")
    assert paused["decision"] is None
    events = paused["events"]
    assert [event["seq"] for event in events] == list(range(1, len(events) + 1))
    for node in ("planning", "research", "creation"):
        assert any(event["node"] == node and event["kind"] == "model" and event["output"]["responseId"] for event in events)
    assert any(event["kind"] == "tool" and "R05" in json.dumps(event["output"], ensure_ascii=False) for event in events)
    assert any(event["node"] == "review" and event["kind"] == "failed" for event in events)
    assert "场地待确认" in paused["draft"]
    assert events[-1]["kind"] == "interrupt"

    response = client.post(f"/api/runs/{run_id}/decision", json={"approved": True})
    response.raise_for_status()
    result = until("accepted")
    assert result["decision"]["publish"] is False
    assert result["events"][-1]["node"] == "delivery"
    assert client.post(f"/api/runs/{run_id}/decision", json={"approved": True}).status_code == 409
    if options.record:
        options.record.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{result['id']} {result['model']}: {len(result['events'])} events, approval and delivery PASS")

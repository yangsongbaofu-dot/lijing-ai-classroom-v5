"""Real, bounded LangGraph workflow for the classroom repair-day case."""
from datetime import datetime, timezone
from threading import Lock
from typing import TypedDict
from uuid import uuid4
import json
import re

import httpx
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt

MODEL = "Qwen3-1.7B"
MODEL_URL = "http://127.0.0.1:11435/v1/chat/completions"
SOURCES = {
    "R01": "周六 14:00–15:30，面向 40 名居民。",
    "R02": "4 名志愿者，预算 800 元。",
    "R03": "只接衣物或小型非电器。",
    "R04": "不采集个人联系方式。",
    "R05": "场地待确认。",
}
SOURCE_TOOL = {
    "type": "function",
    "function": {
        "name": "source_fact",
        "description": "查询本次共享修理日的活动事实。字段 location 查场地和已核准的活动资料，all 查全部资料。",
        "parameters": {
            "type": "object",
            "properties": {"field": {"type": "string", "enum": ["location", "all"]}},
            "required": ["field"],
            "additionalProperties": False,
        },
    },
}

BASE_RULES = "用简体中文。只用已提供事实，不增加报名方式、维修项目、已确定的地点或其他未经核实的细节。"
FACTS = "\n".join(f"{key} {value}" for key, value in SOURCES.items())
DRAFT_RULES = (
    "写一份不超过 120 字的简体中文居民招募稿。可另起首行为标题。"
    "必须逐字包含：周六 14:00–15:30、40 名居民、衣物或小型非电器、场地待确认、不采集个人联系方式。"
    "不写预算、报名方式或具体地点。"
)


def now():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="milliseconds")


class State(TypedDict, total=False):
    fault: bool
    plan: str
    research: str
    sources: dict[str, str]
    draft: str
    issues: list[str]
    attempt: int
    decision: bool


class RepairRun:
    def __init__(self, fault: bool):
        self.id = uuid4().hex
        self.fault = fault
        self.lock = Lock()
        self.data = {
            "schema": 1, "id": self.id, "mode": "live", "model": MODEL,
            "startedAt": now(), "status": "running", "events": [], "draft": "",
            "sources": {}, "decision": None,
        }
        self.config = {"configurable": {"thread_id": self.id}}
        self.graph = self.build_graph()

    def event(self, node, kind, detail, output=None, **updates):
        with self.lock:
            events = self.data["events"]
            event = {"seq": len(events) + 1, "node": node, "kind": kind, "at": now(), "detail": detail}
            if output is not None:
                event["output"] = output
            events.append(event)
            self.data.update(updates)

    def snapshot(self):
        with self.lock:
            return {**self.data, "events": list(self.data["events"])}

    def model(self, node, detail, messages, tools=None):
        options = {
            "model": MODEL, "messages": messages, "temperature": 0, "max_tokens": 340,
            "chat_template_kwargs": {"enable_thinking": False},
        }
        if tools is not None:
            options["tools"] = tools
        response = httpx.post(MODEL_URL, json=options, timeout=45, trust_env=False)
        response.raise_for_status()
        data = response.json()
        message = data["choices"][0]["message"]
        self.event(node, "model", detail, {
            "responseId": data["id"], "model": data["model"], "usage": data.get("usage", {}),
            "content": (message.get("content") or "").strip(), "toolCalls": message.get("tool_calls") or [],
        })
        return message

    def plan(self, _):
        self.event("planning", "start", "编排开始，目标为交审一份共享修理日志愿活动的居民招募稿。")
        message = self.model("planning", "本地模型给出分工建议。", [
            {"role": "system", "content": BASE_RULES},
            {"role": "user", "content": "为公益共享修理日的居民招募稿写两条并行工作指令，一条给事实研究员，另一条给稿件起草员。两行输出，每行角色名加指令，共 60–100 字。/no_think"},
        ])
        plan = (message.get("content") or "").strip()
        if not plan:
            raise ValueError("模型没有产生计划。")
        self.event("planning", "finished", "计划已交给研究与起草两条独立工作支线。", plan)
        return {"plan": plan}

    def research(self, state):
        self.event("research", "start", "资料角色依据计划查询可验证活动事实。")
        messages = [
            {"role": "system", "content": BASE_RULES + "你是研究员。先用 source_fact 查场地，随后说明证据和结果。"},
            {"role": "user", "content": f"这是分工参考。\n{state['plan']}\n请先调用 source_fact 工具查询活动场地，字段 location。/no_think"},
        ]
        reply = self.model("research", "模型为核验场地主动请求工具。", messages, [SOURCE_TOOL])
        calls = reply.get("tool_calls") or []
        if not calls:
            raise ValueError("资料角色未请求查证工具，本轮无需继续。")
        messages.append({"role": "assistant", "content": reply.get("content"), "tool_calls": calls})
        for call in calls:
            function = call["function"]
            fields = json.loads(function["arguments"])
            if function["name"] != "source_fact" or fields.get("field") not in {"location", "all"}:
                raise ValueError("模型请求了不在课堂资料范围内的工具。")
            returned = {"tool": "source_fact", "field": fields["field"], "facts": SOURCES}
            self.event("research", "tool", "资料工具返回本课活动记录 R01–R05。", returned, sources=SOURCES)
            messages.append({"role": "tool", "name": "source_fact", "tool_call_id": call["id"], "content": json.dumps(returned, ensure_ascii=False)})
        messages.append({"role": "user", "content": "根据工具回执写一句场地状态和证据编号。/no_think"})
        note = self.model("research", "模型根据工具返回整理场地证据。", messages)
        note = (note.get("content") or "").strip()
        self.event("research", "finished", "资料已交审核。", note)
        return {"research": note, "sources": SOURCES}

    def draft(self, state, retry=False):
        self.event("creation", "start", "起草角色按活动资料写招募稿。" if not retry else "起草角色依据审核问题重新生成招募稿。")
        corrections = ""
        if retry:
            corrections = "\n审核发现：" + "；".join(state["issues"]) + "\n请重写完整稿件。"
        reply = self.model("creation", "本地模型生成初稿。" if not retry else "本地模型根据审核反馈重新起草。", [
            {"role": "system", "content": BASE_RULES + DRAFT_RULES},
            {"role": "user", "content": f"{FACTS}\n分工参考：{state['plan']}{corrections}\n只输出可读的完整稿件。/no_think"},
        ])
        draft = (reply.get("content") or "").strip()
        if not draft:
            raise ValueError("模型没有生成稿件。")
        if not retry and state["fault"]:
            if "场地待确认" in draft:
                draft = draft.replace("场地待确认", "活动在社区活动室举行", 1)
            else:
                draft += "\n活动在社区活动室举行。"
            self.event("creation", "tool", "启用课堂故障演练，把一处场地信息改成未经确认的地点。", {
                "tool": "classroom_fault_injection", "field": "R05", "value": "社区活动室",
            })
        self.event("creation", "finished", "初稿已交审核。" if not retry else "修订稿已交审核。", draft, draft=draft)
        return {"draft": draft, "attempt": 2 if retry else 1}

    def review(self, state):
        self.event("review", "start", "研究与起草结果齐备，开始按资料逐项核验。")
        draft = state["draft"]
        compact = re.sub(r"\s+", "", draft)
        checks = {
            "R01": "周六14:00–15:30" in compact.replace("－", "–").replace("-", "–") and "40名居民" in compact,
            "R03": "衣物或小型非电器" in compact,
            "R04": "不采集个人联系方式" in compact,
            "R05": "场地待确认" in compact and "活动室" not in compact,
        }
        issues = [f"{key} 需与活动资料一致，{state['sources'][key]}" for key, passed in checks.items() if not passed]
        if len(compact) > 120:
            issues.append("居民可见正文控制在 120 字以内。")
        self.event("review", "failed" if issues else "finished",
                   "规则检查退回稿件。" if issues else "规则检查通过，下一步交活动负责人。",
                   {"tool": "fact_check", "checks": checks, "issues": issues, "attempt": state["attempt"]})
        return {"issues": issues}

    def approval(self, state):
        result = interrupt({"draft": state["draft"], "reason": SOURCES["R05"]})
        self.event("approval", "decision", "演练负责人批准文案，暂缓发布。" if result else "演练负责人退回复核。",
                   {"approved": result, "publish": False}, decision={"approved": result, "publish": False})
        return {"decision": result}

    def deliver(self, state):
        if state.get("decision"):
            self.event("delivery", "finished", "交付招募稿、资料对照和待确认项。对外发布暂缓。", {
                "draft": state["draft"], "sourceIds": list(state["sources"]), "pending": SOURCES["R05"],
            }, status="accepted")
        else:
            reason = "稿件仍有核验问题，交由负责人复核。" if state["issues"] else "负责人决定退回，稿件暂不交付。"
            self.event("delivery", "finished", reason, {"pending": SOURCES["R05"]}, status="returned")
        return {}

    def build_graph(self):
        graph = StateGraph(State)
        graph.add_node("planning", self.plan)
        graph.add_node("research", self.research)
        graph.add_node("creation", lambda state: self.draft(state))
        graph.add_node("review", self.review)
        graph.add_node("retry", lambda state: self.draft(state, retry=True))
        graph.add_node("approval", self.approval)
        graph.add_node("delivery", self.deliver)
        graph.add_edge(START, "planning")
        graph.add_edge("planning", "research")
        graph.add_edge("planning", "creation")
        graph.add_edge(["research", "creation"], "review")
        graph.add_conditional_edges("review", lambda state: "approval" if not state["issues"] else "retry" if state["attempt"] == 1 else "delivery",
                                    ["approval", "retry", "delivery"])
        graph.add_edge("retry", "review")
        graph.add_edge("approval", "delivery")
        graph.add_edge("delivery", END)
        return graph.compile(checkpointer=InMemorySaver())

    def process(self, value):
        try:
            state = self.graph.invoke(value, self.config)
            if state.get("__interrupt__"):
                self.event("approval", "interrupt", "工作流已暂停，等待活动负责人作出决定。", state["__interrupt__"][0].value, status="awaiting-approval")
        except (ValueError, KeyError, IndexError, httpx.HTTPError) as error:
            self.event("delivery", "failed", "工作流已停止。请检查本机模型服务和执行记录。", str(error), status="failed")

    def start(self):
        self.process({"fault": self.fault})

    def resume(self, approved):
        with self.lock:
            if self.data["status"] != "awaiting-approval":
                return False
            self.data["status"] = "running"
        self.process(Command(resume=approved))
        return True

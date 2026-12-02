# 共享修理日本机运行

公开和离线 HTML 以真实运行记录回放方式显示指挥中心。实时模式由本机 FastAPI 服务器同时提供课件和 API，模型请求由 Python 发给本机 llama.cpp。两台进程均仅监听 `127.0.0.1`。准备好下列文件后，课堂运行可以断网。

1. 下载并解压 [llama.cpp b12921](https://github.com/ggml-org/llama.cpp/releases/tag/b12921) 的 Windows Vulkan 或 CPU x64 发布包。可用 `llama-server.exe --list-devices` 查看 Vulkan 设备。
2. 下载 [Qwen3-1.7B-Q8_0.gguf](https://huggingface.co/Qwen/Qwen3-1.7B-GGUF/blob/90862c4b9d2787eaed51d12237eafdfe7c5f6077/Qwen3-1.7B-Q8_0.gguf) 并校验 SHA-256 为 `061b54daade076b5d3362dac252678d17da8c68f07560be70818cace6590cb1a`。权重为 1.83 GB，Apache-2.0。
3. 在课件根目录准备 Python 3.12 环境和浏览器构建。

```powershell
uv venv .venv --python 3.12
uv pip install --python .venv/Scripts/python.exe -r runtime/requirements.txt
npm ci
npm run build
```

先在一个 PowerShell 终端用实际的模型路径启动 llama.cpp。Vulkan 使用下列命令，CPU 版把 `99` 换为 `0`。

```powershell
& 'D:/实际路径/llama-server.exe' --model 'D:/实际路径/Qwen3-1.7B-Q8_0.gguf' --host 127.0.0.1 --port 11435 --ctx-size 8192 --parallel 2 --gpu-layers 99 --alias Qwen3-1.7B --reasoning off --cors-origins localhost --no-ui
```

在另一个终端从课件根目录执行：

```powershell
.venv/Scripts/python.exe -m uvicorn runtime.server:app --host 127.0.0.1 --port 8766
```

浏览器访问 `http://127.0.0.1:8766/#agents`。课堂审批仅作用于这份演练稿。仍需由活动负责人核确认发布条件。LangGraph 检查点保存在内存，重启后开启新演练。

```powershell
.venv/Scripts/python.exe -X utf8 runtime/verify.py
```

该命令通过环回接口调用模型和 Agent 编排。它检查规划、并行分支、资料工具、规则退回、再生成、审批和交付。用 `--record src/scenes/agent-replay.json` 可记录新的真实审批轨迹。测试通过 API 在暂停点送入课堂审批决定，它与普通录制流程走同一端点。

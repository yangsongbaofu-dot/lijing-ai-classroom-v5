import replay from './agent-replay.json';

const roles = {
  planning: '任务规划', research: '资料研究', creation: '招募起草',
  review: '规则审核', approval: '演练审批', delivery: '交付',
};

const kinds = {
  start: '开始', model: '模型响应', tool: '工具事件', finished: '完成',
  failed: '退回', interrupt: '等待审批', decision: '已审批',
};

const statuses = {
  ready: '等待播放', running: '进行中', 'awaiting-approval': '等待审批',
  accepted: '文案获批，暂缓发布', returned: '演练稿已退回', failed: '运行失败',
};

export function mountAgents(root) {
  const localAvailable = /^http:\/\/(127\.0\.0\.1|localhost):8766$/.test(location.origin);
  const controller = new AbortController();
  const section = document.createElement('section');
  section.className = 'agents';
  section.setAttribute('aria-label', '共享修理日协作指挥中心');
  section.innerHTML = `
    <header class="agents-v5-head">
      <div><p data-agent-mode>真实运行记录回放</p><h2>招募稿交审工作流</h2></div>
      <div data-agent-modes hidden class="agents-v5-toolbar" role="group" aria-label="运行模式">
        <button type="button" data-mode="replay" aria-pressed="true">运行记录回放</button>
        <button type="button" data-mode="live" aria-pressed="false">本机实时</button>
      </div>
    </header>
    <p class="agents-v5-source" data-agent-source></p>
    <div class="agents-v5-grid">
      <div class="agents-v5-work">
        <ol class="agents-v5-roles" aria-label="工作流角色"></ol>
        <div class="agents-v5-toolbar" data-agent-replay-controls>
          <button type="button" data-agent-play>播放回放</button>
          <button type="button" data-agent-step>单步推进</button>
          <button type="button" data-agent-reset>重置回放</button>
        </div>
        <div class="agents-v5-toolbar" data-agent-live-controls hidden>
          <label><input type="checkbox" data-agent-fault> 注入场地错误</label>
          <button type="button" data-agent-start>启动本机运行</button>
          <button type="button" data-agent-approve>批准演练稿</button>
          <button type="button" data-agent-return>退回修改</button>
        </div>
        <p class="agents-v5-progress" data-agent-progress role="status"></p>
        <div class="agents-v5-log">
          <h3>执行事件</h3>
          <ol data-agent-log aria-label="按时间排序的执行事件"></ol>
        </div>
      </div>
      <section class="agents-v5-evidence" aria-labelledby="agent-evidence-title">
        <h3 id="agent-evidence-title">步骤证据</h3>
        <p data-agent-current="0"></p>
        <div data-agent-evidence></div>
      </section>
    </div>`;
  root.append(section);

  const find = (name) => section.querySelector('[data-agent-' + name + ']');
  const replayControls = find('replay-controls');
  const log = find('log');
  const roleList = section.querySelector('.agents-v5-roles');
  const modeControls = find('modes');
  const progress = find('progress');
  const eventHeading = find('current');
  const evidence = find('evidence');
  const stepButton = find('step');
  const playButton = find('play');
  const startButton = find('start');
  const approveButton = find('approve');
  const returnButton = find('return');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode = 'replay';
  let run = replay;
  let count = 0;
  let selected = 0;
  let timer;
  let pollTimer;
  let activeRequest = false;
  let failure = '';

  modeControls.hidden = !localAvailable;
  for (const [id, name] of Object.entries(roles)) {
    const item = document.createElement('li');
    item.dataset.agentNode = id;
    const label = document.createElement('strong');
    label.textContent = name;
    const state = document.createElement('span');
    item.append(label, state);
    roleList.append(item);
  }

  function statusOf(last) {
    if (mode === 'live') return run?.status ?? 'ready';
    if (!last) return 'ready';
    if (last.kind === 'interrupt') return 'awaiting-approval';
    return count === replay.events.length ? replay.status : 'running';
  }

  function roleState(event) {
    if (!event) return '待执行';
    if (event.kind === 'start') return '进行中';
    if (event.kind === 'model' || event.kind === 'tool') return kinds[event.kind];
    if (event.node === 'delivery' && run.status === 'returned') return '交付取消';
    return kinds[event.kind];
  }

  function showEvent(event) {
    eventHeading.dataset.agentCurrent = String(event?.seq ?? 0);
    eventHeading.textContent = event
      ? '第 ' + event.seq + ' 步 · ' + roles[event.node] + ' · ' + kinds[event.kind]
      : '等待一条执行事件';
    evidence.replaceChildren();
    const detail = document.createElement('p');
    detail.textContent = event?.detail ?? '播放或单步推进，查看真实运行产生的计划、工具和交付资料。';
    evidence.append(detail);
    if (!event) return;

    const time = document.createElement('time');
    time.dateTime = event.at;
    time.textContent = event.at;
    evidence.append(time);
    if (event.output !== undefined) {
      const output = document.createElement('pre');
      output.tabIndex = 0;
      output.setAttribute('aria-label', '执行结果');
      output.textContent = typeof event.output === 'string'
        ? event.output : JSON.stringify(event.output, null, 2);
      evidence.append(output);
    }
  }

  function updateLog(events) {
    while (log.childElementCount > events.length) log.lastElementChild.remove();
    for (const event of events.slice(log.childElementCount)) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.agentEvent = String(event.seq);
      button.textContent = event.seq + ' · ' + roles[event.node] + ' · ' + kinds[event.kind];
      item.append(button);
      log.append(item);
    }
    for (const button of log.querySelectorAll('button')) {
      if (Number(button.dataset.agentEvent) === selected) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
  }

  function render() {
    const events = run?.events.slice(0, count) ?? [];
    const last = events.at(-1);
    const current = events.find((event) => event.seq === selected);
    const state = statusOf(last);
    const canApprove = mode === 'live' && state === 'awaiting-approval' && !activeRequest;
    section.dataset.agentState = state;
    section.dataset.agentMode = mode;
    find('mode').textContent = mode === 'replay' ? '真实运行记录回放' : '本机实时执行';
    find('source').textContent = mode === 'replay'
      ? 'LangGraph + ' + replay.model + '。原始运行 ' + replay.id
        + '，采用课堂故障注入，测试脚本在审批暂停后提交演练决定。'
      : 'LangGraph + ' + (run?.model ?? replay.model) + '。'
        + (run ? '本次运行 ' + run.id + '。' : '启动后使用本机模型。演练审批保留对外发布暂停。');
    replayControls.hidden = mode !== 'replay';
    find('live-controls').hidden = mode !== 'live';
    for (const control of modeControls.querySelectorAll('button')) {
      control.setAttribute('aria-pressed', String(control.dataset.mode === mode));
    }
    playButton.textContent = timer === undefined ? '播放回放' : '暂停回放';
    playButton.disabled = count === replay.events.length;
    stepButton.disabled = count === replay.events.length;
    startButton.disabled = activeRequest || ['running', 'awaiting-approval'].includes(state);
    approveButton.disabled = !canApprove;
    returnButton.disabled = !canApprove;
    const summary = failure || statuses[state] + ' · ' + count + (mode === 'replay' ? ' / ' + replay.events.length : '') + ' 条事件';
    if (progress.textContent !== summary) progress.textContent = summary;
    for (const item of roleList.children) {
      const event = events.findLast((entry) => entry.node === item.dataset.agentNode);
      item.dataset.state = event?.kind ?? 'pending';
      item.lastElementChild.textContent = roleState(event);
    }
    updateLog(events);
    if (eventHeading.dataset.agentCurrent !== String(current?.seq ?? 0)) showEvent(current);
  }

  function stopPlayback() {
    clearInterval(timer);
    timer = undefined;
  }

  function step() {
    if (count >= replay.events.length) return;
    const event = replay.events[count++];
    selected = event.seq;
    if (event.kind === 'interrupt' || count === replay.events.length) stopPlayback();
    render();
    log.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  async function request(path, body) {
    const options = { signal: controller.signal, cache: 'no-store' };
    if (body !== undefined) {
      options.method = 'POST';
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }
    const response = await fetch(path, options);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }

  function setSnapshot(snapshot) {
    const followLatest = selected === (run?.events.at(-1)?.seq ?? 0);
    run = snapshot;
    count = run.events.length;
    if (followLatest) selected = run.events.at(-1)?.seq ?? 0;
  }

  async function poll(id) {
    clearTimeout(pollTimer);
    try {
      const snapshot = await request('/api/runs/' + encodeURIComponent(id));
      if (mode !== 'live' || run?.id !== id) return;
      setSnapshot(snapshot);
      failure = '';
      if (run.status === 'running') pollTimer = setTimeout(() => poll(id), 400);
    } catch (error) {
      if (controller.signal.aborted || mode !== 'live' || run?.id !== id) return;
      failure = '读取本机执行记录失败。正在重试。';
      pollTimer = setTimeout(() => poll(id), 1500);
    }
    render();
  }

  async function startLive() {
    activeRequest = true;
    failure = '';
    render();
    try {
      const result = await request('/api/runs', { fault: find('fault').checked });
      if (mode !== 'live') return;
      run = { id: result.id, status: 'running', events: [] };
      count = selected = 0;
      poll(result.id);
    } catch (error) {
      if (mode === 'live' && !controller.signal.aborted) failure = '启动失败。请检查本机课堂服务后重试。';
    } finally {
      activeRequest = false;
      render();
    }
  }

  async function decide(approved) {
    const id = run.id;
    activeRequest = true;
    failure = '';
    render();
    try {
      const result = await request('/api/runs/' + encodeURIComponent(id) + '/decision', { approved });
      if (mode === 'live' && run?.id === id) setSnapshot(result);
    } catch (error) {
      if (mode === 'live' && !controller.signal.aborted) failure = '提交演练决定失败。请检查本机服务。';
    } finally {
      activeRequest = false;
      render();
    }
  }

  let liveRun;
  modeControls.addEventListener('click', (event) => {
    const next = event.target.closest('button')?.dataset.mode;
    if (!next || next === mode || activeRequest) return;
    if (mode === 'live') liveRun = run;
    stopPlayback();
    clearTimeout(pollTimer);
    mode = next;
    run = mode === 'live' ? liveRun : replay;
    count = mode === 'live' ? run?.events.length ?? 0 : 0;
    selected = mode === 'live' ? run?.events.at(-1)?.seq ?? 0 : 0;
    log.replaceChildren();
    failure = '';
    showEvent(undefined);
    if (mode === 'live' && run?.status === 'running') poll(run.id);
    render();
  });

  log.addEventListener('click', (event) => {
    const button = event.target.closest('[data-agent-event]');
    if (!button) return;
    selected = Number(button.dataset.agentEvent);
    render();
  });

  playButton.addEventListener('click', () => {
    if (timer !== undefined) stopPlayback();
    else {
      timer = setInterval(step, reducedMotion ? 1000 : 650);
      step();
    }
    render();
  });
  stepButton.addEventListener('click', () => {
    stopPlayback();
    step();
  });
  find('reset').addEventListener('click', () => {
    stopPlayback();
    count = selected = 0;
    render();
  });
  startButton.addEventListener('click', startLive);
  approveButton.addEventListener('click', () => decide(true));
  returnButton.addEventListener('click', () => decide(false));
  showEvent(undefined);
  render();
  return () => {
    stopPlayback();
    clearTimeout(pollTimer);
    controller.abort();
  };
}

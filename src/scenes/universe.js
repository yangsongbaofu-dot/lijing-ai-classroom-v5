import * as THREE from 'three';
import { createTimeline } from 'animejs/timeline';

const points = {
  task: {
    title: '任务要求', kind: '输入', tone: 'blue', xyz: [-6.38, -0.12, 0.40],
    description: '把实际要完成的交付物和手头已确认的条件列清楚，模型才有依据起草。',
    example: '共享修理日招募稿。周六 14:00–15:30，面向 40 名居民，只接衣物与小型非电器。',
    check: '已知事实写进输入，场地一栏明确写「待确认」。',
    flat: [15, 56], label: 'bottom',
  },
  model: {
    title: '语言模型', kind: '生成与整理', tone: 'mint', xyz: [-1.15, 0.58, 0.32],
    description: '读懂文字要求并生成下一段内容。能起草、摘要和整理，但输出仍需核查。',
    example: '把活动事实改写为居民微信群招募短帖。',
    check: '逐项回看原始事实。流畅的文案也可能把未知信息写成事实。',
    flat: [45, 49], label: 'bottom',
  },
  source: {
    title: '公开来源', kind: '检索工具', tone: 'blue', xyz: [2.60, 0.23, -3.02],
    description: '通过搜索找到可以打开、可以追溯的外部线索。',
    example: '查询街道公开通知，记录活动室公告的链接、日期和适用时段。',
    check: '公告只证明页面所写的内容。空闲和可借用要请场地负责人确认。',
    flat: [73, 15], label: 'top',
  },
  sheet: {
    title: '结构化表格', kind: '整理工具', tone: 'blue', xyz: [2.63, -0.05, 3.28],
    description: '把同类信息固定到各列，再用筛选和公式查空岗、时间冲突。',
    example: '用「时段｜岗位｜志愿者代号｜检查结果」登记 4 名志愿者。',
    check: '每个岗位都有负责人，同一个人同一时段只有一个岗位。',
    flat: [69, 83], label: 'bottom',
  },
  person: {
    title: '人工确认', kind: '责任与发布', tone: 'amber', xyz: [6.58, 0.06, 0.38],
    description: '由有权限的人核实真实状态，决定草稿能否发布。',
    example: '活动负责人向场地管理方确认并记录日期，再补齐群公告。',
    check: '能指出确认人、确认时间和待解决事项，才进入发布环节。',
    flat: [89, 53], label: 'bottom',
  },
};

const tasks = {
  draft: {
    id: 'draft', name: '起草招募', path: ['task', 'model', 'person'],
    heading: '先让模型写一份草稿。',
    reason: '时间、人数和活动范围已经给定，语言模型能把这些事实改写成居民容易读懂的文字。',
    example: '请为共享修理日写一则微信群招募帖。场地用「待确认」，只接衣物与小型非电器。',
    mistake: '草稿自行填上场地，或把衣物修补写成电器维修。',
    check: '回对时间、名额、接收范围和场地状态，发布前由负责人确认。',
  },
  verify: {
    id: 'verify', name: '核实场地', path: ['task', 'model', 'source', 'person'],
    heading: '场地要向管理方确认。',
    reason: '场地状态属于会变化的外部事实。模型可以拟搜索词，检索工具提供出处，管理方确认当日是否可借。',
    example: '找街道活动室的公开公告，记录链接和日期，请管理方确认周六 14:00–15:30 的场地。',
    mistake: '把过往活动公告当成这次场地已预约的凭证。',
    check: '有明确的负责人答复和确认时间。证据缺失时保留「待确认」。',
  },
  roster: {
    id: 'roster', name: '整理排班', path: ['task', 'model', 'sheet', 'person'],
    heading: '把排班放进可检查的表。',
    reason: '人、时段、岗位需要逐行比较。用模型提出安排，再用表格检出缺岗和重叠。',
    example: '让 4 名志愿者使用代号，依次填写时段、岗位和负责人。',
    mistake: '只有一段顺畅的排班说明，没发现某人同时在签到和修理台值守。',
    check: '所有时段有人负责，时间不重叠，表里没有个人联系方式。',
  },
};

const edges = [
  ['task', 'model'],
  ['model', 'source'],
  ['model', 'sheet'],
  ['model', 'person'],
  ['source', 'person'],
  ['sheet', 'person'],
];

const colors = {
  mint: { light: 0x9ef2d5, shade: 0x2a8e82 },
  blue: { light: 0xadd6ef, shade: 0x3f7089 },
  amber: { light: 0xffcb89, shade: 0xb67f45 },
};

function routeIncludes(task, from, to) {
  const index = task.path.indexOf(from);
  return index >= 0 && task.path[index + 1] === to;
}

function writeDetails(pane, task, selected) {
  if (selected) {
    const item = points[selected];
    pane.innerHTML = `
      <p class="universe__eyebrow" data-tone="${item.tone}">${item.kind}</p>
      <h3>${item.title}</h3>
      <p class="universe__summary">${item.description}</p>
      <dl class="universe__details">
        <div><dt>活动里怎么用</dt><dd>${item.example}</dd></div>
        <div><dt>怎样检查</dt><dd>${item.check}</dd></div>
      </dl>
      <button class="universe__return" type="button" data-atlas-return><span aria-hidden="true">↶</span> 返回推荐路径</button>
    `;
    return;
  }

  const path = task.path.map(key => `<li data-tone="${points[key].tone}">${points[key].title}</li>`).join('');
  pane.innerHTML = `
    <p class="universe__eyebrow">推荐路径</p>
    <h3>${task.heading}</h3>
    <p class="universe__summary">${task.reason}</p>
    <ol class="universe__route" aria-label="推荐工具使用顺序">${path}</ol>
    <dl class="universe__details">
      <div><dt>活动里怎么用</dt><dd>${task.example}</dd></div>
      <div><dt>常见错误</dt><dd>${task.mistake}</dd></div>
      <div><dt>怎样算合格</dt><dd>${task.check}</dd></div>
    </dl>
  `;
}

function lineBetween(a, b, material) {
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), material);
}

function plate(width, height, depth, bevel = 0.15) {
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfWidth + bevel, -halfDepth);
  shape.lineTo(halfWidth - bevel, -halfDepth);
  shape.lineTo(halfWidth, -halfDepth + bevel);
  shape.lineTo(halfWidth, halfDepth - bevel);
  shape.lineTo(halfWidth - bevel, halfDepth);
  shape.lineTo(-halfWidth + bevel, halfDepth);
  shape.lineTo(-halfWidth, halfDepth - bevel);
  shape.lineTo(-halfWidth, -halfDepth + bevel);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

function addGround(scene) {
  const ground = new THREE.Group();
  const mat = (color, roughness = 0.72) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.15 });
  const block = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    ground.add(mesh);
  };
  block(plate(17.4, 0.48, 11.1, 1.05), mat(0x153541), 0, -2.02, 0);
  block(plate(17.24, 0.1, 10.94, 1), mat(0x647c78), 0, -1.57, 0);
  block(plate(16.84, 0.08, 10.55, 0.9), mat(0x294955), 0, -1.47, 0);
  const screw = new THREE.CylinderGeometry(0.10, 0.10, 0.025, 12);
  const screwMaterial = mat(0xa8b8ab, 0.32);
  for (const x of [-7.97, 7.97]) {
    for (const z of [-4.8, 4.8]) block(screw, screwMaterial, x, -1.37, z);
  }

  // The markings divide the tabletop into input, processing and handoff zones.
  const markings = new THREE.LineBasicMaterial({ color: 0x89a8a3, transparent: true, opacity: 0.23 });
  for (const x of [-3.58, 1.89, 5.12]) {
    ground.add(lineBetween(new THREE.Vector3(x, -1.382, -4.96), new THREE.Vector3(x, -1.382, 4.96), markings));
  }
  for (let i = -30; i <= 30; i += 1) {
    const x = i * 0.25;
    const tick = i % 4 === 0 ? 0.23 : 0.10;
    ground.add(lineBetween(new THREE.Vector3(x, -1.381, 5.05), new THREE.Vector3(x, -1.381, 5.05 - tick), markings));
  }
  scene.add(ground);
}

function createNode(key, data) {
  const { light, shade } = colors[data.tone];
  const group = new THREE.Group();
  const art = new THREE.Group();
  const material = (color, roughness = 0.64, metalness = 0.15) => new THREE.MeshStandardMaterial({
    color, roughness, metalness, emissive: color, emissiveIntensity: 0.07,
  });
  const body = material(shade);
  const bright = material(light, 0.42);
  const dark = material(0x18323d, 0.52, 0.32);
  const paper = material(0xf5f1e7, 0.92, 0);
  const ink = material(0x53747a);
  const outline = new THREE.LineBasicMaterial({ color: light, transparent: true, opacity: 0.63 });
  group.position.set(...data.xyz);
  group.add(art);
  const mesh = (geometry, mat, x, y, z, edged = false) => {
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    if (edged) object.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 28), outline));
    art.add(object);
    return object;
  };
  const box = (w, h, d, mat, x, y, z, edged = false) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, edged);
  const floor = -1.38 - group.position.y;
  const isModel = key === 'model';
  const padWidth = isModel ? 3.38 : 2.48;
  const padDepth = isModel ? 2.6 : 2.15;
  const pad = mesh(plate(padWidth, 0.13, padDepth, 0.30), dark, 0, floor, 0, true);
  group.attach(pad);
  const halo = mesh(plate(padWidth + 0.14, 0.025, padDepth + 0.14, 0.35),
    new THREE.MeshBasicMaterial({ color: light, transparent: true, opacity: 0.4 }),
    0, floor, 0);
  halo.castShadow = false;
  group.attach(halo);

  if (isModel) {
    mesh(plate(2.72, 0.65, 1.81, 0.24), dark, 0, -1.78, 0, true);
    mesh(plate(2.43, 0.91, 1.64, 0.18), body, 0, -1.17, 0, true);
    mesh(plate(2.10, 0.19, 1.39, 0.15), bright, 0, -0.24, 0, true);
    for (let i = -3; i <= 3; i += 1) {
      box(0.105, 0.036, 0.70, dark, i * 0.19, -0.027, -0.26);
    }
    box(1.42, 0.44, 0.068, dark, -0.16, -0.56, 0.85);
    box(0.88, 0.10, 0.077, bright, -0.27, -0.49, 0.89);
    box(0.55, 0.06, 0.076, bright, -0.44, -0.64, 0.89);
    for (let i = 0; i < 3; i += 1) {
      mesh(new THREE.SphereGeometry(0.061, 12, 8), i === 2 ? paper : bright, 0.69 + i * 0.22, -0.53, 0.85);
    }
    for (const sign of [-1, 1]) {
      for (let i = -2; i <= 2; i += 1) {
        box(0.29, 0.10, 0.11, bright, sign * 1.23, -1.24, i * 0.22 + 0.02);
      }
    }
  } else if (key === 'task') {
    const clipboard = new THREE.Group();
    clipboard.position.y = -0.45;
    clipboard.rotation.set(-0.28, -0.17, 0.10);
    art.add(clipboard);
    clipboard.add(box(1.42, 1.69, 0.18, body, 0, 0.045, 0, true));
    clipboard.add(box(1.21, 1.44, 0.06, paper, 0, -0.02, 0.12));
    clipboard.add(box(0.53, 0.21, 0.17, bright, 0, 0.72, 0.15, true));
    clipboard.add(box(0.72, 0.065, 0.02, ink, -0.12, 0.40, 0.16));
    for (let i = 0; i < 4; i += 1) {
      clipboard.add(box(i % 2 ? 0.74 : 0.91, 0.05, 0.02, ink, -0.08, 0.15 - i * 0.18, 0.16));
    }
    box(1.59, 0.14, 0.72, dark, 0, floor + 0.16, 0, true);
  } else if (key === 'source') {
    for (const x of [-0.68, 0.68]) box(0.12, 1.64, 0.13, dark, x, -0.98, -0.2);
    box(1.76, 1.23, 0.18, body, 0, -0.19, -0.20, true);
    box(1.53, 1.01, 0.09, dark, 0, -0.19, -0.065);
    for (const [x, y, tilt] of [[-0.37, -0.19, 0.12], [0.36, -0.12, -0.10]]) {
      const posting = new THREE.Group();
      posting.position.set(x, y, 0.018);
      posting.rotation.z = tilt;
      art.add(posting);
      posting.add(box(0.56, 0.72, 0.04, paper, 0, 0, 0));
      posting.add(box(0.43, 0.06, 0.02, ink, 0, 0.15, 0.03));
      for (let i = 0; i < 3; i += 1) posting.add(box(0.38, 0.035, 0.02, ink, 0, 0.02 - i * 0.09, 0.031));
      posting.add(mesh(new THREE.SphereGeometry(0.052, 10, 7), bright, 0, 0.29, 0.035));
    }
  } else if (key === 'sheet') {
    const tray = new THREE.Group();
    tray.rotation.y = -0.18;
    art.add(tray);
    tray.add(box(1.88, 0.14, 1.51, body, 0, -0.42, 0, true));
    tray.add(box(1.65, 0.05, 1.28, paper, 0, -0.33, 0));
    for (let i = -1; i <= 1; i += 1) {
      tray.add(box(0.034, 0.019, 1.28, ink, i * 0.40 + 0.20, -0.296, 0));
      tray.add(box(1.65, 0.019, 0.035, ink, 0, -0.298, i * 0.30));
    }
    for (const [x, z] of [[-0.54, -0.46], [-0.14, -0.15], [-0.54, 0.45], [0.25, -0.45], [0.63, 0.45]]) {
      tray.add(box(0.27, 0.16, 0.17, bright, x, -0.27, z, true));
    }
    for (const x of [-0.70, 0.70]) box(0.14, 0.9, 0.19, dark, x, floor + 0.52, 0);
  } else {
    mesh(new THREE.CylinderGeometry(0.78, 0.81, 0.18, 12), dark, 0, floor + 0.21, 0, true);
    mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.24, 12), body, 0, -0.68, 0, true);
    mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.68, 18), body, 0, -0.25, 0);
    mesh(new THREE.SphereGeometry(0.38, 20, 12), bright, 0, 0.13, 0);
    const checkPoints = [
      new THREE.Vector3(-0.29, -0.69, 0.74),
      new THREE.Vector3(-0.08, -0.76, 0.76),
      new THREE.Vector3(0.31, -0.54, 0.72),
    ];
    const check = new THREE.CurvePath();
    for (let i = 1; i < checkPoints.length; i += 1) check.add(new THREE.LineCurve3(checkPoints[i - 1], checkPoints[i]));
    mesh(new THREE.TubeGeometry(check, 16, 0.044, 8, false), paper, 0, 0, 0);
  }

  art.traverse(object => { object.userData.atlasNode = key; });
  return { group, art, halo, body, bright, outline };
}

const routeSegments = 44;
const routeRadialSegments = 5;

function createRoute(from, to) {
  const start = new THREE.Vector3(...points[from].xyz);
  const end = new THREE.Vector3(...points[to].xyz);
  start.y = end.y = -1.19;
  const bend = from === 'model' && to === 'person' ? 0.8 : 0.35;
  const near = start.clone().lerp(end, 0.30);
  const far = start.clone().lerp(end, 0.74);
  near.y += 0.85;
  far.y += 0.65;
  near.z += bend;
  far.z += bend;
  const path = new THREE.CubicBezierCurve3(start, near, far, end);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.getPoints(60)),
    new THREE.LineBasicMaterial({ color: 0x82a29e, transparent: true, opacity: 0.37 }));
  const ribbon = new THREE.Mesh(new THREE.TubeGeometry(path, routeSegments, 0.034, routeRadialSegments, false),
    new THREE.MeshBasicMaterial({ color: to === 'person' ? 0xffd394 : 0xb4f4df, transparent: true, opacity: 0.90 }));
  const signal = new THREE.Group();
  const signalMaterial = new THREE.MeshBasicMaterial({ color: to === 'person' ? 0xffd394 : 0xdfffee });
  for (const radius of [0.112, 0.074, 0.043]) {
    signal.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), signalMaterial));
  }
  ribbon.visible = false;
  signal.visible = false;
  return { from, to, path, line, ribbon, signal, progress: { value: 0 } };
}

function mountMap(stage, labels, selectNode, fallback, reduced) {
  const viewport = stage.querySelector('.universe__viewport');
  const canvas = stage.querySelector('canvas');
  let renderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  } catch {
    return null;
  }


  renderer.setClearColor(0x112934, 0);
  renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const overview = { yaw: -0.15, pitch: 0.70, zoom: 1, targetX: 0, targetZ: 0 };
  const current = { ...overview };
  const cameraTarget = new THREE.Vector3();
  const tint = new THREE.HemisphereLight(0xd8ebe7, 0x344a56, 2.05);
  const key = new THREE.DirectionalLight(0xfff3d8, 2.28);
  const fill = new THREE.DirectionalLight(0xb3dcff, 0.95);
  key.position.set(-5, 12, 8);
  fill.position.set(9, 6, -6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -11;
  key.shadow.camera.right = 11;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.normalBias = 0.045;
  scene.add(tint, key, fill);
  addGround(scene);

  const nodes = Object.fromEntries(Object.entries(points).map(([id, data]) => {
    const node = createNode(id, data);
    scene.add(node.group);
    return [id, node];
  }));
  const routes = edges.map(([from, to]) => {
    const route = createRoute(from, to);
    scene.add(route.line, route.ribbon, route.signal);
    return route;
  });

  let width = 0;
  let height = 0;
  let task;
  let selection;
  let routeTimeline;
  let cameraTimeline;
  let destination = overview;
  let capture;
  let renderFrame;
  const vector = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  canvas.dataset.atlasProjection = 'perspective';

  function resize() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    renderer.setSize(width, height, false);
    render();
  }

  function updateCamera() {
    // Pull back in portrait so the same instructional route stays in frame.
    const fit = camera.aspect < 1.45 ? 28 : 25.3;
    const distance = Math.max(19.7, fit / Math.max(0.74, camera.aspect)) / current.zoom;
    cameraTarget.set(current.targetX, -1.85, current.targetZ);
    camera.position.set(
      distance * Math.sin(current.yaw) * Math.cos(current.pitch),
      distance * Math.sin(current.pitch),
      distance * Math.cos(current.yaw) * Math.cos(current.pitch),
    ).add(cameraTarget);
    camera.lookAt(cameraTarget);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    canvas.dataset.atlasCamera = [current.yaw, current.pitch, current.zoom].map(value => value.toFixed(3)).join('/');
  }

  function placeLabels() {
    const offsets = { task: -0.92, model: -0.66, source: 0.66, sheet: -0.58, person: -0.90 };
    for (const [id, label] of labels) {
      vector.copy(nodes[id].group.position);
      vector.y += offsets[id];
      if (id === 'model') vector.z += 1.07;
      if (id === 'sheet') vector.z += 0.82;
      vector.project(camera);
      const margin = label.offsetWidth / 2 + 5;
      const x = THREE.MathUtils.clamp((vector.x + 1) * width / 2, margin, width - margin);
      const y = THREE.MathUtils.clamp((1 - vector.y) * height / 2, 29, height - 37);
      label.style.setProperty('--atlas-x', x + 'px');
      label.style.setProperty('--atlas-y', y + 'px');
    }
  }

  function render() {
    if (!width || !height) return;
    updateCamera();
    renderer.render(scene, camera);
    placeLabels();
  }

  function scheduleRender() {
    if (renderFrame !== undefined) return;
    renderFrame = requestAnimationFrame(() => {
      renderFrame = undefined;
      render();
    });
  }

  function setView(view, animated = true) {
    cameraTimeline?.cancel();
    cameraTimeline = undefined;
    destination = { ...current, ...view };
    if (!animated || reduced.matches) {
      Object.assign(current, view);
      render();
      return;
    }
    cameraTimeline = createTimeline({ autoplay: false, onUpdate: scheduleRender });
    cameraTimeline.add(current, { ...view, duration: 680, ease: 'inOutSine' }).play();
  }

  function taskView() {
    if (viewport.clientWidth < 590) return overview;
    const shifts = {
      draft: { yaw: -0.15, targetX: -0.07 },
      verify: { yaw: 0.14, pitch: 0.66, targetX: 0.34, targetZ: -0.38 },
      roster: { yaw: -0.18, pitch: 0.77, targetX: 0.44, targetZ: 0.39 },
    };
    return { ...overview, ...shifts[task.id] };
  }

  function showRouteProgress() {
    for (const route of routes) {
      const progress = route.progress.value;
      const indicesPerSegment = routeRadialSegments * 6;
      route.ribbon.geometry.setDrawRange(0, Math.ceil(progress * routeSegments) * indicesPerSegment);
      route.signal.visible = route.ribbon.visible && progress > 0 && progress < 1;
      if (!route.signal.visible) continue;
      route.signal.children.forEach((particle, index) => {
        route.path.getPointAt(Math.max(0, progress - index * 0.07), particle.position);
      });
    }
    scheduleRender();
  }

  function playRoute() {
    routeTimeline?.cancel();
    routeTimeline = undefined;
    const activeRoutes = routes.filter(route => route.ribbon.visible);
    const settle = () => {
      for (const route of activeRoutes) route.progress.value = 1;
      stage.dataset.atlasMotion = 'settled';
      showRouteProgress();
    };
    if (reduced.matches || !activeRoutes.length) {
      settle();
      return;
    }
    for (const route of activeRoutes) route.progress.value = 0;
    stage.dataset.atlasMotion = 'playing';
    showRouteProgress();
    routeTimeline = createTimeline({ autoplay: false, onUpdate: showRouteProgress, onComplete: settle });
    for (const route of activeRoutes) {
      const offset = task.path.indexOf(route.from) * 370;
      routeTimeline.add(route.progress, { value: 1, duration: 510, ease: 'outSine' }, offset);
    }
    routeTimeline.play();
  }

  function zoom(direction) {
    setView({ zoom: THREE.MathUtils.clamp(current.zoom * direction, 0.78, 1.42) }, false);
  }

  function reset() {
    setView(overview);
  }

  function move(dx, dy) {
    setView({
      yaw: THREE.MathUtils.clamp(current.yaw - dx * 0.0058, -0.60, 0.61),
      pitch: THREE.MathUtils.clamp(current.pitch + dy * 0.0048, 0.34, 1.09),
    }, false);
  }

  function update(activeTask, selectedNode) {
    const changed = task !== activeTask;
    const focusChanged = selection !== selectedNode;
    task = activeTask;
    selection = selectedNode;
    for (const route of routes) {
      route.ribbon.visible = routeIncludes(task, route.from, route.to);
      route.line.material.opacity = route.ribbon.visible ? 0.36 : 0.21;
      if (!route.ribbon.visible) {
        route.progress.value = 0;
        route.signal.visible = false;
      }
    }
    for (const [id, node] of Object.entries(nodes)) {
      const active = task.path.includes(id);
      node.art.scale.setScalar(id === selection ? 1.10 : 1);
      node.body.emissiveIntensity = active ? 0.15 : 0.05;
      node.bright.emissiveIntensity = active ? 0.22 : 0.08;
      node.outline.opacity = active ? 0.62 : 0.34;
      node.halo.material.opacity = id === selection ? 0.95 : active ? 0.75 : 0.26;
    }
    if (changed || focusChanged) {
      const view = { ...taskView() };
      if (selection && viewport.clientWidth >= 590) {
        view.targetX = THREE.MathUtils.clamp(points[selection].xyz[0] * 0.12, -0.76, 0.76);
        view.zoom = 1.04;
      }
      setView(view);
    }
    if (changed) playRoute();
    else render();
  }

  function startPointer(event) {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    setView(current, false);
    capture = { x: event.clientX, y: event.clientY, moved: false, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  }

  function movePointer(event) {
    if (capture?.id !== event.pointerId) return;
    const dx = event.clientX - capture.x;
    const dy = event.clientY - capture.y;
    if (!capture.moved && Math.hypot(dx, dy) < 5) return;
    capture.moved = true;
    capture.x = event.clientX;
    capture.y = event.clientY;
    move(dx, dy);
  }

  function endPointer(event) {
    if (capture?.id !== event.pointerId) return;
    const targetPointer = capture;
    capture = undefined;
    if (event.type !== 'pointerup' || targetPointer.moved) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const [hit] = ray.intersectObjects(Object.values(nodes).map(node => node.art), true);
    const nodeId = hit?.object.userData.atlasNode;
    if (nodeId) selectNode(nodeId);
  }

  function keyControl(event) {
    const direction = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[event.key];
    if (direction) move(...direction);
    else if (event.key === '+' || event.key === '=') zoom(1.12);
    else if (event.key === '-') zoom(1 / 1.12);
    else if (event.key === 'Home') reset();
    else return;
    event.stopPropagation();
    event.preventDefault();
  }

  const listeners = new AbortController();
  const signal = listeners.signal;
  canvas.addEventListener('pointerdown', startPointer, { signal });
  canvas.addEventListener('pointermove', movePointer, { signal });
  canvas.addEventListener('pointerup', endPointer, { signal });
  canvas.addEventListener('pointercancel', endPointer, { signal });
  canvas.addEventListener('keydown', keyControl, { signal });
  canvas.addEventListener('webglcontextlost', fallback, { signal, once: true });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      setView(destination, false);
      playRoute();
    }
  }, { signal });

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(viewport);
  resize();

  return {
    update, reset, zoom, playRoute,
    dispose() {
      routeTimeline?.cancel();
      cameraTimeline?.cancel();
      if (renderFrame !== undefined) cancelAnimationFrame(renderFrame);
      listeners.abort();
      sizeObserver.disconnect();
      const disposed = new Set();
      scene.traverse(object => {
        for (const resource of [object.geometry, object.material]) {
          if (!resource || disposed.has(resource)) continue;
          resource.dispose();
          disposed.add(resource);
        }
      });
      renderer.dispose();
    },
  };
}

export function mountUniverse(root) {
  const element = document.createElement('section');
  element.className = 'universe';
  element.setAttribute('aria-label', 'AI 数字宇宙交互图谱');
  const taskControls = Object.entries(tasks)
    .map(([id, data]) => `<button type="button" data-atlas-task="${id}">${data.name}</button>`).join('');
  const labelsMarkup = Object.entries(points).map(([id, data]) => `
    <button type="button" class="universe__node" data-atlas-node="${id}" data-tone="${data.tone}"
      data-align="${data.label}" style="--flat-x:${data.flat[0]}%;--flat-y:${data.flat[1]}%">
      <span class="universe__node-dot" aria-hidden="true"></span>${data.title}
    </button>`).join('');
  const flatEdges = edges.map(([from, to]) => {
    const [x1, y1] = points[from].flat;
    const [x2, y2] = points[to].flat;
    const arc = from === 'model' && to === 'person' ? 16 : 0;
    return `<path data-atlas-edge="${from}:${to}" d="M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + arc} ${x2} ${y2}"/>`;
  }).join('');

  element.innerHTML = `
    <div class="universe__taskbar">
      <p>选择你要完成的事</p>
      <div class="universe__tasks" role="group" aria-label="共享修理日任务">${taskControls}</div>
    </div>
    <div class="universe__layout">
      <div class="universe__stage" data-atlas-mode="2d">
        <div class="universe__stage-header">
          <span>共享修理日工作台</span><span class="universe__mode">平面视图</span>
        </div>
        <div class="universe__viewport">
          <canvas tabindex="0" aria-label="三维工具关系图，可用方向键旋转、加减键缩放、Home 键复位"></canvas>
          <svg class="universe__flat" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${flatEdges}</svg>
          <div class="universe__labels">${labelsMarkup}</div>
        </div>
        <div class="universe__controls">
          <p class="universe__hint" aria-hidden="true">拖拽转动工作台，选节点查看职责</p>
          <div class="universe__camera-actions" role="group" aria-label="视角控制">
            <button type="button" data-atlas-action="replay">重播路径</button><button type="button" data-atlas-action="out" aria-label="缩小" title="缩小">−</button>
            <button type="button" data-atlas-action="in" aria-label="放大" title="放大">+</button>
            <button type="button" data-atlas-action="reset">重置视角</button>
          </div>
        </div>
      </div>
      <div class="universe__panel" aria-live="polite" aria-atomic="true"></div>
    </div>`;

  root.append(element);
  const stage = element.querySelector('.universe__stage');
  const pane = element.querySelector('.universe__panel');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const labels = [...element.querySelectorAll('[data-atlas-node]')].map(label => [label.dataset.atlasNode, label]);
  const buttons = [...element.querySelectorAll('[data-atlas-task]')];
  const flat = [...element.querySelectorAll('[data-atlas-edge]')];
  let taskId = 'draft';
  let selected;
  let map;

  function redraw() {
    const active = tasks[taskId];
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.atlasTask === taskId));
    for (const [id, label] of labels) {
      label.dataset.active = String(active.path.includes(id));
      label.setAttribute('aria-pressed', String(id === selected));
    }
    for (const edge of flat) edge.dataset.active = String(routeIncludes(active, ...edge.dataset.atlasEdge.split(':')));
    writeDetails(pane, active, selected);
    map?.update(active, selected);
  }

  function chooseNode(id) {
    selected = selected === id ? undefined : id;
    redraw();
  }

  function fallback() {
    map?.dispose();
    map = undefined;
    for (const [, label] of labels) {
      label.style.removeProperty('--atlas-x');
      label.style.removeProperty('--atlas-y');
    }
    stage.dataset.atlasMode = '2d';
    stage.querySelector('.universe__mode').textContent = '平面视图';
    stage.querySelector('.universe__hint').textContent = '点击节点看职责';
  }

  const events = new AbortController();
  element.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { atlasTask, atlasNode, atlasAction } = button.dataset;
    if (atlasTask) {
      taskId = atlasTask;
      selected = undefined;
      redraw();
    } else if (atlasNode) chooseNode(atlasNode);
    else if (atlasAction === 'replay') map?.playRoute();
    else if (atlasAction === 'reset') map?.reset();
    else if (atlasAction === 'out') map?.zoom(1 / 1.12);
    else if (atlasAction === 'in') map?.zoom(1.12);
    else if (button.hasAttribute('data-atlas-return')) {
      selected = undefined;
      redraw();
      buttons.find(control => control.dataset.atlasTask === taskId)?.focus();
    }
  }, { signal: events.signal });

  map = mountMap(stage, labels, chooseNode, fallback, reduce);
  if (map) {
    stage.dataset.atlasMode = 'webgl';
    stage.querySelector('.universe__mode').textContent = '3D · WebGL';
  } else fallback();
  redraw();

  return () => {
    events.abort();
    map?.dispose();
    element.remove();
  };
}

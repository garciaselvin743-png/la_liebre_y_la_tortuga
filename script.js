const tabBtns = document.querySelectorAll('.tab-btn');
const views = document.querySelectorAll('.view');
function goTab(name) {
  tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  views.forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
tabBtns.forEach(b => b.addEventListener('click', () => goTab(b.dataset.tab)));
document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => goTab(b.dataset.goto)));

/* ---------------- CARACTERES ---------------- */
function liebreSVG() {
  return `<ellipse cx="0" cy="8" rx="15" ry="11" fill="#F3E4D2" stroke="#D9BFA2" stroke-width="1"/>
  <circle cx="0" cy="-5" r="10" fill="#F3E4D2"/>
  <ellipse cx="-7" cy="-16" rx="3.4" ry="12" fill="#F3E4D2"/>
  <ellipse cx="7" cy="-16" rx="3.4" ry="12" fill="#F3E4D2"/>
  <ellipse cx="-7" cy="-15" rx="1.6" ry="7.5" fill="#F6B8C7"/>
  <ellipse cx="7" cy="-15" rx="1.6" ry="7.5" fill="#F6B8C7"/>
  <circle cx="-4" cy="-6" r="1.4" fill="#3E2B1F"/>
  <circle cx="4" cy="-6" r="1.4" fill="#3E2B1F"/>
  <ellipse cx="0" cy="-2" rx="1.6" ry="1.1" fill="#E88A6B"/>`;
}
function tortugaSVG() {
  return `<ellipse cx="0" cy="4" rx="17" ry="12" fill="#2F8F63" stroke="#1F5C3F" stroke-width="1.3"/>
  <path d="M -10 -2 L 0 -8 L 10 -2 M -10 10 L 0 15 L 10 10 M 0 -8 L 0 15" stroke="#1F5C3F" stroke-width="1" fill="none"/>
  <circle cx="16" cy="6" r="7" fill="#CDE7C9" stroke="#1F5C3F" stroke-width="1"/>
  <circle cx="19" cy="4" r="1.2" fill="#2A2A2A"/>
  <ellipse cx="-13" cy="-6" rx="3" ry="4" fill="#CDE7C9"/>
  <ellipse cx="-13" cy="14" rx="3" ry="4" fill="#CDE7C9"/>`;
}
function initRacer(groupEl, builder) { groupEl.innerHTML = `<g class="tok">${builder()}</g>`; }
function placeOnPath(pathEl, groupEl, fraction, laneOffset) {
  const len = pathEl.getTotalLength();
  const f = Math.max(0, Math.min(1, fraction));
  const p = pathEl.getPointAtLength(f * len);
  const p2 = pathEl.getPointAtLength(Math.min(len, f * len + 2));
  const angle = Math.atan2(p2.y - p.y, p2.x - p.x) * 180 / Math.PI;
  groupEl.setAttribute('transform', `translate(${p.x},${p.y + laneOffset}) rotate(${angle * 0.15})`);
}

/* ---------------- HERO ambient demo ---------------- */
const heroPath = document.getElementById('heroPath');
const heroLiebre = document.getElementById('heroLiebre');
const heroTortuga = document.getElementById('heroTortuga');
initRacer(heroLiebre, liebreSVG);
initRacer(heroTortuga, tortugaSVG);
let heroT0 = performance.now();
function heroLoop(now) {
  const t = ((now - heroT0) / 5200) % 1;
  const fl = Math.min(1, t * 1.7);
  const ft = t;
  placeOnPath(heroPath, heroLiebre, fl, 16);
  placeOnPath(heroPath, heroTortuga, ft, -14);
  requestAnimationFrame(heroLoop);
}
requestAnimationFrame(heroLoop);

/* ---------------- MODELO FÍSICO (velocidad constante + pausa opcional) ---------------- */
function pos(v, pauseAt, pauseDur, delay, t, D) {
  const tt = t - delay;
  if (tt <= 0) return 0;
  const hasPause = pauseAt > 0 && pauseAt < D && pauseDur > 0;
  if (!hasPause) return Math.min(D, v * tt);
  const timeToPause = pauseAt / v;
  if (tt <= timeToPause) return v * tt;
  if (tt <= timeToPause + pauseDur) return pauseAt;
  const t2 = tt - timeToPause - pauseDur;
  return Math.min(D, pauseAt + v * t2);
}
function vel(v, pauseAt, pauseDur, delay, t, D) {
  const tt = t - delay;
  if (tt <= 0) return 0;
  const hasPause = pauseAt > 0 && pauseAt < D && pauseDur > 0;
  if (!hasPause) return (v * tt >= D) ? 0 : v;
  const timeToPause = pauseAt / v;
  if (tt <= timeToPause) return v;
  if (tt <= timeToPause + pauseDur) return 0;
  const posNow = pos(v, pauseAt, pauseDur, delay, t, D);
  return posNow >= D ? 0 : v;
}
function timeToReach(v, pauseAt, pauseDur, delay, D) {
  const hasPause = pauseAt > 0 && pauseAt < D && pauseDur > 0;
  if (!hasPause) return delay + D / v;
  return delay + pauseAt / v + pauseDur + (D - pauseAt) / v;
}
function fmt(n, unit) { if (n === null || n === undefined || isNaN(n) || !isFinite(n)) return '—'; return n.toFixed(2) + ' ' + unit; }

/* ---------------- SIMULADOR ---------------- */
const s_racePath = document.getElementById('s_racePath');
const s_raceLiebre = document.getElementById('s_raceLiebre');
const s_raceTortuga = document.getElementById('s_raceTortuga');
initRacer(s_raceLiebre, liebreSVG);
initRacer(s_raceTortuga, tortugaSVG);
placeOnPath(s_racePath, s_raceLiebre, 0, 16);
placeOnPath(s_racePath, s_raceTortuga, 0, -14);

let s_animHandle = null;
document.getElementById('s_runBtn').addEventListener('click', s_startSequence);

async function s_startSequence() {
  const btn = document.getElementById('s_runBtn');
  btn.disabled = true;
  const cd = document.getElementById('s_countdownNum');
  for (const lab of ['3', '2', '1', '¡YA!']) {
    cd.textContent = lab;
    cd.classList.remove('show'); void cd.offsetWidth; cd.classList.add('show');
    await new Promise(r => setTimeout(r, 600));
  }
  btn.disabled = false;
  s_runRace();
}

function s_getRacers() {
  return {
    l: { v: +document.getElementById('s_l_v').value, pauseAt: +document.getElementById('s_l_pauseAt').value, pauseDur: +document.getElementById('s_l_pauseDur').value, delay: +document.getElementById('s_l_delay').value },
    t: { v: +document.getElementById('s_t_v').value, pauseAt: +document.getElementById('s_t_pauseAt').value, pauseDur: +document.getElementById('s_t_pauseDur').value, delay: +document.getElementById('s_t_delay').value },
    D: +document.getElementById('s_meta_d').value
  };
}

function s_runRace() {
  const { l, t, D } = s_getRacers();
  const tl = timeToReach(l.v, l.pauseAt, l.pauseDur, l.delay, D);
  const tt = timeToReach(t.v, t.pauseAt, t.pauseDur, t.delay, D);

  document.getElementById('s_res_l_time').textContent = fmt(tl, 's');
  document.getElementById('s_res_t_time').textContent = fmt(tt, 's');
  const lw = document.getElementById('s_l_winner'); lw.innerHTML = '';
  const tw = document.getElementById('s_t_winner'); tw.innerHTML = '';

  const maxT = Math.max(tl, tt) + 1;
  const animDuration = 5500;

  if (s_animHandle) cancelAnimationFrame(s_animHandle);
  const start = performance.now();
  function frame(now) {
    const elapsed = (now - start) / animDuration;
    const simT = elapsed * maxT;
    const dL = pos(l.v, l.pauseAt, l.pauseDur, l.delay, simT, D);
    const dT = pos(t.v, t.pauseAt, t.pauseDur, t.delay, simT, D);
    const fl = Math.min(1, dL / D);
    const ft = Math.min(1, dT / D);
    placeOnPath(s_racePath, s_raceLiebre, fl, 16);
    placeOnPath(s_racePath, s_raceTortuga, ft, -14);

    document.getElementById('s_hud_l_fill').style.width = (fl * 100).toFixed(1) + '%';
    document.getElementById('s_hud_t_fill').style.width = (ft * 100).toFixed(1) + '%';
    document.getElementById('s_hud_l_pct').textContent = Math.round(fl * 100) + '%';
    document.getElementById('s_hud_t_pct').textContent = Math.round(ft * 100) + '%';
    document.getElementById('s_hud_l_dist').textContent = Math.min(dL, D).toFixed(2) + ' m';
    document.getElementById('s_hud_t_dist').textContent = Math.min(dT, D).toFixed(2) + ' m';
    document.getElementById('s_hud_l_vel').textContent = vel(l.v, l.pauseAt, l.pauseDur, l.delay, simT, D).toFixed(2) + ' m/s';
    document.getElementById('s_hud_t_vel').textContent = vel(t.v, t.pauseAt, t.pauseDur, t.delay, simT, D).toFixed(2) + ' m/s';

    if (elapsed < 1) {
      s_animHandle = requestAnimationFrame(frame);
    } else {
      if (Math.abs(tl - tt) < 0.05) { lw.innerHTML = '<span class="winner-tag">🏁 ¡Final de fotografía!</span>'; }
      else if (tl < tt) lw.innerHTML = '<span class="winner-tag">🏆 Gana la liebre</span>';
      else tw.innerHTML = '<span class="winner-tag">🏆 Gana la tortuga</span>';
    }
  }
  s_animHandle = requestAnimationFrame(frame);
}

/* ---------------- EJERCICIO  ---------------- */
document.getElementById('e_solveBtn').addEventListener('click', () => {
  const D = +document.getElementById('e_D').value;
  const vL = +document.getElementById('e_vL').value;
  const pauseAt = +document.getElementById('e_pauseAt').value;
  const vT = +document.getElementById('e_vT').value;

  const tortoiseTotalTime = D / vT;
  const hareMovingTime = D / vL;
  const pauseDuration = tortoiseTotalTime - hareMovingTime;
  const timeToPause = pauseAt / vL;
  const resumeTime = timeToPause + pauseDuration;
  const tortoisePos = vT * resumeTime;
  const answer = D - tortoisePos;

  const box = document.getElementById('e_answerBox');
  const steps = document.getElementById('e_steps');
  const simBtn = document.getElementById('e_simulateBtn');

  if (pauseDuration < 0 || !isFinite(pauseDuration)) {
    box.style.display = 'block';
    document.getElementById('e_answerBig').textContent = 'No es posible (la liebre es demasiado lenta)';
    document.getElementById('e_answerSub').textContent = '';
    steps.style.display = 'none';
    simBtn.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  document.getElementById('e_answerBig').textContent = answer.toFixed(2) + ' m de la meta';
  document.getElementById('e_answerSub').textContent = `(la liebre puede descansar ${pauseDuration.toFixed(1)} s)`;

  steps.style.display = 'block';
  steps.textContent =
    `Paso 1 — tiempo total de la tortuga (recorre todo el tramo sin parar)
  T_tortuga = D / v_tortuga = ${D} / ${vT} = ${tortoiseTotalTime.toFixed(2)} s

Paso 2 — tiempo que la liebre pasa realmente en movimiento
  t_liebre_moviendose = D / v_liebre = ${D} / ${vL} = ${hareMovingTime.toFixed(2)} s

Paso 3 — para un final de fotografía, ambos llegan en T_tortuga.
  La pausa de la liebre debe ser:
  pausa = T_tortuga − t_liebre_moviendose = ${tortoiseTotalTime.toFixed(2)} − ${hareMovingTime.toFixed(2)} = ${pauseDuration.toFixed(2)} s

Paso 4 — instante en que la liebre reanuda la carrera
  t_pausa_inicio = tramo / v_liebre = ${pauseAt} / ${vL} = ${timeToPause.toFixed(2)} s
  t_reanuda = t_pausa_inicio + pausa = ${timeToPause.toFixed(2)} + ${pauseDuration.toFixed(2)} = ${resumeTime.toFixed(2)} s

Paso 5 — posición de la tortuga en ese instante
  d_tortuga = v_tortuga × t_reanuda = ${vT} × ${resumeTime.toFixed(2)} = ${tortoisePos.toFixed(2)} m

Paso 6 — distancia de la tortuga a la meta en ese momento
  respuesta = D − d_tortuga = ${D} − ${tortoisePos.toFixed(2)} = ${answer.toFixed(2)} m`;

  simBtn.style.display = 'inline-block';
  simBtn.onclick = () => {
    document.getElementById('s_l_v').value = vL;
    document.getElementById('s_l_pauseAt').value = pauseAt;
    document.getElementById('s_l_pauseDur').value = pauseDuration.toFixed(2);
    document.getElementById('s_l_delay').value = 0;
    document.getElementById('s_t_v').value = vT;
    document.getElementById('s_t_pauseAt').value = 0;
    document.getElementById('s_t_pauseDur').value = 0;
    document.getElementById('s_t_delay').value = 0;
    document.getElementById('s_meta_d').value = D;
    goTab('simulador');
    s_startSequence();
  };
});

/* ---------------- FORMULAS ---------------- */
const varLabels = { d: 'Distancia (m)', v: 'Velocidad (m/s)', v0: 'Velocidad inicial (m/s)', a: 'Aceleración (m/s²)', t: 'Tiempo (s)', vm: 'Velocidad media (m/s)' };
function labelFor(v) { return varLabels[v] || (v + ' (valor)'); }

const formulas = [
  {
    id: 'mru', name: 'MRU · Rectilíneo uniforme', expr: 'd = v · t', vars: ['d', 'v', 't'],
    solve: { d: (v, t) => v * t, v: (d, t) => d / t, t: (d, v) => d / v },
    template: {
      d: (vals, r) => `d = v · t\nd = ${vals.v} × ${vals.t}\nd = ${r.toFixed(2)} m`,
      v: (vals, r) => `v = d / t\nv = ${vals.d} / ${vals.t}\nv = ${r.toFixed(2)} m/s`,
      t: (vals, r) => `t = d / v\nt = ${vals.d} / ${vals.v}\nt = ${r.toFixed(2)} s`
    }
  },
  {
    id: 'mruv_v', name: 'MRUV · Velocidad final', expr: 'v = v₀ + a · t', vars: ['v', 'v0', 'a', 't'],
    solve: { v: (v0, a, t) => v0 + a * t, v0: (v, a, t) => v - a * t, a: (v, v0, t) => (v - v0) / t, t: (v, v0, a) => (v - v0) / a },
    template: {
      v: (vals, r) => `v = v₀ + a·t\nv = ${vals.v0} + (${vals.a})(${vals.t})\nv = ${r.toFixed(2)} m/s`,
      v0: (vals, r) => `v₀ = v − a·t\nv₀ = ${vals.v} − (${vals.a})(${vals.t})\nv₀ = ${r.toFixed(2)} m/s`,
      a: (vals, r) => `a = (v − v₀) / t\na = (${vals.v} − ${vals.v0}) / ${vals.t}\na = ${r.toFixed(2)} m/s²`,
      t: (vals, r) => `t = (v − v₀) / a\nt = (${vals.v} − ${vals.v0}) / ${vals.a}\nt = ${r.toFixed(2)} s`
    }
  },
  {
    id: 'mruv_d', name: 'MRUV · Posición', expr: 'd = v₀·t + ½·a·t²', vars: ['d', 'v0', 'a', 't'],
    solve: {
      d: (v0, a, t) => v0 * t + 0.5 * a * t * t, v0: (d, a, t) => (d - 0.5 * a * t * t) / t, a: (d, v0, t) => 2 * (d - v0 * t) / (t * t),
      t: (d, v0, a) => { if (Math.abs(a) < 1e-9) return d / v0; const disc = v0 * v0 + 2 * a * d; if (disc < 0) return NaN; return (-v0 + Math.sqrt(disc)) / a; }
    },
    template: {
      d: (vals, r) => `d = v₀·t + ½·a·t²\nd = (${vals.v0})(${vals.t}) + ½(${vals.a})(${vals.t})²\nd = ${r.toFixed(2)} m`,
      v0: (vals, r) => `v₀ = (d − ½·a·t²) / t\nv₀ = (${vals.d} − ½(${vals.a})(${vals.t})²) / ${vals.t}\nv₀ = ${r.toFixed(2)} m/s`,
      a: (vals, r) => `a = 2(d − v₀·t) / t²\na = 2(${vals.d} − (${vals.v0})(${vals.t})) / ${vals.t}²\na = ${r.toFixed(2)} m/s²`,
      t: (vals, r) => `Despejando t (raíz positiva)\nt = ${isNaN(r) ? 'sin solución real' : r.toFixed(2) + ' s'}`
    }
  },
  {
    id: 'vm', name: 'Velocidad media', expr: 'vm = (v₀ + v) / 2', vars: ['vm', 'v0', 'v'],
    solve: { vm: (v0, v) => (v0 + v) / 2, v0: (vm, v) => 2 * vm - v, v: (vm, v0) => 2 * vm - v0 },
    template: {
      vm: (vals, r) => `vm = (v₀ + v) / 2\nvm = (${vals.v0} + ${vals.v}) / 2\nvm = ${r.toFixed(2)} m/s`,
      v0: (vals, r) => `v₀ = 2·vm − v\nv₀ = 2(${vals.vm}) − ${vals.v}\nv₀ = ${r.toFixed(2)} m/s`,
      v: (vals, r) => `v = 2·vm − v₀\nv = 2(${vals.vm}) − ${vals.v0}\nv = ${r.toFixed(2)} m/s`
    }
  }
];

const presetExercises = [
  { label: '🐇 Liebre: tramo antes de parar', formula: 'mru', target: 't', values: { d: 800, v: 8 } },
  { label: '🐢 Tortuga: tiempo total', formula: 'mru', target: 't', values: { d: 1000, v: 0.2 } }
];

const CUSTOM_ID = '__custom__';
let activeFormula = formulas[0];
let activeTarget = 'd';
let customVars = [];
const formulaListEl = document.getElementById('formulaList');

function buildFormulaList() {
  formulaListEl.innerHTML = '';
  const customBtn = document.createElement('button');
  customBtn.className = 'formula-card custom-card' + (activeFormula.id === CUSTOM_ID ? ' active' : '');
  customBtn.innerHTML = `<div class="fname">✍️ Fórmula personalizada</div><div class="fexpr">escribe tu propia ecuación</div>`;
  customBtn.addEventListener('click', () => selectCustom());
  formulaListEl.appendChild(customBtn);
  formulas.forEach(f => {
    const btn = document.createElement('button');
    btn.className = 'formula-card' + (f.id === activeFormula.id ? ' active' : '');
    btn.innerHTML = `<div class="fname">${f.name}</div><div class="fexpr">${f.expr}</div>`;
    btn.addEventListener('click', () => selectFormula(f.id));
    formulaListEl.appendChild(btn);
  });
}

function selectFormula(id) {
  activeFormula = formulas.find(f => f.id === id);
  activeTarget = activeFormula.vars[activeFormula.vars.length - 1];
  document.getElementById('customBlock').style.display = 'none';
  buildFormulaList();
  renderSolver();
}

function selectCustom() {
  activeFormula = { id: CUSTOM_ID, name: 'Fórmula personalizada', expr: document.getElementById('customFormulaInput').value || '—', vars: customVars };
  document.getElementById('customBlock').style.display = 'block';
  buildFormulaList();
  document.getElementById('solverName').textContent = 'Fórmula personalizada';
  document.getElementById('solverExpr').textContent = document.getElementById('customFormulaInput').value || 'escribe una fórmula arriba';
  document.getElementById('targetSelect').innerHTML = '';
  document.getElementById('solverFields').innerHTML = '';
  document.getElementById('presetRow').innerHTML = '';
  document.getElementById('stepsOut').textContent = 'Escribe tu fórmula (ej: D/vt = pauseAt/vl + pausa + (D-pauseAt)/vl) y presiona "Detectar variables".';
}

const MATH_WORDS = new Set(['sqrt', 'sin', 'cos', 'tan', 'pow', 'log', 'abs', 'exp', 'pi', 'PI', 'e', 'Math']);
document.getElementById('detectVarsBtn').addEventListener('click', () => {
  const raw = document.getElementById('customFormulaInput').value.trim();
  if (!raw.includes('=')) { document.getElementById('stepsOut').textContent = 'La fórmula debe tener un signo "=".'; return; }
  const found = raw.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
  customVars = [...new Set(found)].filter(v => !MATH_WORDS.has(v));
  if (customVars.length < 1) { document.getElementById('stepsOut').textContent = 'No se detectaron variables válidas.'; return; }
  activeFormula.expr = raw; activeFormula.vars = customVars;
  activeTarget = customVars[customVars.length - 1];
  document.getElementById('solverExpr').textContent = raw;
  const targetSel = document.getElementById('targetSelect');
  targetSel.innerHTML = customVars.map(v => `<option value="${v}" ${v === activeTarget ? 'selected' : ''}>${labelFor(v)}</option>`).join('');
  targetSel.onchange = () => { activeTarget = targetSel.value; renderCustomFields(); };
  renderCustomFields();
  document.getElementById('stepsOut').textContent = 'Completa los valores conocidos y presiona Calcular.';
});
function renderCustomFields() {
  const others = customVars.filter(v => v !== activeTarget);
  document.getElementById('solverFields').innerHTML = others.map(v => `<div class="field"><label>${labelFor(v)}</label><input type="number" id="in_${v}" step="0.1" placeholder="0"></div>`).join('');
}

function evalExpr(expr, scope) {
  const code = expr.replace(/\^/g, '**');
  const keys = Object.keys(scope);
  const vals = keys.map(k => scope[k]);
  const fn = new Function(...keys, 'sqrt', 'sin', 'cos', 'tan', 'pow', 'log', 'abs', 'exp', 'pi', 'PI', 'e', 'return (' + code + ');');
  return fn(...vals, Math.sqrt, Math.sin, Math.cos, Math.tan, Math.pow, Math.log, Math.abs, Math.exp, Math.PI, Math.PI, Math.E);
}
function solveCustomNumeric(formulaStr, target, knownVals) {
  const [lhs, rhs] = formulaStr.split('=').map(s => s.trim());
  function g(x) { const scope = { ...knownVals, [target]: x }; return evalExpr(lhs, scope) - evalExpr(rhs, scope); }
  let x0 = 0.01, x1 = 1, f0 = g(x0), f1 = g(x1);
  for (let i = 0; i < 80; i++) {
    if (Math.abs(f1 - f0) < 1e-12) { x1 += 0.37; f1 = g(x1); continue; }
    const x2 = x1 - f1 * (x1 - x0) / (f1 - f0);
    x0 = x1; f0 = f1; x1 = x2; f1 = g(x1);
    if (!isFinite(x1)) break;
    if (Math.abs(f1) < 1e-9) break;
  }
  return x1;
}

function renderSolver() {
  document.getElementById('solverName').textContent = activeFormula.name;
  document.getElementById('solverExpr').textContent = activeFormula.expr;
  const targetSel = document.getElementById('targetSelect');
  targetSel.innerHTML = activeFormula.vars.map(v => `<option value="${v}" ${v === activeTarget ? 'selected' : ''}>${labelFor(v)}</option>`).join('');
  targetSel.onchange = () => { activeTarget = targetSel.value; renderFields(); document.getElementById('stepsOut').textContent = 'Completa los datos y presiona Calcular.'; };
  renderFields();
  document.getElementById('stepsOut').textContent = 'Completa los datos y presiona Calcular.';
  const presetRow = document.getElementById('presetRow');
  presetRow.innerHTML = '';
  presetExercises.filter(p => p.formula === activeFormula.id).forEach(p => {
    const b = document.createElement('button');
    b.className = 'preset-btn'; b.textContent = p.label;
    b.addEventListener('click', () => {
      activeTarget = p.target;
      document.getElementById('targetSelect').value = p.target;
      renderFields();
      Object.entries(p.values).forEach(([k, v]) => { const inp = document.getElementById('in_' + k); if (inp) inp.value = v; });
    });
    presetRow.appendChild(b);
  });
}
function renderFields() {
  const others = activeFormula.vars.filter(v => v !== activeTarget);
  document.getElementById('solverFields').innerHTML = others.map(v => `<div class="field"><label>${labelFor(v)}</label><input type="number" id="in_${v}" step="0.1" placeholder="0"></div>`).join('');
}
document.getElementById('solveBtn').addEventListener('click', () => {
  const others = activeFormula.vars.filter(v => v !== activeTarget);
  const vals = {};
  for (const v of others) {
    const el = document.getElementById('in_' + v);
    if (!el) { document.getElementById('stepsOut').textContent = 'Primero detecta las variables.'; return; }
    vals[v] = parseFloat(el.value);
    if (isNaN(vals[v])) { document.getElementById('stepsOut').textContent = 'Falta completar: ' + labelFor(v); return; }
  }
  if (activeFormula.id === CUSTOM_ID) {
    const result = solveCustomNumeric(activeFormula.expr, activeTarget, vals);
    document.getElementById('stepsOut').textContent = `${activeFormula.expr}\nDespejando "${activeTarget}" numéricamente...\n${activeTarget} = ${isFinite(result) ? result.toFixed(4) : 'sin solución'}`;
    return;
  }
  const args = others.map(v => vals[v]);
  const result = activeFormula.solve[activeTarget](...args);
  document.getElementById('stepsOut').textContent = activeFormula.template[activeTarget](vals, result);
});

buildFormulaList();
selectFormula('mru');

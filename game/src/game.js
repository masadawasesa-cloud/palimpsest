// PALIMPSEST — restore four altered memories, eight seams at a time.
// Click either record where it disagrees with its twin. Found seams are
// looped in red pencil on BOTH panels and entered in the ledger; the
// counter always says how many remain. A miss costs four seconds, an
// echo hint (two per memory) costs eight and rings one seam for a while.
import { CASES } from './cases.js';
import { setSound, soundOn, chimeFound, chimeMiss, chimeEcho, chimeDone, chimeFail } from './audio.js';

const $ = (id) => document.getElementById(id);
const W = 640, H = 420; // record coordinate space
const params = new URLSearchParams(location.search);

// Strongest seams per case (measured), used only for screenshot staging.
const SHOT_FOUND = {
  'moon-city': ['moon', 'lantern', 'smoke', 'round-window', 'clock'],
  'borrowed-orchard': ['fruit-missing', 'gate', 'mushroom', 'lotus', 'lantern'],
  'undersea-lighthouse': ['porthole-middle', 'starfish', 'beam', 'porthole-lower', 'bubble'],
  'clockmakers-dawn': ['candle', 'hands', 'gear', 'seal', 'bird'],
};

const state = {
  caseIndex: 0, found: new Set(), hintsLeft: 2, timeLeft: 0,
  paused: false, finished: false, misses: 0, timer: null,
  done: new Set(), reticle: { side: 'A', x: 320, y: 210 }, keys: false,
  best: JSON.parse(localStorage.getItem('palimpsest.best') || '{}'),
};
const current = () => CASES[state.caseIndex];
const remaining = () => current().seams.length - state.found.size;

function toast(text) {
  const el = $('toast'); el.textContent = text; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1900);
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

function loadCase(index, shot = false) {
  state.caseIndex = Math.max(0, Math.min(CASES.length - 1, index));
  const c = current();
  state.found = new Set(shot ? SHOT_FOUND[c.id] : []);
  state.hintsLeft = 2; state.misses = 0; state.finished = false; state.paused = false;
  state.timeLeft = shot ? Math.round(c.seconds * 0.72) : c.seconds;
  $('caseKicker').textContent = `MEMORY ${c.number} / 04 · ${state.done.has(c.id) ? 'RESTORED' : 'RESTORING'}`;
  $('caseTitle').textContent = c.title;
  $('caseNote').textContent = c.note;
  $('imgA').src = `./assets/${c.base}`;
  $('imgB').src = `./assets/${c.altered}`;
  $('imgA').alt = `First memory: ${c.title}`;
  $('imgB').alt = `Altered memory: ${c.title}`;
  $('pauseBtn').textContent = '❚❚ PAUSE';
  renderAll(); startClock();
}

function renderAll() { renderMarkers(); renderLedger(); renderRoute(); renderHud(); }

function renderHud() {
  $('remainBig').textContent = remaining();
  $('foundSub').textContent = `${state.found.size} / 8 FOUND`;
  $('spineCount').textContent = remaining();
  $('clock').textContent = fmt(state.timeLeft);
  $('clock').classList.toggle('urgent', state.timeLeft <= 15 && !state.finished);
  $('integrityFill').style.width = `${Math.max(0, Math.min(100, (state.timeLeft / current().seconds) * 100))}%`;
  $('hintCount').textContent = `${state.hintsLeft} echo${state.hintsLeft === 1 ? '' : 'es'}`;
  $('hintBtn').disabled = state.hintsLeft <= 0 || state.finished;
}

function renderMarkers() {
  for (const side of ['A', 'B']) {
    const box = $(`markers${side}`); box.innerHTML = '';
    current().seams.forEach((seam, i) => {
      if (!state.found.has(seam.id)) return;
      const m = document.createElement('span');
      m.className = 'marker';
      m.style.left = `${(seam.x / W) * 100}%`;
      m.style.top = `${(seam.y / H) * 100}%`;
      m.innerHTML = `<b>${i + 1}</b>`;
      box.appendChild(m);
    });
  }
}

function renderLedger() {
  $('ledger').innerHTML = current().seams.map((seam, i) => {
    const found = state.found.has(seam.id);
    return `<div class="slot${found ? ' found' : ''}"><b>${i + 1}</b><p>${found ? seam.label : 'Undiscovered seam'}</p></div>`;
  }).join('');
}

function renderRoute() {
  $('route').innerHTML = CASES.map((c, i) =>
    `<button type="button" data-case="${i}" class="${i === state.caseIndex ? 'active' : ''}${state.done.has(c.id) ? ' done' : ''}">
       ${c.number} · ${c.short}<small>${state.done.has(c.id) ? 'RESTORED' : i === state.caseIndex ? 'RESTORING' : 'SEALED'}</small>
     </button>`).join('');
  $('route').querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => loadCase(Number(b.dataset.case))));
}

function startClock() {
  clearInterval(state.timer);
  state.timer = setInterval(() => {
    if (state.paused || state.finished || !$('modal').hidden) return;
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) { state.timeLeft = 0; renderHud(); failCase(); return; }
    renderHud();
  }, 1000);
}

function probe(x, y, side) {
  if (state.finished || state.paused || !$('modal').hidden) return;
  const seams = current().seams;
  const hit = seams
    .map((seam) => ({ seam, d: Math.hypot(seam.x - x, seam.y - y) }))
    .filter(({ seam, d }) => d <= seam.r + 6)
    .sort((a, b) => a.d - b.d)[0];
  if (hit && !state.found.has(hit.seam.id)) {
    state.found.add(hit.seam.id);
    state.timeLeft = Math.min(current().seconds, state.timeLeft + 2);
    chimeFound(); clearHint(); renderAll();
    toast(`SEAM MENDED — ${remaining()} REMAINING`);
    if (remaining() === 0) completeCase();
    return;
  }
  if (hit) { toast('THIS SEAM IS ALREADY MENDED'); return; }
  state.misses += 1;
  state.timeLeft = Math.max(1, state.timeLeft - 4);
  chimeMiss(); renderHud();
  const stage = $(`stage${side}`);
  stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
  toast('NO SEAM THERE — FOUR SECONDS LOST');
}

function completeCase() {
  state.finished = true; state.done.add(current().id); chimeDone();
  const used = current().seconds - state.timeLeft;
  if (!state.best[current().id] || used < state.best[current().id]) {
    state.best[current().id] = used;
    localStorage.setItem('palimpsest.best', JSON.stringify(state.best));
  }
  const all = state.done.size === CASES.length;
  showModal(all ? 'THE ARCHIVE REMEMBERS' : 'MEMORY RESTORED',
    all ? 'Every fragment holds. The museum can close its doors.' : current().story,
    `8 / 8 seams · ${fmt(state.timeLeft)} to spare · ${state.misses} misses · best ${fmt(state.best[current().id])}`,
    all ? 'RESTORE AGAIN' : 'NEXT MEMORY');
  renderRoute();
}

function failCase() {
  state.finished = true; chimeFail();
  showModal('THE MEMORY FADES', 'The record slips back into the dark, seams and all.',
    `${state.found.size} / 8 seams found · ${remaining()} remained`, 'TRY AGAIN');
}

function showModal(kicker, title, body, button) {
  $('modalKicker').textContent = kicker;
  $('modalTitle').textContent = title;
  $('modalBody').textContent = body;
  $('modalStats').textContent = '';
  $('modalBtn').textContent = button;
  $('modal').hidden = false;
  $('modalBtn').focus();
}
$('modalBtn').addEventListener('click', () => {
  $('modal').hidden = true;
  if (state.done.size === CASES.length && remaining() === 0) { state.done.clear(); loadCase(0); }
  else if (remaining() === 0) loadCase(state.caseIndex + 1);
  else loadCase(state.caseIndex);
});

function clearHint() {
  document.querySelectorAll('.hint-pulse').forEach((el) => el.remove());
  clearTimeout(clearHint.t);
}
function callEcho() {
  if (state.hintsLeft <= 0 || state.paused || state.finished || !$('modal').hidden) return;
  const next = current().seams.find((s) => !state.found.has(s.id));
  if (!next) return;
  state.hintsLeft -= 1;
  state.timeLeft = Math.max(1, state.timeLeft - 8);
  chimeEcho(); clearHint();
  for (const side of ['A', 'B']) {
    const pulse = document.createElement('span');
    pulse.className = 'hint-pulse';
    pulse.style.left = `${(next.x / W) * 100}%`;
    pulse.style.top = `${(next.y / H) * 100}%`;
    $(`markers${side}`).appendChild(pulse);
  }
  clearHint.t = setTimeout(clearHint, 5200);
  renderHud(); toast('AN ECHO ANSWERS — EIGHT SECONDS SPENT');
}

for (const side of ['A', 'B']) {
  $(`stage${side}`).addEventListener('click', (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    probe(((event.clientX - rect.left) / rect.width) * W,
          ((event.clientY - rect.top) / rect.height) * H, side);
  });
}
$('hintBtn').addEventListener('click', callEcho);
$('pauseBtn').addEventListener('click', togglePause);
function togglePause() {
  if (state.finished) return;
  state.paused = !state.paused;
  $('pauseBtn').textContent = state.paused ? '▶ RESUME' : '❚❚ PAUSE';
  toast(state.paused ? 'THE ARCHIVE HOLDS ITS BREATH' : 'RESTORATION RESUMES');
}
$('soundBtn').addEventListener('click', () => {
  const on = setSound(!soundOn());
  $('soundBtn').textContent = on ? '♪ SOUND ON' : '♪ SOUND OFF';
  $('soundBtn').setAttribute('aria-pressed', String(on));
});

function drawReticle() {
  for (const side of ['A', 'B']) {
    const el = $(`reticle${side}`);
    el.hidden = !(state.keys && state.reticle.side === side);
    el.style.left = `${(state.reticle.x / W) * 100}%`;
    el.style.top = `${(state.reticle.y / H) * 100}%`;
  }
}
document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') return callEcho();
  if (key === 'p' || key === 'escape') return togglePause();
  if (key === 'm') return $('soundBtn').click();
  const step = event.shiftKey ? 4 : 14;
  if (key === 'a' || key === 'd') { state.keys = true; state.reticle.side = key === 'a' ? 'A' : 'B'; }
  else if (key === 'arrowleft') { state.keys = true; state.reticle.x = Math.max(0, state.reticle.x - step); }
  else if (key === 'arrowright') { state.keys = true; state.reticle.x = Math.min(W, state.reticle.x + step); }
  else if (key === 'arrowup') { state.keys = true; state.reticle.y = Math.max(0, state.reticle.y - step); }
  else if (key === 'arrowdown') { state.keys = true; state.reticle.y = Math.min(H, state.reticle.y + step); }
  else if (key === 'enter' && state.keys) { probe(state.reticle.x, state.reticle.y, state.reticle.side); return; }
  else return;
  event.preventDefault(); drawReticle();
});

// Screenshot staging: ?case=1..4&shot=1 opens mid-restoration, clock held.
const shotCase = Number(params.get('case') || 1) - 1;
if (params.has('shot')) {
  loadCase(shotCase, true);
  clearInterval(state.timer);
} else {
  loadCase(0);
}
window.__palimpsest = { state, loadCase, probe, CASES };

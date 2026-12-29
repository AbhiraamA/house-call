// Screens, controls and the clock.
import { createGame, MOVES, PACE } from './game.js';
import { createView } from './draw.js';
import { sound } from './sound.js';
import { moveLook, sprite, SPRITE } from './sprites.js';
import { TEAMS } from './teams.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const FONT = "'Jersey 25', monospace";
const view = createView($('screen'), FONT);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(`housecall-${k}`)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`housecall-${k}`, JSON.stringify(v)); } catch { /* private window */ } },
};
let best = store.get('best', 0), pick = Math.min(TEAMS.length - 1, store.get('team', 4)), learned = store.get('learned-4', false);
sound.set(store.get('sound', true));

let mode = 'title'; // title, play, pause, over
let game = createGame((Math.random() * 1e9) | 0);

/* Controls */
const held = new Set(), taps = new Set();
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyW: 'hurdle', KeyA: 'juke', KeyS: 'spin', KeyD: 'stiff', Space: 'skip',
};
addEventListener('keydown', (e) => {
  sound.wake();
  if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space') && !e.target.closest('button')) { e.preventDefault(); return play(); }
  if (mode === 'title' && !$('teams').open && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); return choose(pick + (e.code === 'ArrowLeft' ? -1 : 1)); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; }
  if (e.code === 'KeyM') return toggleSound();
  const k = KEYS[e.code];
  if (!k || mode !== 'play') return;
  e.preventDefault();
  if (k === 'skip') { if (game.phase === 'kick') game.skip(); }
  else if (MOVES.includes(k)) { if (!e.repeat) act(k); } else held.add(k);
});
addEventListener('keyup', (e) => held.delete(KEYS[e.code]));
function act(name) {
  if (game.phase === 'kick') { game.skip(); return; }
  if (game.ask && name !== game.ask) return;
  taps.add(name);
}
// The stick appears wherever your thumb lands
$('touch').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || stick.id !== null) return;
  root.classList.add('touching');
  if (game.phase === 'kick') game.skip();
  Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
  $('stick').style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  $('stick').hidden = false; $('knob').style.transform = '';
  $('touch').setPointerCapture(e.pointerId);
});
$('touch').addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return;
  const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, l = Math.hypot(dx, dy) || 1, r = Math.min(46, l);
  stick.x = (dx / l) * (r / 46); stick.y = (-dy / l) * (r / 46);
  $('knob').style.transform = `translate(${(dx / l) * r}px, ${(dy / l) * r}px)`;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) $('touch').addEventListener(type, (e) => {
  if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; }
});
for (const name of MOVES) $(name).addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'play') act(name); });
addEventListener('pointerdown', (e) => { sound.wake(); if (e.pointerType !== 'mouse') root.classList.add('touching'); }, true);
if (matchMedia('(hover: none)').matches) root.classList.add('touching');
addEventListener('contextmenu', (e) => e.preventDefault());

function read() {
  const input = {
    x: (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0) || stick.x,
    y: (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0) || stick.y,
  };
  for (const name of taps) input[name] = true;
  taps.clear();
  return input;
}

/* A bot plays behind the title screen */
function demo() {
  const m = game.me, input = { x: 0, y: 1 };
  if (game.phase !== 'run') return input;
  const near = game.them.filter((p) => p.state !== 'down' && p.state !== 'held' && p.y > m.y - 1 && p.y < m.y + 15);
  let top = -1e9;
  for (const x of [-1, -0.5, 0, 0.5, 1]) {
    const nx = Math.max(-19, Math.min(19, m.x + x * 5));
    let score = -Math.abs(nx) * 0.04 - Math.abs(x) * 0.1;
    for (const p of near) score += Math.min(7, Math.hypot(p.x + p.vx * 0.4 - nx, (p.y - m.y) * 0.4)) / (1 + Math.abs(p.y - m.y) * 0.25);
    if (score > top) { top = score; input.x = x; }
  }
  const close = near.find((p) => Math.hypot(p.x - m.x, p.y - m.y) < 3.6 && Math.abs(p.x - m.x) < 2);
  if (close) input[close.state === 'dive' ? 'hurdle' : Math.abs(close.x - m.x) > (close.y - m.y) * 0.9 ? 'stiff' : close.big ? 'juke' : 'spin'] = true;
  return input;
}

/* Teams */
function preview(canvas, team, look = { dir: 'down', pose: 'stand', frame: 0, number: 20 }) {
  canvas.width = SPRITE.W; canvas.height = SPRITE.H;
  canvas.getContext('2d').drawImage(sprite(team.home, look), 0, 0);
}
function choose(i) {
  pick = (i + TEAMS.length) % TEAMS.length;
  const team = TEAMS[pick];
  store.set('team', pick);
  view.setTeam(team);
  $('place').textContent = team.place;
  root.style.setProperty('--blue', team.button); root.style.setProperty('--on', team.ink); root.style.setProperty('--pale', team.bright);
  [...$('grid').children].forEach((b, n) => b.setAttribute('aria-pressed', n === pick));
  preview($('shirt'), team);
}
TEAMS.forEach((team, i) => {
  const b = document.createElement('button'), c = document.createElement('canvas');
  preview(c, team);
  b.append(c, team.place);
  b.addEventListener('click', () => { choose(i); $('teams').close(); });
  $('grid').append(b);
});
$('prev').addEventListener('click', () => choose(pick - 1));
$('next').addEventListener('click', () => choose(pick + 1));
$('all').addEventListener('click', () => $('teams').showModal());
$('teams').addEventListener('click', (e) => { if (e.target === $('teams')) $('teams').close(); });

// The moves act themselves out on the menu
const demos = MOVES.map((name) => ({ name, canvas: document.querySelector(`[data-demo=${name}]`) }));
function showMoves(now) {
  for (const { name, canvas } of demos) {
    canvas.width = 52; canvas.height = 66;
    const g = canvas.getContext('2d'), u = ((now / 1000) % 1.5) / (name === 'hurdle' ? 0.8 : 0.62), dir = Math.floor(now / 1500) % 2 ? 1 : -1;
    const how = u < 1 ? moveLook(name, u, dir) : { dir: 'up', pose: 'run', flip: false, turn: 0, lift: 0 };
    const img = sprite(TEAMS[pick].home, { dir: how.dir, pose: how.pose, frame: u < 1 ? how.frame ?? 0 : Math.floor(now / 90) % 6, number: 20, ball: true });
    const slide = name === 'juke' && u < 1 ? (u < 0.22 ? -dir * 3 : dir * (u - 0.22) * 14) : 0;
    g.fillStyle = 'rgb(0 0 0 / .4)'; g.fillRect(18 + slide, 58, 16, 4);
    g.save(); g.translate(26 + slide, 60 - how.lift); g.rotate(how.turn); if (how.flip) g.scale(-1, 1);
    g.drawImage(img, -SPRITE.CX, -SPRITE.FOOT); g.restore();
  }
}

/* Screens */
function show(next) {
  mode = next;
  root.dataset.mode = next;
  for (const id of ['title', 'paused', 'over']) $(id).hidden = id !== { title: 'title', pause: 'paused', over: 'over' }[next];
  $('hud').hidden = next === 'title';
  $('best').textContent = best ? `Best: ${yards(best)}` : '';
}
const yards = (n) => `${n} ${n === 1 ? 'yard' : 'yards'}`;
const play = () => start(!learned); // the first game starts with a quick lesson
function start(practice = false) {
  sound.wake();
  document.activeElement?.blur();
  game = createGame((Math.random() * 1e9) | 0, { practice });
  view.reset(); taps.clear(); held.clear();
  show('play');
  handle(game.events);
  $('drop').hidden = !practice;
}
function pause() { sound.quiet(); show('pause'); $('resume').focus({ preventScroll: true }); }
function resume() { document.activeElement?.blur(); show('play'); }
function home() { game = createGame((Math.random() * 1e9) | 0); view.reset(); sound.quiet(); show('title'); $('play').focus({ preventScroll: true }); }
function finish() {
  const n = game.yards, record = n > best;
  if (record) { best = n; store.set('best', n); }
  $('o-yards').textContent = yards(n);
  $('o-best').textContent = record ? 'New best' : `Best: ${yards(best)}`;
  $('o-td').textContent = game.touchdowns;
  $('o-broken').textContent = game.broken;
  show('over');
  setTimeout(() => mode === 'over' && $('again').focus({ preventScroll: true }), 350);
}
function toggleSound() {
  sound.set(!sound.on); store.set('sound', sound.on); sound.wake();
  for (const b of document.querySelectorAll('.sound')) b.textContent = sound.on ? 'Sound on' : 'Sound off';
}
$('play').addEventListener('click', play);
$('learn').addEventListener('click', () => start(true));
$('drop').addEventListener('click', () => { learned = true; store.set('learned-4', true); start(); });
$('again').addEventListener('click', () => start());
$('pause').addEventListener('click', pause);
$('resume').addEventListener('click', resume);
for (const b of document.querySelectorAll('.home')) b.addEventListener('click', home);
for (const b of document.querySelectorAll('.sound')) { b.textContent = sound.on ? 'Sound on' : 'Sound off'; b.addEventListener('click', toggleSound); }
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
addEventListener('blur', () => held.clear());

/* Practice: the clock stops until you make the move */
const LESSON = {
  juke: 'He’s too big to spin off. Juke around him.',
  spin: 'He’s going to wrap you up. Spin through it.',
  hurdle: 'He’s diving at your legs. Hurdle him.',
  stiff: 'He’s coming from the side. Stiff-arm him and keep your speed.',
};
let asked = null, quietly = 0;
function coach() {
  if (game.ask === asked) return;
  asked = game.ask;
  $('ask').hidden = !asked;
  for (const name of MOVES) $(name).classList.toggle('now', name === asked);
  if (!asked) return;
  clearTimeout(quietly); $('tip').hidden = true;
  $('ask-why').textContent = LESSON[asked];
  $('ask-key').textContent = { hurdle: 'W', juke: 'A', spin: 'S', stiff: 'D' }[asked];
  $('ask-name').textContent = { spin: 'Spin', juke: 'Juke', hurdle: 'Hurdle', stiff: 'Stiff Arm' }[asked];
}
function say(text) { $('tip').textContent = text; $('tip').hidden = false; clearTimeout(quietly); quietly = setTimeout(() => { $('tip').hidden = true; }, 1500); }

/* The clock: fixed steps, so a seed always plays out the same way */
const STEP = 1 / 60;
let before = performance.now(), bank = 0, stop = 0, slow = 0, shown = '';
function handle(events) {
  for (const e of events) {
    view.event(e, game, mode === 'title');
    if (mode !== 'play') continue;
    sound.play(e.type);
    if (e.type === 'broke' || e.type === 'shoved') { stop = 0.05; slow = 0.25; }
    if (e.type === 'cleared') slow = 0.2;
    if (e.type === 'tackled') { stop = 0.11; navigator.vibrate?.(60); }
    if (e.type === 'over') setTimeout(finish, 0);
    if (e.type === 'ready') { learned = true; store.set('learned-4', true); $('drop').hidden = true; say('You’ve got it. Here comes the kick.'); setTimeout(() => mode === 'play' && game.practice && start(), 1700); }
    if (game.practice && e.type === 'broke') say('Spin breaks the tackle');
    if (game.practice && e.type === 'juke') say('Juke makes him miss');
    if (game.practice && e.type === 'shoved') say('Stiff arm sheds him');
    if (game.practice && e.type === 'cleared') say('Hurdle clears the diver');
  }
}
function hud() {
  const key = `${game.yards}|${game.me.pips}|${game.phase}`;
  if (key === shown) return;
  shown = key;
  $('yards').textContent = game.yards;
  [...$('pips').children].forEach((p, i) => p.classList.toggle('full', i < game.me.pips));
  $('skip').hidden = game.phase !== 'kick';
  $('help').hidden = game.yards > 35 || game.practice;
}
function tick(now) {
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  if (mode !== 'pause') {
    if (stop > 0) stop -= dt;
    else {
      slow = Math.max(0, slow - dt);
      bank += dt * PACE * (slow > 0 ? 0.45 : 1);
      while (bank >= STEP) {
        bank -= STEP;
        if (mode === 'over') continue;
        handle(game.step(STEP, mode === 'title' ? demo() : read()));
        if (mode === 'title' && game.over) { game = createGame((Math.random() * 1e9) | 0); view.reset(); handle(game.events); }
      }
    }
    view.draw(game, dt, mode === 'title');
    hud(); coach();
    if (mode === 'title') showMoves(now);
    // Louder the farther you go, loudest near the goal line
    if (mode === 'play') sound.crowd(game.phase === 'kick' ? 0.45 : Math.min(1, 0.2 + game.yards / 700 + Math.max(0, (game.yards % 100) - 60) / 60), dt);
    else if (mode === 'over') sound.crowd(0.05, dt);
  }
  requestAnimationFrame(tick);
}
function fit() {
  const w = innerWidth, h = innerHeight, small = Math.min(w, h);
  view.resize(w, h, small < 520 ? 2 : Math.max(2, Math.round(Math.min(h / 290, w / 400))));
}
addEventListener('resize', fit);
fit();
choose(pick);
show('title');
handle(game.events);
document.fonts.load(`20px ${FONT}`).then(() => view.repaint());
requestAnimationFrame(tick);

// Works offline once it has been opened from a real website
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.host)) navigator.serviceWorker.register('sw.js').catch(() => {});

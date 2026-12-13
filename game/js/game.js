// Reel Dawn — the game itself: cast, wait, hook, fight, land, sell,
// upgrade, move spots, chase quests. A small state machine over the
// painter (render.js), the catalogue (species.js), the DOM (ui.js)
// and procedural sound (audio.js).

import { SPECIES, SPOTS, GEAR, QUESTS, RARITY, rollCatch, speciesById, spotById, gearById } from './species.js';
import { drawScene, rodTip, WATER_Y, W, H } from './render.js';
import * as ui from './ui.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rng = Math.random;

// ---------------- persistent state ----------------
const SAVE_KEY = 'reel-dawn-save-v1';
const freshState = () => ({
  coins: 40, gear: { rod: 0, line: 0, bait: 0 },
  unlockedSpots: ['pier'], spotId: 'pier',
  log: {}, haul: [], dayWorth: 0, dayCaught: 0,
  totalCaught: 0, totalEarned: 0, questIdx: 0,
  metrics: { caught: 0, rarePlus: 0, heavy: 0, species: 0, epicPlus: 0, earned: 0 },
});
let state = freshState();
try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (saved && saved.gear) state = { ...freshState(), ...saved };
} catch { /* private mode etc. — play unsaved */ }
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

// ---------------- transient play state ----------------
const play = {
  phase: 'idle',           // idle | charging | casting | waiting | bite | fight | caught | escaped
  phaseT: 0,
  charge: 0, chargeDir: 1,
  bobber: null,            // {x, y} current line target
  castFrom: null, castTo: null, castT: 0,
  pending: null,           // rolled catch waiting to bite
  biteIn: 0, nibbleAt: [], bobberDip: 0,
  fight: null,             // {dist, tension, surging, surgeT, calmT, leap}
  holding: false,
  particles: [],
  shadows: [],
  toastLock: 0,
};
for (let i = 0; i < 7; i++) {
  play.shadows.push({
    x: 430 + rng() * 800, y: WATER_Y + 46 + rng() * 150,
    len: 44 + rng() * 66, dir: rng() > 0.5 ? 1 : -1, speed: 9 + rng() * 20,
  });
}

const spot = () => spotById(state.spotId);
const gearTier = (id) => gearById(id).tiers[state.gear[id]];
const castLandingX = (charge) => clamp(470 + charge * 640 * gearTier('rod').cast, 470, 1215);

function currentQuest() {
  const q = QUESTS[state.questIdx];
  if (!q) return null;
  return { ...q, progress: state.metrics[q.metric] || 0 };
}
function refreshHud() {
  ui.renderHud({ ...state, quest: currentQuest() });
  document.querySelectorAll('#spots button').forEach((btn) => {
    btn.addEventListener('click', () => chooseSpot(btn.dataset.spot));
  });
}

// ---------------- flow ----------------
function setPhase(phase) { play.phase = phase; play.phaseT = 0; }

function startCharge() {
  if (play.phase !== 'idle' || ui.panelOpen()) return;
  ensureAudio();
  play.charge = 0; play.chargeDir = 1;
  setPhase('charging');
  sfx.castCharge();
}

function releaseCast() {
  if (play.phase !== 'charging') return;
  const tip = rodTip({ charge: play.charge }).tip;
  play.castFrom = { x: tip.x, y: tip.y };
  play.castTo = { x: castLandingX(play.charge), y: WATER_Y };
  play.castT = 0;
  play.pending = rollCatch(state.spotId, state.gear.bait, play.charge, rng);
  setPhase('casting');
  sfx.castWhoosh();
}

function landBobber() {
  play.bobber = { x: play.castTo.x, y: WATER_Y };
  const bait = gearTier('bait');
  play.biteIn = (2.4 + rng() * 4.2) * bait.bite;
  play.nibbleAt = [play.biteIn * (0.35 + rng() * 0.2), play.biteIn * (0.68 + rng() * 0.18)];
  splashAt(play.bobber.x, WATER_Y, 16, 130);
  sfx.plop();
  setPhase('waiting');
}

function startBite() {
  setPhase('bite');
  play.bobberDip = 1;
  splashAt(play.bobber.x, WATER_Y, 22, 190);
  sfx.bite();
}

function hookSet() {
  const rarity = RARITY[play.pending.species.rarity];
  play.fight = {
    dist: clamp(0.5 + play.charge * 0.5, 0.5, 1),
    tension: 0.12, surging: false,
    calmT: 1.1 + rng() * 1.2, surgeT: 0, leap: 0,
    strength: rarity.fight * (0.7 + play.pending.kg / play.pending.species.kg[1] * 0.7),
  };
  setPhase('fight');
  sfx.hookSet();
  ui.toast(`🐟 ${play.pending.species.name} on the line!`);
}

function landFish() {
  const caught = play.pending;
  const isNew = !state.log[caught.species.id];
  state.coins += caught.coins;
  state.dayWorth += caught.coins;
  state.dayCaught += 1;
  state.totalCaught += 1;
  state.totalEarned += caught.coins;
  const entry = state.log[caught.species.id] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, caught.kg);
  state.log[caught.species.id] = entry;
  state.haul.push({ name: caught.species.name, kg: caught.kg, coins: caught.coins, spotId: state.spotId });
  state.metrics.caught += 1;
  state.metrics.species = Object.keys(state.log).length;
  state.metrics.earned = state.totalEarned;
  if (caught.species.rarity !== 'common') state.metrics.rarePlus += 1;
  if (caught.species.rarity === 'epic' || caught.species.rarity === 'legendary') state.metrics.epicPlus += 1;
  if (caught.kg > 5) state.metrics.heavy += 1;
  splashAt(430, WATER_Y, 42, 300);
  sfx.fanfare(caught.species.rarity);
  setTimeout(() => sfx.coin(), 420);
  setPhase('caught');
  ui.showCatchCard(caught, isNew);
  checkQuest();
  refreshHud(); save();
}

function checkQuest() {
  const q = QUESTS[state.questIdx];
  if (!q) return;
  if ((state.metrics[q.metric] || 0) >= q.goal) {
    state.coins += q.reward;
    state.questIdx += 1;
    ui.toast(`🏆 Quest done: ${q.text} — +${q.reward} 🪙`, 3600);
    sfx.buy();
    refreshHud(); save();
  }
}

function loseFish(reason) {
  if (reason === 'snap') { sfx.snap(); ui.toast('💥 The line snapped! Ease off when it surges — or buy stronger line.'); }
  else if (reason === 'missed') { sfx.escape(); ui.toast('…it spat the hook. Hit Space the instant the ! appears.'); }
  else { sfx.escape(); ui.toast('It shook free at the pier. So close.'); }
  if (play.bobber) splashAt(play.bobber.x, WATER_Y, 26, 220);
  play.pending = null; play.fight = null; play.bobber = null;
  setPhase('escaped');
}

function backToIdle() {
  play.pending = null; play.fight = null; play.bobber = null; play.charge = 0;
  ui.hideCatchCard();
  setPhase('idle');
}

function chooseSpot(spotId) {
  ensureAudio();
  const target = spotById(spotId);
  if (!state.unlockedSpots.includes(spotId)) {
    if (state.coins >= target.unlock) {
      state.coins -= target.unlock;
      state.unlockedSpots.push(spotId);
      ui.toast(`${target.icon} ${target.name} unlocked!`);
      sfx.buy();
    } else {
      ui.toast(`🔒 ${target.name} needs ${target.unlock} 🪙 — you have ${state.coins}.`);
      sfx.denied();
      return;
    }
  }
  if (play.phase === 'fight' || play.phase === 'bite') { ui.toast('Not mid-fight! Land it first.'); return; }
  state.spotId = spotId;
  backToIdle();
  ui.closePanels();
  refreshHud(); save();
  ui.toast(`${target.icon} ${target.name} — ${target.blurb}`);
}

function buyGear(gearId) {
  const gear = gearById(gearId);
  const next = gear.tiers[state.gear[gearId] + 1];
  if (!next || state.coins < next.price) { sfx.denied(); return; }
  state.coins -= next.price;
  state.gear[gearId] += 1;
  sfx.buy();
  ui.toast(`${gear.icon} ${next.name} equipped!`);
  ui.renderShop(state, buyGear, chooseSpot);
  refreshHud(); save();
}

function splashAt(x, y, count, power) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.7;
    const v = power * (0.35 + rng() * 0.85);
    play.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + rng() * 3.6, life: 0.65 + rng() * 0.6, foam: rng() > 0.55,
    });
  }
}

// ---------------- per-frame update ----------------
let reelTickT = 0;
function update(dt, t) {
  play.phaseT += dt;
  for (const s of play.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x > 1260) { s.dir = -1; s.y = WATER_Y + 40 + rng() * 160; }
    if (s.x < 400) { s.dir = 1; s.y = WATER_Y + 40 + rng() * 160; }
  }
  play.particles = play.particles.filter((p) => {
    p.life -= dt * 1.15; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    return p.life > 0 && p.y < WATER_Y + 26;
  });
  play.bobberDip = Math.max(0, play.bobberDip - dt * 2.4);

  switch (play.phase) {
    case 'charging': {
      play.charge += play.chargeDir * dt / 1.15;
      if (play.charge >= 1) { play.charge = 1; play.chargeDir = -1; }
      if (play.charge <= 0.04 && play.chargeDir < 0) play.chargeDir = 1;
      ui.setPrompt('Release to cast!<span class="sub">Deeper water holds bigger, rarer fish</span>');
      break;
    }
    case 'casting': {
      play.castT += dt / 0.72;
      const k = clamp(play.castT, 0, 1);
      play.bobber = {
        x: lerp(play.castFrom.x, play.castTo.x, k),
        y: lerp(play.castFrom.y, play.castTo.y, k) - Math.sin(k * Math.PI) * 150,
      };
      ui.setPrompt('');
      if (play.castT >= 1) landBobber();
      break;
    }
    case 'waiting': {
      play.biteIn -= dt;
      if (play.nibbleAt.length && play.biteIn <= play.nibbleAt[0]) {
        play.nibbleAt.shift();
        play.bobberDip = 0.55;
        sfx.nibble();
        ui.setPrompt('…a nibble. Wait for the <b>!</b>');
      } else if (play.phaseT > 0.4 && !play.nibbleAt.length) {
        ui.setPrompt('');
      } else if (play.phaseT <= 0.4) {
        ui.setPrompt('Watch the bobber…');
      }
      if (play.biteIn <= 0) startBite();
      break;
    }
    case 'bite': {
      const window_ = play.pending.species.rarity === 'legendary' ? 0.72
        : play.pending.species.rarity === 'epic' ? 0.82 : 0.98;
      ui.setPrompt('NOW! Set the hook!<span class="sub">Space / click</span>');
      if (play.phaseT > window_) loseFish('missed');
      break;
    }
    case 'fight': {
      const f = play.fight;
      const line = gearTier('line');
      // surge cycle: calm, then the fish runs and must not be reeled against
      if (f.surging) {
        f.surgeT -= dt;
        if (f.surgeT <= 0) { f.surging = false; f.calmT = (1.5 + rng() * 1.6) / f.strength; }
      } else {
        f.calmT -= dt;
        if (f.calmT <= 0) {
          f.surging = true;
          f.surgeT = 0.85 + rng() * 0.75;
          f.leap = 1;
          splashAt(fishX(), WATER_Y, 30, 280);
          sfx.surge();
        }
      }
      f.leap = Math.max(0, f.leap - dt * 1.5);
      if (play.holding) {
        const reelRate = 0.115 * gearTier('rod').reel / f.strength;
        f.dist -= reelRate * (f.surging ? 0.25 : 1) * dt;
        f.tension += (f.surging ? 0.85 : 0.30) * f.strength * dt / line.strength;
        reelTickT -= dt;
        if (reelTickT <= 0) { sfx.reelTick(); reelTickT = 0.055; }
        if (rng() < dt * 7) splashAt(fishX(), WATER_Y, 3, 120);
      } else {
        f.tension -= 0.55 * dt / line.strength;
        f.dist += (f.surging ? 0.075 * f.strength : 0.012) * dt;
      }
      f.tension = clamp(f.tension, 0, 1.2);
      f.dist = clamp(f.dist, 0, 1.12);
      ui.setPrompt('');
      if (f.tension >= 1) loseFish('snap');
      else if (f.dist <= 0.015) landFish();
      else if (f.dist >= 1.1) loseFish('escaped');
      break;
    }
    case 'escaped':
      ui.setPrompt('');
      if (play.phaseT > 1.15) backToIdle();
      break;
    case 'caught':
      ui.setPrompt('');
      break;
    default:
      if (!ui.panelOpen()) {
        ui.setPrompt(`Hold <b>Space</b> to charge your cast<span class="sub">${spot().icon} ${spot().name} · ${gearTier('rod').name} · ${gearTier('bait').name}</span>`);
      } else ui.setPrompt('');
  }
}

function fishX() {
  const f = play.fight;
  return lerp(428, play.castTo ? play.castTo.x : 900, clamp(f ? f.dist : 0.6, 0, 1));
}
function fishLen() {
  const p = play.pending;
  return clamp(96 + Math.cbrt(p.kg) * 74, 110, 330);
}

// ---------------- view model for the painter ----------------
function viewModel(t) {
  const f = play.fight;
  const view = {
    state: play.phase,
    shadows: play.shadows,
    particles: play.particles,
    dayCaught: state.dayCaught,
    charge: play.phase === 'charging' ? play.charge : 0,
    swing: play.phase === 'casting' ? clamp(play.castT * 2.4, 0, 1)
      : play.phase === 'charging' ? -play.charge * 0.5 : 0,
    rodBend: play.phase === 'fight' ? clamp(0.25 + f.tension * 0.75, 0, 1)
      : play.phase === 'bite' ? 0.55 : 0,
    reeling: play.phase === 'fight' && play.holding,
    bobberDip: play.bobberDip,
    tension: f ? f.tension : 0,
    aimX: play.phase === 'charging' ? castLandingX(play.charge) : null,
    lineTarget: null, fightFish: null, approachFish: null, biteAt: null,
  };
  if (play.bobber && ['casting', 'waiting', 'bite'].includes(play.phase)) {
    view.lineTarget = { x: play.bobber.x, y: play.bobber.y };
  }
  if ((play.phase === 'waiting' || play.phase === 'bite') && play.pending) {
    // the fish that will bite circles in as the timer runs down
    const closeness = play.phase === 'bite' ? 1 : clamp(1 - play.biteIn / 6, 0.12, 0.92);
    const dir = Math.sin(t * 0.7) > 0 ? 1 : -1;
    view.approachFish = {
      species: play.pending.species,
      x: play.bobber.x - dir * (1 - closeness) * 190,
      y: WATER_Y + 74 - closeness * 22 + Math.sin(t * 2.2) * 5,
      len: fishLen() * 0.8, dir,
    };
  }
  if (play.phase === 'bite' && play.bobber) {
    view.biteAt = { x: play.bobber.x, y: WATER_Y };
    view.biteUrgent = true;
  }
  if (play.phase === 'fight' && play.pending) {
    const fx = fishX();
    const leapY = Math.sin(clamp(f.leap, 0, 1) * Math.PI) * 74;
    const fy = WATER_Y + 16 - leapY + Math.sin(t * 7) * 4;
    view.fightFish = { species: play.pending.species, x: fx, y: fy, len: fishLen() };
    view.lineTarget = { x: fx - fishLen() * 0.46, y: fy - 4 };
    view.fightName = `🐟 ${play.pending.species.name} · ${play.pending.kg.toFixed(1)} kg`;
    view.fightDist = f.dist;
    view.surging = f.surging;
  }
  return view;
}

// ---------------- input ----------------
function press() {
  ensureAudio();
  if (ui.panelOpen()) return;
  play.holding = true;
  if (play.phase === 'idle') startCharge();
  else if (play.phase === 'bite') hookSet();
  else if (play.phase === 'caught') backToIdle();
}
function release() {
  play.holding = false;
  if (play.phase === 'charging') releaseCast();
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.key >= '1' && e.key <= '3') chooseSpot(SPOTS[Number(e.key) - 1].id);
  else if (e.key === 'b' || e.key === 'B') toggleShop();
  else if (e.key === 'l' || e.key === 'L') toggleLog();
  else if (e.key === 'm' || e.key === 'M') toggleSound();
  else if (e.key === 'Escape') { ui.closePanels(); if (play.phase === 'caught') backToIdle(); }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { e.preventDefault(); release(); }
});
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', release);

function toggleShop() {
  ensureAudio();
  ui.renderShop(state, buyGear, chooseSpot);
  ui.togglePanel('shop');
}
function toggleLog() {
  ensureAudio();
  ui.renderLog(state);
  ui.togglePanel('log');
}
function toggleSound() {
  ensureAudio();
  const muted = setMuted(!isMuted());
  ui.els.btnSound.textContent = muted ? '🔇' : '🔊';
}
document.getElementById('btn-shop').addEventListener('click', toggleShop);
document.getElementById('btn-log').addEventListener('click', toggleLog);
document.getElementById('btn-sound').addEventListener('click', toggleSound);
document.getElementById('btn-keep').addEventListener('click', () => { ensureAudio(); backToIdle(); });
document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => document.getElementById(btn.dataset.close).classList.add('hidden'));
});

// ---------------- screenshot staging (?shot=1..4) ----------------
// Deterministic, honest states of the real game for the maker's
// screenshots: same code paths, staged progress so each frame shows
// a different beat — waiting on a bite, the fight, the catch, the shop.
function stageShot(n) {
  state = freshState();
  state.coins = 1285;
  state.gear = { rod: 1, line: 1, bait: 1 };
  state.unlockedSpots = ['pier', 'mangrove', 'deep'];
  state.dayWorth = 642; state.dayCaught = 9;
  state.totalCaught = 23; state.totalEarned = 2140;
  state.questIdx = 4;
  state.metrics = { caught: 23, rarePlus: 6, heavy: 2, species: 8, epicPlus: 0, earned: 2140 };
  for (const [id, count, best] of [
    ['bluegill', 6, 0.8], ['perch', 4, 1.2], ['trout', 3, 2.1], ['catfish', 2, 4.6],
    ['koi', 2, 3.1], ['pike', 2, 5.4], ['bass', 3, 4.2], ['eel', 1, 2.8],
  ]) state.log[id] = { count, bestKg: best };
  state.haul = [
    { name: 'Sun Perch', kg: 1.1, coins: 24, spotId: 'pier' },
    { name: 'Lantern Pike', kg: 5.4, coins: 168, spotId: 'mangrove' },
    { name: 'Copper Bass', kg: 4.2, coins: 132, spotId: 'pier' },
    { name: 'Moon Eel', kg: 2.8, coins: 96, spotId: 'deep' },
  ];
  play.shadows = [
    { x: 620, y: WATER_Y + 92, len: 84, dir: 1, speed: 0 },
    { x: 1080, y: WATER_Y + 140, len: 118, dir: -1, speed: 0 },
    { x: 860, y: WATER_Y + 180, len: 62, dir: 1, speed: 0 },
  ];
  const mk = (id, kg, coins) => ({ species: speciesById(id), kg, lengthCm: Math.round(20 + Math.cbrt(kg) * 30), coins });

  if (n === 1) { // dawn pier, bobber deep, a pike circling in
    state.spotId = 'pier';
    play.pending = mk('pike', 5.4, 168);
    play.charge = 0.8;
    play.castTo = { x: 1075, y: WATER_Y };
    play.bobber = { x: 1075, y: WATER_Y };
    play.biteIn = 1.1; play.nibbleAt = [];
    play.bobberDip = 0.4;
    setPhase('waiting');
    ui.setPrompt('Something big is circling the bobber…<span class="sub">Wait for the ! — then set the hook</span>');
  } else if (n === 2) { // mangrove dusk fight, surging, tension high
    state.spotId = 'mangrove';
    play.pending = mk('arowana', 6.8, 468);
    play.charge = 0.86;
    play.castTo = { x: 1060, y: WATER_Y };
    play.bobber = { x: 1060, y: WATER_Y };
    play.fight = { dist: 0.52, tension: 0.84, surging: true, calmT: 0, surgeT: 99, leap: 0.62, strength: 1.5 };
    play.holding = true;
    splashAt(760, WATER_Y, 46, 330);
    setPhase('fight');
  } else if (n === 3) { // moonlit deep, legendary catch card
    state.spotId = 'deep';
    play.pending = mk('leviathan', 31.5, 2240);
    state.log.leviathan = { count: 1, bestKg: 31.5 };
    state.metrics.species = 9;
    state.coins += 2240; state.dayWorth += 2240; state.dayCaught += 1;
    splashAt(440, WATER_Y, 40, 300);
    setPhase('caught');
    ui.showCatchCard(play.pending, true);
  } else if (n === 4) { // tackle shop over the dawn pier
    state.spotId = 'pier';
    setPhase('idle');
    ui.renderShop(state, buyGear, chooseSpot);
    ui.els.shopPanel.classList.remove('hidden');
  }
  refreshHud();
}

// ---------------- main loop ----------------
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) stageShot(Number(shotParam));
else refreshHud();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const t = now / 1000;
  if (!shotParam) update(dt, t);
  else { // staged shots: keep water/particles alive, hold the beat
    play.particles = play.particles.filter((p) => {
      p.life -= dt * 0.55; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      return p.life > 0 && p.y < WATER_Y + 26;
    });
    if (play.phase === 'fight') { // keep the splash topped up
      if (Math.random() < dt * 9) splashAt(760 + (Math.random() - 0.5) * 90, WATER_Y, 4, 260);
      play.fight.leap = 0.62 + Math.sin(t * 2.4) * 0.1;
    }
    if (play.phase === 'waiting') play.bobberDip = 0.35 + Math.sin(t * 3.1) * 0.22;
  }
  drawScene(ctx, spot(), t, viewModel(t));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

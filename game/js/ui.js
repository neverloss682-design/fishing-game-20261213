// Reel Dawn — DOM interface: HUD pills, spot tabs, quest strip, catch
// card, tackle shop and catch log. The game state lives in game.js;
// this module only renders it and forwards button presses.

import { SPECIES, SPOTS, GEAR, RARITY, spotById } from './species.js';
import { drawFish } from './render.js';

const $ = (id) => document.getElementById(id);
export const els = {
  coins: $('coins'), collection: $('collection'),
  dayWorth: $('day-worth'), dayCaught: $('day-caught'),
  spots: $('spots'), questText: $('quest-text'), questProgress: $('quest-progress'),
  prompt: $('prompt'), toast: $('toast'),
  catchCard: $('catch-card'), catchRarity: $('catch-rarity'),
  catchFish: $('catch-fish'), catchName: $('catch-name'),
  catchFlavor: $('catch-flavor'), catchWeight: $('catch-weight'),
  catchLength: $('catch-length'), catchValue: $('catch-value'),
  catchNew: $('catch-new'),
  shopPanel: $('shop-panel'), shopCoins: $('shop-coins'),
  shopItems: $('shop-items'), shopSpots: $('shop-spots'),
  logPanel: $('log-panel'), logSummary: $('log-summary'),
  logGrid: $('log-grid'), haulList: $('haul-list'),
  btnSound: $('btn-sound'),
};

let toastTimer = 0;
export function toast(message, ms = 2600) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), ms);
}

export function setPrompt(html) {
  if (els.prompt.innerHTML !== html) els.prompt.innerHTML = html;
}

export function renderHud(state) {
  els.coins.textContent = state.coins.toLocaleString('en-US');
  els.collection.textContent = `${Object.keys(state.log).length}/${SPECIES.length}`;
  els.dayWorth.textContent = `${state.dayWorth.toLocaleString('en-US')} 🪙`;
  els.dayCaught.textContent = String(state.dayCaught);
  const quest = state.quest;
  if (quest) {
    els.questText.textContent = quest.text;
    els.questProgress.textContent = `${Math.min(quest.progress, quest.goal)}/${quest.goal} · +${quest.reward} 🪙`;
  } else {
    els.questText.textContent = 'Every quest done — you are the lake legend now.';
    els.questProgress.textContent = '🏆';
  }
  // spot tabs
  els.spots.innerHTML = SPOTS.map((spot, i) => {
    const unlocked = state.unlockedSpots.includes(spot.id);
    const active = state.spotId === spot.id;
    const label = unlocked ? `${spot.icon} ${spot.name}` : `🔒 ${spot.name} · ${spot.unlock} 🪙`;
    return `<button type="button" data-spot="${spot.id}" class="${active ? 'active' : ''} ${unlocked ? '' : 'locked'}"
      title="${spot.blurb} (key ${i + 1})">${label}</button>`;
  }).join('');
}

export function showCatchCard(catchInfo, isNew) {
  const { species, kg, lengthCm, coins } = catchInfo;
  els.catchRarity.textContent = RARITY[species.rarity].label;
  els.catchRarity.className = species.rarity;
  els.catchName.textContent = species.name;
  els.catchFlavor.textContent = species.flavor;
  els.catchWeight.textContent = `${kg.toFixed(kg < 10 ? 2 : 1)} kg`;
  els.catchLength.textContent = `${lengthCm} cm`;
  els.catchValue.textContent = `+${coins} coins`;
  els.catchNew.classList.toggle('hidden', !isNew);
  const ctx = els.catchFish.getContext('2d');
  ctx.clearRect(0, 0, els.catchFish.width, els.catchFish.height);
  // little tank of water behind the portrait
  const grad = ctx.createLinearGradient(0, 0, 0, els.catchFish.height);
  grad.addColorStop(0, 'rgba(70,150,190,.35)'); grad.addColorStop(1, 'rgba(10,50,80,.55)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(6, 6, els.catchFish.width - 12, els.catchFish.height - 12, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,250,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(60 + i * 78, 34 + (i % 2) * 16, 26, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const len = Math.min(305, 150 + Math.cbrt(kg) * 56);
  drawFish(ctx, species, els.catchFish.width / 2, els.catchFish.height / 2 + 8, len, 1, { wiggle: 1.2 });
  els.catchCard.classList.remove('hidden');
}
export const hideCatchCard = () => els.catchCard.classList.add('hidden');

function pips(tier, max) {
  return '●'.repeat(tier + 1) + '○'.repeat(max - tier);
}

export function renderShop(state, onBuyGear, onBuySpot) {
  els.shopCoins.textContent = state.coins.toLocaleString('en-US');
  els.shopItems.innerHTML = '';
  for (const gear of GEAR) {
    const tier = state.gear[gear.id];
    const current = gear.tiers[tier];
    const next = gear.tiers[tier + 1];
    const row = document.createElement('div');
    row.className = 'shop-row';
    row.innerHTML = `
      <div class="icon">${gear.icon}</div>
      <div class="info">
        <div class="name">${gear.name}: ${current.name} <span class="tier">TIER ${tier + 1}/${gear.tiers.length}</span></div>
        <div class="desc">${next ? `Next: <b>${next.name}</b> — ${next.desc}` : current.desc}</div>
        <div class="pips">${pips(tier, gear.tiers.length - 1)}</div>
      </div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    if (!next) { btn.textContent = 'MAX ✓'; btn.className = 'owned'; btn.disabled = true; }
    else {
      btn.textContent = `Buy · ${next.price} 🪙`;
      btn.disabled = state.coins < next.price;
      btn.addEventListener('click', () => onBuyGear(gear.id));
    }
    row.appendChild(btn);
    els.shopItems.appendChild(row);
  }
  els.shopSpots.innerHTML = '';
  for (const spot of SPOTS) {
    const unlocked = state.unlockedSpots.includes(spot.id);
    const row = document.createElement('div');
    row.className = 'shop-row';
    const here = SPECIES.filter((s) => s.spots.includes(spot.id)).map((s) => s.name).join(' · ');
    row.innerHTML = `
      <div class="icon">${spot.icon}</div>
      <div class="info">
        <div class="name">${spot.name} ${state.spotId === spot.id ? '<span class="tier">YOU ARE HERE</span>' : ''}</div>
        <div class="desc">${spot.blurb}<br>Lives here: ${here}</div>
      </div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    if (unlocked) {
      btn.textContent = state.spotId === spot.id ? 'Fishing ✓' : 'Go fish →';
      btn.className = state.spotId === spot.id ? 'owned' : '';
      btn.disabled = state.spotId === spot.id;
    } else {
      btn.textContent = `Unlock · ${spot.unlock} 🪙`;
      btn.disabled = state.coins < spot.unlock;
    }
    btn.addEventListener('click', () => onBuySpot(spot.id));
    row.appendChild(btn);
    els.shopSpots.appendChild(row);
  }
}

export function renderLog(state) {
  const found = Object.keys(state.log).length;
  els.logSummary.textContent = `${found}/${SPECIES.length} species · ${state.totalCaught} fish · ${state.totalEarned.toLocaleString('en-US')} 🪙 earned`;
  els.logGrid.innerHTML = '';
  for (const species of SPECIES) {
    const entry = state.log[species.id];
    const cell = document.createElement('div');
    cell.className = 'log-cell';
    const canvas = document.createElement('canvas');
    canvas.width = 220; canvas.height = 92;
    const ctx = canvas.getContext('2d');
    drawFish(ctx, species, 110, 48, 168, 1, { wiggle: 0.8, silhouette: !entry });
    cell.appendChild(canvas);
    const info = document.createElement('div');
    info.innerHTML = entry
      ? `<div class="name">${species.name}</div>
         <div class="rarity ${species.rarity}">${RARITY[species.rarity].label}</div>
         <div class="meta">×${entry.count} · best ${entry.bestKg.toFixed(1)} kg</div>`
      : `<div class="name">???</div>
         <div class="rarity ${species.rarity}">${RARITY[species.rarity].label}</div>
         <div class="meta">${species.spots.map((id) => spotById(id).name).join(' · ')}</div>`;
    cell.appendChild(info);
    els.logGrid.appendChild(cell);
  }
  els.haulList.innerHTML = state.haul.length
    ? state.haul.slice(-8).reverse().map((h) =>
        `🐟 <b>${h.name}</b> — ${h.kg.toFixed(1)} kg · +${h.coins} 🪙 <span style="color:#8fb8cc">(${spotById(h.spotId).name})</span>`).join('<br>')
    : 'Nothing yet today. The lake is waiting — hold Space to charge your first cast.';
}

export function togglePanel(which) {
  const panel = which === 'shop' ? els.shopPanel : els.logPanel;
  const other = which === 'shop' ? els.logPanel : els.shopPanel;
  other.classList.add('hidden');
  panel.classList.toggle('hidden');
  return !panel.classList.contains('hidden');
}
export function closePanels() {
  els.shopPanel.classList.add('hidden');
  els.logPanel.classList.add('hidden');
}
export const panelOpen = () =>
  !els.shopPanel.classList.contains('hidden') || !els.logPanel.classList.contains('hidden');

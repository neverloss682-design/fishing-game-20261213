// Reel Dawn — the painter. Sky, layered water, pier, angler, parametric
// fish (each species drawn from its shape/pattern/colours), splash
// particles, and the fight furniture: tension bar, distance meter,
// cast-power arc. Pure canvas, no images.

export const W = 1280, H = 720;
export const WATER_Y = 448;
export const PIER_END = 336;
export const ANGLER = { x: 252, feetY: 464 };

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Deterministic scatter (stars, reeds, sparkles) so frames are stable.
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

export function rodTip(view) {
  const bend = view.rodBend || 0;               // 0..1 fight bend
  const charge = view.charge || 0;              // 0..1 cast charge
  const swing = view.swing || 0;                // -1 back .. 1 cast forward
  const baseAngle = -0.72 - charge * 0.55 + swing * 1.05 + bend * 0.5;
  const len = 215 - bend * 34;
  const hand = { x: ANGLER.x + 26, y: ANGLER.feetY - 74 };
  return {
    hand,
    tip: { x: hand.x + Math.cos(baseAngle) * len, y: hand.y + Math.sin(baseAngle) * len },
    angle: baseAngle, len, bend,
  };
}

function skyAndShore(ctx, spot, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, spot.sky[0]); sky.addColorStop(0.62, spot.sky[1]); sky.addColorStop(1, spot.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, WATER_Y);

  if (spot.night > 0.05) { // stars fade in with the dark
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const x = hash(i * 3 + 1) * W, y = hash(i * 3 + 2) * 330;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.globalAlpha = spot.night * tw * 0.9;
      ctx.fillRect(x, y, hash(i) > 0.85 ? 2.4 : 1.4, hash(i) > 0.85 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // sun / moon with halo
  const [sx, sy] = spot.sun;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
  halo.addColorStop(0, spot.night > 0.6 ? 'rgba(220,232,255,.5)' : 'rgba(255,220,150,.75)');
  halo.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = spot.sunColor;
  ctx.beginPath(); ctx.arc(sx, sy, spot.night > 0.6 ? 34 : 44, 0, TAU); ctx.fill();
  if (spot.night > 0.6) { // moon craters
    ctx.fillStyle = 'rgba(160,175,205,.55)';
    for (const [dx, dy, r] of [[-11, -6, 7], [9, 8, 5], [13, -13, 4], [-4, 14, 4]]) {
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, TAU); ctx.fill();
    }
  }

  // drifting clouds (skip the deep night, keep wisps)
  ctx.fillStyle = spot.night > 0.6 ? 'rgba(120,145,200,.16)' : 'rgba(255,240,220,.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i * 7 + 4) * 1500 + t * (4 + i * 1.6)) % 1500) - 110;
    const cy = 56 + hash(i * 7 + 5) * 170, s = 0.7 + hash(i * 7 + 6) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 17 * s, 0, 0, TAU);
    ctx.ellipse(cx + 44 * s, cy + 6 * s, 52 * s, 13 * s, 0, 0, TAU);
    ctx.ellipse(cx - 48 * s, cy + 7 * s, 46 * s, 12 * s, 0, 0, TAU);
    ctx.fill();
  }

  // two hill ridges + treeline silhouettes
  ridge(ctx, spot.hills, 0.55, 372, 46, 3.1);
  ridge(ctx, spot.hills, 1, 412, 34, 7.7);
  ctx.fillStyle = spot.hills;
  for (let i = 0; i < 46; i++) {
    const x = hash(i * 11 + 2) * W, hgt = 22 + hash(i * 11 + 3) * 34;
    if (x < PIER_END - 60) continue;
    ctx.beginPath();
    ctx.moveTo(x - 9, WATER_Y - 6); ctx.lineTo(x, WATER_Y - 6 - hgt); ctx.lineTo(x + 9, WATER_Y - 6);
    ctx.closePath(); ctx.fill();
  }
  // mangrove roots crowd the right shore at dusk
  if (spot.id === 'mangrove') {
    ctx.strokeStyle = '#24352c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const x = 1060 + i * 34, top = 300 + hash(i * 5) * 60;
      ctx.beginPath(); ctx.moveTo(x, top);
      ctx.quadraticCurveTo(x - 26, 400, x - 40, WATER_Y + 26);
      ctx.moveTo(x, top); ctx.quadraticCurveTo(x + 24, 405, x + 38, WATER_Y + 30);
      ctx.stroke();
      ctx.fillStyle = 'rgba(34,66,44,.9)';
      ctx.beginPath(); ctx.ellipse(x, top - 16, 52, 30, 0, 0, TAU); ctx.fill();
    }
  }
}

function ridge(ctx, color, alpha, baseY, amp, seed) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - hash(x + seed * 100) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
}

function water(ctx, spot, t, view) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, spot.water[0]); grad.addColorStop(0.35, spot.water[1]); grad.addColorStop(1, spot.water[2]);
  ctx.fillStyle = grad; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun/moon glitter path
  const [sx] = spot.sun;
  ctx.fillStyle = spot.night > 0.6 ? 'rgba(200,220,255,.5)' : 'rgba(255,214,140,.55)';
  for (let i = 0; i < 90; i++) {
    const row = hash(i * 13 + 1);
    const y = WATER_Y + 8 + row * 240;
    const spread = 26 + row * 150;
    const x = sx + (hash(i * 13 + 2) - 0.5) * 2 * spread + Math.sin(t * 1.6 + i * 2.4) * 7;
    const wdt = 8 + hash(i * 13 + 3) * (16 + row * 34);
    ctx.globalAlpha = 0.16 + 0.5 * Math.abs(Math.sin(t * 2.1 + i * 1.7)) * (1 - row * 0.55);
    ctx.fillRect(x - wdt / 2, y, wdt, 2.6);
  }
  ctx.globalAlpha = 1;

  // underwater light shafts + drifting weed silhouettes
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(t * 0.24 + i * 2) * 26;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 54, WATER_Y); ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,50,44,.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 380 + hash(i * 17 + 1) * 880, hgt = 46 + hash(i * 17 + 2) * 90;
    const sway = Math.sin(t * 0.9 + i * 1.9) * 12;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - hgt * 0.6, x + sway * 1.7, H - hgt);
    ctx.stroke();
  }

  // ambient fish shadows cruising under the surface
  for (const f of view.shadows) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.dir, 1);
    ctx.fillStyle = 'rgba(6,34,52,.42)';
    fishSilhouette(ctx, f.len, 'slim');
    ctx.restore();
  }

  // surface wave strokes
  ctx.strokeStyle = 'rgba(230,248,255,.5)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 6 + hash(i * 19 + 1) * 210;
    const x = ((hash(i * 19 + 2) * 1400 + t * (9 + hash(i) * 14)) % 1400) - 60;
    const wdt = 26 + hash(i * 19 + 3) * 54;
    ctx.globalAlpha = 0.14 + 0.3 * (1 - (y - WATER_Y) / 240);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + wdt / 2, y - 3.4, x + wdt, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // bright surface line
  ctx.fillStyle = 'rgba(240,252,255,.75)';
  ctx.fillRect(0, WATER_Y - 1.4, W, 2.6);
}

function pierAndAngler(ctx, spot, t, view) {
  // posts + cross braces first (they stand in the water)
  ctx.fillStyle = shade(spot.pier, -34);
  for (const x of [26, 118, 210, 302]) ctx.fillRect(x, WATER_Y - 8, 15, 150);
  ctx.strokeStyle = shade(spot.pier, -46); ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(30, WATER_Y + 66); ctx.lineTo(122, WATER_Y + 4);
  ctx.moveTo(214, WATER_Y + 66); ctx.lineTo(306, WATER_Y + 4);
  ctx.stroke();
  // deck planks
  for (let x = -6; x < PIER_END; x += 42) {
    ctx.fillStyle = shade(spot.pier, ((x / 42) % 2) * 14 - 4);
    ctx.fillRect(x, ANGLER.feetY, 40, 15);
  }
  ctx.fillStyle = shade(spot.pier, -26);
  ctx.fillRect(0, ANGLER.feetY + 15, PIER_END, 9);
  // lantern post + crate + bucket of today's catch
  ctx.fillStyle = shade(spot.pier, -40);
  ctx.fillRect(58, ANGLER.feetY - 118, 8, 118);
  ctx.fillRect(46, ANGLER.feetY - 128, 32, 8);
  const flicker = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
  const lamp = ctx.createRadialGradient(62, ANGLER.feetY - 104, 3, 62, ANGLER.feetY - 104, 74);
  lamp.addColorStop(0, `rgba(255,196,92,${0.75 * flicker})`); lamp.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = lamp; ctx.fillRect(-14, ANGLER.feetY - 182, 152, 152);
  ctx.fillStyle = '#3a2c1c'; ctx.fillRect(52, ANGLER.feetY - 116, 20, 24);
  ctx.fillStyle = '#ffcf7a'; ctx.fillRect(56, ANGLER.feetY - 112, 12, 16);
  ctx.fillStyle = '#8a5f36'; ctx.fillRect(150, ANGLER.feetY - 30, 44, 30);
  ctx.strokeStyle = '#5e3f22'; ctx.lineWidth = 3; ctx.strokeRect(150, ANGLER.feetY - 30, 44, 30);
  ctx.beginPath(); ctx.moveTo(150, ANGLER.feetY - 30); ctx.lineTo(194, ANGLER.feetY); ctx.stroke();
  ctx.fillStyle = '#4d6e7e';
  ctx.beginPath();
  ctx.moveTo(206, ANGLER.feetY - 26); ctx.lineTo(238, ANGLER.feetY - 26);
  ctx.lineTo(233, ANGLER.feetY); ctx.lineTo(211, ANGLER.feetY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,220,245,.85)';
  ctx.beginPath(); ctx.ellipse(222, ANGLER.feetY - 26, 16, 4, 0, 0, TAU); ctx.fill();
  if (view.dayCaught > 0) { // a tail sticking out of the bucket
    ctx.save(); ctx.translate(226, ANGLER.feetY - 34); ctx.rotate(-0.7 + Math.sin(t * 6) * 0.14);
    ctx.fillStyle = '#7fa8b8';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -9); ctx.lineTo(15, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawAngler(ctx, t, view);
}

function drawAngler(ctx, t, view) {
  const { x, feetY } = ANGLER;
  const lean = (view.charge || 0) * -7 + (view.swing || 0) * 9 + (view.rodBend || 0) * -11;
  const bob = Math.sin(t * 1.8) * 1.6;
  const hip = { x: x + lean * 0.4, y: feetY - 52 + bob };
  const shoulder = { x: x + 7 + lean, y: feetY - 92 + bob };
  ctx.lineCap = 'round';
  // legs + boots
  ctx.strokeStyle = '#33506b'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(x - 9, feetY - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(x + 17, feetY - 8); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 20, feetY - 9, 22, 9); ctx.fillRect(x + 9, feetY - 9, 24, 9);
  // coat
  ctx.fillStyle = '#c75b39';
  ctx.beginPath();
  ctx.moveTo(hip.x - 17, hip.y + 8);
  ctx.quadraticCurveTo(shoulder.x - 15, shoulder.y + 6, shoulder.x - 6, shoulder.y - 4);
  ctx.lineTo(shoulder.x + 15, shoulder.y - 2);
  ctx.quadraticCurveTo(hip.x + 19, hip.y - 6, hip.x + 16, hip.y + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a34a2e'; ctx.fillRect(hip.x - 16, hip.y + 2, 33, 7); // belt
  // head + hat
  const head = { x: shoulder.x + 4, y: shoulder.y - 17 };
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(head.x, head.y, 13.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5e4630';
  ctx.beginPath(); ctx.ellipse(head.x + 1, head.y - 8, 21, 5.5, -0.06, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(head.x, head.y - 13, 12.5, 8.5, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = '#c75b39'; ctx.fillRect(head.x - 12.5, head.y - 13, 25, 4.5);
  // arms to the rod grip; front arm cranks when reeling
  const rod = rodTip(view);
  const crank = view.reeling ? Math.sin(t * 17) * 6 : 0;
  ctx.strokeStyle = '#c75b39'; ctx.lineWidth = 10.5;
  ctx.beginPath(); ctx.moveTo(shoulder.x + 8, shoulder.y + 4);
  ctx.quadraticCurveTo(shoulder.x + 26, shoulder.y + 22, rod.hand.x - 4, rod.hand.y + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulder.x + 4, shoulder.y + 8);
  ctx.quadraticCurveTo(shoulder.x + 22, shoulder.y + 30 + crank, rod.hand.x + 3, rod.hand.y + 13 + crank); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(rod.hand.x - 2, rod.hand.y + 6, 5.5, 0, TAU); ctx.fill();
  // rod: tapered, bending toward the fish
  const bendPx = (view.rodBend || 0) * 66;
  const mid = {
    x: (rod.hand.x + rod.tip.x) / 2 + Math.cos(rod.angle + Math.PI / 2) * bendPx * 0.4,
    y: (rod.hand.y + rod.tip.y) / 2 + Math.sin(rod.angle + Math.PI / 2) * bendPx * 0.4 + bendPx * 0.32,
  };
  ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(rod.hand.x - Math.cos(rod.angle) * 26, rod.hand.y - Math.sin(rod.angle) * 26);
  ctx.quadraticCurveTo(mid.x, mid.y, rod.tip.x, rod.tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(mid.x, mid.y); ctx.quadraticCurveTo(
    (mid.x + rod.tip.x) / 2, (mid.y + rod.tip.y) / 2 + bendPx * 0.22, rod.tip.x, rod.tip.y); ctx.stroke();
  // reel drum
  ctx.fillStyle = '#39424e';
  ctx.beginPath(); ctx.arc(rod.hand.x + 2, rod.hand.y + 14, 8.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#cfd8dc';
  ctx.beginPath(); ctx.arc(rod.hand.x + 2, rod.hand.y + 14, 3.6, 0, TAU); ctx.fill();
}

function lineAndBobber(ctx, t, view) {
  const rod = rodTip(view);
  const target = view.lineTarget; // {x,y} bobber or hooked fish mouth
  if (!target) {
    // idle: short dangling line with the lure swinging
    const sway = Math.sin(t * 1.7) * 9;
    const lure = { x: rod.tip.x + sway, y: rod.tip.y + 64 };
    ctx.strokeStyle = 'rgba(240,248,255,.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(rod.tip.x, rod.tip.y);
    ctx.quadraticCurveTo(rod.tip.x + sway * 0.3, rod.tip.y + 34, lure.x, lure.y); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.ellipse(lure.x, lure.y + 4, 4.5, 7, sway * 0.02, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd97a'; ctx.fillRect(lure.x - 4.5, lure.y + 1, 9, 3);
    return;
  }
  const sag = view.state === 'fight' ? 6 : 44;
  ctx.strokeStyle = view.tension > 0.78 ? 'rgba(255,120,110,.95)' : 'rgba(240,248,255,.85)';
  ctx.lineWidth = view.state === 'fight' ? 2.2 : 1.7;
  ctx.beginPath(); ctx.moveTo(rod.tip.x, rod.tip.y);
  ctx.quadraticCurveTo((rod.tip.x + target.x) / 2, Math.max(rod.tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (view.state === 'waiting' || view.state === 'casting') {
    const dip = view.bobberDip || 0;
    const bx = target.x, by = target.y + Math.sin(t * 2.6) * 2.4 + dip * 13;
    // ripples
    ctx.strokeStyle = 'rgba(230,248,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = ((t * 26 + i * 17) % 52) + 6;
      ctx.globalAlpha = 0.5 * (1 - r / 58);
      ctx.beginPath(); ctx.ellipse(bx, WATER_Y + 3, r, r * 0.24, 0, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // bobber: red top, white belly, stem
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(bx, by, 9, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = '#7a1a12'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(bx, by - 8); ctx.lineTo(bx, by - 19); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(bx, by - 20, 3.4, 0, TAU); ctx.fill();
  }
}

// Body outline for a fish of length `len`, nose at +x, centred on origin.
function fishSilhouette(ctx, len, shape) {
  const depth = shape === 'deep' ? 0.46 : shape === 'round' ? 0.4 : shape === 'long' ? 0.2 : 0.3;
  const h = len * depth / 2;
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.quadraticCurveTo(len * 0.18, -h * 1.12, -len * 0.28, -h * 0.52);
  ctx.quadraticCurveTo(-len * 0.4, -h * 0.2, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.4, h * 0.2, -len * 0.28, h * 0.52);
  ctx.quadraticCurveTo(len * 0.18, h * 1.12, len / 2, 0);
  ctx.closePath(); ctx.fill();
  // tail fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.4, 0);
  ctx.lineTo(-len * 0.62, -h * 1.05);
  ctx.quadraticCurveTo(-len * 0.52, 0, -len * 0.62, h * 1.05);
  ctx.closePath(); ctx.fill();
}

// Full-colour species portrait. opts: {silhouette, wiggle, alpha}
export function drawFish(ctx, species, x, y, len, dir = 1, opts = {}) {
  const [top, belly, dark] = species.colors;
  const depth = species.shape === 'deep' ? 0.46 : species.shape === 'round' ? 0.4 : species.shape === 'long' ? 0.2 : 0.3;
  const h = len * depth / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const wig = Math.sin(opts.wiggle || 0) * len * 0.05;
  ctx.rotate(wig / len);

  if (species.pattern === 'glow' && !opts.silhouette) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.72);
    glow.addColorStop(0, 'rgba(255,217,122,.4)'); glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.72, 0, TAU); ctx.fill();
  }

  // tail + fins (behind body)
  ctx.fillStyle = opts.silhouette ? '#12293e' : dark;
  ctx.globalAlpha *= 0.92;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.58, -h * 1.25 + wig, -len * 0.64, -h * 1.1 + wig);
  ctx.quadraticCurveTo(-len * 0.52, wig * 0.4, -len * 0.64, h * 1.1 + wig);
  ctx.quadraticCurveTo(-len * 0.58, h * 1.25 + wig, -len * 0.38, 0);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); // dorsal fin
  ctx.moveTo(len * 0.14, -h * 0.86);
  ctx.quadraticCurveTo(-len * 0.05, -h * 1.55, -len * 0.3, -h * 0.6);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.78, len * 0.14, -h * 0.86);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;

  // body with vertical gradient
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  if (opts.silhouette) { grad.addColorStop(0, '#16344e'); grad.addColorStop(1, '#0d2438'); }
  else { grad.addColorStop(0, top); grad.addColorStop(0.55, top); grad.addColorStop(1, belly); }
  ctx.fillStyle = grad;
  fishSilhouetteBodyOnly(ctx, len, h);

  if (!opts.silhouette) {
    ctx.save();
    fishSilhouetteBodyOnly(ctx, len, h, true); // clip to body
    if (species.pattern === 'stripes') {
      ctx.fillStyle = dark; ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) {
        const sx = len * (0.28 - i * 0.16);
        ctx.beginPath();
        ctx.moveTo(sx, -h); ctx.lineTo(sx - len * 0.05, h); ctx.lineTo(sx - len * 0.11, h); ctx.lineTo(sx - len * 0.06, -h);
        ctx.closePath(); ctx.fill();
      }
    } else if (species.pattern === 'bands') {
      ctx.fillStyle = dark; ctx.globalAlpha = 0.4;
      for (let i = 0; i < 4; i++) ctx.fillRect(len * (0.3 - i * 0.19), -h, len * 0.07, h * 2);
    } else if (species.pattern === 'spots') {
      ctx.fillStyle = belly === '#e8e2d4' || species.id === 'koi-king' ? '#e4572e' : dark;
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 16; i++) {
        const px = (hash(i * 3 + len) - 0.42) * len * 0.92;
        const py = (hash(i * 3 + 1 + len) - 0.5) * h * 1.5;
        ctx.beginPath(); ctx.arc(px, py, len * (0.02 + hash(i + len) * 0.035), 0, TAU); ctx.fill();
      }
    } else if (species.pattern === 'glow') {
      ctx.fillStyle = '#ffe9a3';
      for (let i = 0; i < 7; i++) {
        const px = len * (0.34 - i * 0.12);
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin((opts.wiggle || 0) * 2 + i * 1.4);
        ctx.beginPath(); ctx.arc(px, Math.sin(i * 1.7) * h * 0.34, len * 0.028, 0, TAU); ctx.fill();
      }
    }
    // lateral shine
    ctx.globalAlpha = 0.28; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(len * 0.08, -h * 0.42, len * 0.3, h * 0.2, -0.08, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;

    // gill curve, pectoral fin, eye, mouth
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.6, len * 0.014); ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.arc(len * 0.26, 0, h * 0.78, -1.15, 1.15); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = dark; ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(len * 0.16, h * 0.3);
    ctx.quadraticCurveTo(len * 0.02, h * 0.95, -len * 0.08, h * 0.82);
    ctx.quadraticCurveTo(len * 0.04, h * 0.42, len * 0.16, h * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    const eyeR = Math.max(2.4, len * 0.033);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.24, eyeR, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10222f';
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.24, eyeR * 0.55, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.39, -h * 0.32, eyeR * 0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.6, len * 0.016); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(len * 0.47, h * 0.1, len * 0.045, 0.4, 2.2); ctx.stroke();
    if (species.id === 'catfish') { // whiskers
      ctx.lineWidth = Math.max(1.4, len * 0.012);
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(len * 0.46, h * 0.12 * s);
        ctx.quadraticCurveTo(len * 0.62, h * 0.5 * s, len * 0.72, h * 0.34 * s); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function fishSilhouetteBodyOnly(ctx, len, h, clip = false) {
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.quadraticCurveTo(len * 0.18, -h * 1.12, -len * 0.28, -h * 0.52);
  ctx.quadraticCurveTo(-len * 0.4, -h * 0.2, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.4, h * 0.2, -len * 0.28, h * 0.52);
  ctx.quadraticCurveTo(len * 0.18, h * 1.12, len / 2, 0);
  ctx.closePath();
  if (clip) ctx.clip(); else ctx.fill();
}

export function splash(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1) * 0.9;
    ctx.fillStyle = p.foam ? '#eefaff' : '#bfe6f7';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Fight furniture: tension bar with safe/danger zones + distance meter.
export function fightHud(ctx, view, t) {
  const bw = 560, bx = (W - bw) / 2, by = 168;
  ctx.fillStyle = 'rgba(6,22,36,.78)';
  roundRect(ctx, bx - 18, by - 40, bw + 36, 104, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,.5)'; ctx.lineWidth = 1.6;
  roundRect(ctx, bx - 18, by - 40, bw + 36, 104, 16); ctx.stroke();

  ctx.fillStyle = '#f4ecd8';
  ctx.font = '900 21px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(view.fightName || 'FISH ON!', bx, by - 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = view.surging ? '#ff8a7a' : '#9fe3ff';
  ctx.fillText(view.surging ? '⚠ IT SURGES — EASE OFF!' : 'HOLD TO REEL', bx + bw, by - 12);

  // tension track: green -> amber -> red snap zone
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#57c46a'); grad.addColorStop(0.55, '#a8c64a');
  grad.addColorStop(0.78, '#f0a832'); grad.addColorStop(0.93, '#e4572e'); grad.addColorStop(1, '#c22e2e');
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  roundRect(ctx, bx, by, bw, 24, 12); ctx.fill();
  ctx.save();
  roundRect(ctx, bx, by, bw, 24, 12); ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, bw * clamp(view.tension, 0, 1), 24);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.4;
  roundRect(ctx, bx, by, bw, 24, 12); ctx.stroke();
  // snap marker
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath();
  ctx.moveTo(bx + bw - 3, by - 7); ctx.lineTo(bx + bw + 5, by - 16); ctx.lineTo(bx + bw + 5, by + 2);
  ctx.closePath(); ctx.fill();
  ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f4ecd8'; ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', bx, by + 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(view.tension * 100)}%`, bx + bw, by + 44);

  // distance-to-pier meter
  const dy = by + 52;
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  roundRect(ctx, bx, dy, bw, 10, 5); ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  roundRect(ctx, bx, dy, bw * clamp(1 - view.fightDist, 0, 1), 10, 5); ctx.fill();
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#bcd8ea'; ctx.textAlign = 'left';
  ctx.fillText('🎣 reel it to the pier', bx, dy + 26);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.max(0, view.fightDist * 42).toFixed(0)} m out`, bx + bw, dy + 26);
  if (view.tension > 0.82) { // danger pulse frame
    ctx.strokeStyle = `rgba(255,80,60,${0.35 + 0.3 * Math.sin(t * 14)})`;
    ctx.lineWidth = 5; ctx.strokeRect(4, 4, W - 8, H - 8);
  }
}

// Cast charge arc near the angler + landing marker on the water.
export function castHud(ctx, view, t) {
  if (view.charge > 0.01) {
    const cx = ANGLER.x + 66, cy = ANGLER.feetY - 150, r = 52;
    ctx.strokeStyle = 'rgba(6,22,36,.55)'; ctx.lineWidth = 17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
    const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    grad.addColorStop(0, '#57c46a'); grad.addColorStop(0.7, '#f0a832'); grad.addColorStop(1, '#e4572e');
    ctx.strokeStyle = grad; ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(view.charge, 0, 1)));
    ctx.stroke();
    ctx.fillStyle = '#fff7e0';
    ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(view.charge * 100)}%`, cx, cy + 8);
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#cfeaff';
    ctx.fillText('CAST POWER', cx, cy + 30);
  }
  if (view.aimX) { // where the cast will land, with depth rings
    const x = view.aimX;
    ctx.strokeStyle = 'rgba(255,217,122,.9)'; ctx.lineWidth = 2.4;
    for (const r of [14, 30]) {
      ctx.globalAlpha = r === 14 ? 0.95 : 0.45;
      ctx.beginPath(); ctx.ellipse(x, WATER_Y + 4, r, r * 0.26, 0, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(x, WATER_Y + 4, 3.6, 0, TAU); ctx.fill();
    const deep = x > 880;
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,22,36,.7)';
    const label = deep ? 'DEEP — big & rare' : x > 640 ? 'MID WATER' : 'SHALLOWS';
    const wdt = ctx.measureText(label).width + 22;
    roundRect(ctx, x - wdt / 2, WATER_Y - 44, wdt, 26, 13); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.fillText(label, x, WATER_Y - 26);
  }
}

export function biteBubble(ctx, x, y, t, urgent) {
  const bounce = Math.abs(Math.sin(t * (urgent ? 13 : 6))) * (urgent ? 12 : 6);
  const by = y - 58 - bounce;
  ctx.fillStyle = urgent ? '#e23b2e' : '#ffd97a';
  ctx.beginPath(); ctx.arc(x, by, urgent ? 27 : 21, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 8, by + (urgent ? 22 : 17)); ctx.lineTo(x + 8, by + (urgent ? 22 : 17)); ctx.lineTo(x, by + 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = urgent ? '#ffffff' : '#7a4b12';
  ctx.font = `900 ${urgent ? 36 : 27}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('!', x, by + (urgent ? 13 : 10));
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

export function drawScene(ctx, spot, t, view) {
  skyAndShore(ctx, spot, t);
  water(ctx, spot, t, view);
  // hooked fish under / breaking the surface, behind the pier posts
  if (view.fightFish) {
    const f = view.fightFish;
    drawFish(ctx, f.species, f.x, f.y, f.len, -1, { wiggle: t * 9, alpha: f.y > WATER_Y + 26 ? 0.82 : 1 });
  }
  if (view.approachFish) { // the shadow closing on the bobber
    const f = view.approachFish;
    drawFish(ctx, f.species, f.x, f.y, f.len, f.dir, { wiggle: t * 6, alpha: 0.55 });
  }
  pierAndAngler(ctx, spot, t, view);
  lineAndBobber(ctx, t, view);
  splash(ctx, view.particles);
  if (view.biteAt) biteBubble(ctx, view.biteAt.x, view.biteAt.y, t, view.biteUrgent);
  castHud(ctx, view, t);
  if (view.state === 'fight') fightHud(ctx, view, t);
  // soft vignette to seat the scene
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(2,10,20,.34)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

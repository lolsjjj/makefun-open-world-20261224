// Author: lolsjjj
// Lanternfall Vale — canvas rendering: layered terrain, water, roads, houses,
// trees, landmarks, characters, beasts, windcarts, the golden quest route,
// lantern light against the night, weather, minimap and the full vale map.

import { REGIONS, SETTLEMENTS, LANDMARKS, COLLECTIBLE_KINDS } from './data.js';
import { T, TILE, TX, TY, tileAt, regionAt } from './world.js';
import { daylight, lanternRadius } from './state.js';

const kindColor = Object.fromEntries(COLLECTIBLE_KINDS.map((c) => [c.kind, c.color]));

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tileColor(world, tx, ty, t, time) {
  const region = regionAt(tx, ty);
  const shade = world.shade[ty * TX + tx];
  const pick = region.grass[Math.floor(shade * 3) % 3];
  switch (t) {
    case T.WATER: {
      const w = Math.sin(time * 1.6 + tx * 0.7 + ty * 1.1) * 0.5 + 0.5;
      return region.biome === 'marsh' ? (w > 0.6 ? '#3d7a6e' : '#35685e')
        : (w > 0.65 ? '#4a90b8' : w > 0.35 ? '#3f82ac' : '#35749e');
    }
    case T.ROAD: return shade > 0.5 ? '#c9ab7a' : '#bfa071';
    case T.BRIDGE: return '#9a7648';
    case T.PLAZA: return shade > 0.5 ? '#d8c49a' : '#cdb88e';
    case T.SAND: return shade > 0.5 ? '#e6cc9c' : '#dec08e';
    case T.SALT: return shade > 0.5 ? '#f2dfe4' : '#ecd2da';
    case T.SNOW: return shade > 0.5 ? '#eef4fa' : '#e2ecf4';
    case T.MOUNTAIN: return shade > 0.5 ? '#8a94a4' : '#79838f';
    case T.ROCK: return shade > 0.5 ? '#9a958a' : '#8a857a';
    case T.MARSH: return shade > 0.5 ? '#4a7a5e' : '#406e54';
    case T.FIELD: return (Math.floor(ty / 2) % 2 === 0) ? '#d9b84a' : '#cdaa3e';
    case T.FOREST: return region.biome === 'thorn' ? '#54663e' : shade > 0.5 ? '#4e7a44' : '#466e3c';
    default: return pick;
  }
}

function drawTileDetails(ctx, world, tx, ty, t, x, y, time) {
  const shade = world.shade[ty * TX + tx];
  if (t === T.WATER) {
    if (shade > 0.72) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const off = Math.sin(time * 2 + tx) * 4;
      ctx.moveTo(x + 8 + off, y + 14 + shade * 14);
      ctx.lineTo(x + 24 + off, y + 14 + shade * 14);
      ctx.stroke();
    }
  } else if (t === T.FIELD) {
    ctx.strokeStyle = 'rgba(150,110,30,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 7 + i * 13, y + 34);
      ctx.lineTo(x + 9 + i * 13, y + 10 + shade * 8);
      ctx.stroke();
    }
  } else if (t === T.MOUNTAIN) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 4);
    ctx.lineTo(x + 30, y + 20);
    ctx.lineTo(x + 10, y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(60,70,85,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 4);
    ctx.lineTo(x + 38, y + 38);
    ctx.lineTo(x + 20, y + 38);
    ctx.closePath();
    ctx.fill();
  } else if (t === T.BRIDGE) {
    ctx.fillStyle = 'rgba(70,48,24,0.55)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 2, y + 4 + i * 10, TILE - 4, 3);
  } else if (t === T.MARSH && shade > 0.6) {
    // Glowing fen reeds.
    const glow = 0.5 + Math.sin(time * 2.4 + tx * 1.7 + ty) * 0.5;
    ctx.fillStyle = `rgba(127,212,192,${0.35 + glow * 0.5})`;
    ctx.beginPath();
    ctx.arc(x + 12 + shade * 16, y + 12 + shade * 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if ((t === T.GRASS || t === T.FOREST) && shade > 0.86) {
    ctx.fillStyle = 'rgba(255,240,180,0.8)';
    ctx.beginPath(); ctx.arc(x + 12, y + 26, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,210,0.8)';
    ctx.beginPath(); ctx.arc(x + 28, y + 14, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawPerson(ctx, x, y, opts = {}) {
  const {
    color = '#c96f3a', skin = '#f0c8a0', scale = 1, facing = 1, walkPhase = 0,
    lantern = false, hat = null, name = null, gathering = false,
  } = opts;
  const s = scale;
  const bob = Math.abs(Math.sin(walkPhase)) * 2.2 * s;
  // Shadow.
  ctx.fillStyle = 'rgba(30,35,25,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 2 * s, 11 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  const legSwing = Math.sin(walkPhase) * 6 * s;
  ctx.strokeStyle = '#4a3a2e';
  ctx.lineWidth = 4.5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 3 * s, y - 12 * s - bob); ctx.lineTo(x - 3 * s + legSwing, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3 * s, y - 12 * s - bob); ctx.lineTo(x + 3 * s - legSwing, y); ctx.stroke();
  // Cloak / tunic body.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 10 * s - bob);
  ctx.quadraticCurveTo(x - 10 * s, y - 30 * s - bob, x, y - 32 * s - bob);
  ctx.quadraticCurveTo(x + 10 * s, y - 30 * s - bob, x + 9 * s, y - 10 * s - bob);
  ctx.quadraticCurveTo(x, y - 6 * s - bob, x - 9 * s, y - 10 * s - bob);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x - 9 * s, y - 18 * s - bob, 18 * s, 3 * s); // belt sash
  // Arms.
  ctx.strokeStyle = color;
  ctx.lineWidth = 4 * s;
  const armSwing = Math.sin(walkPhase) * 5 * s;
  ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 27 * s - bob); ctx.lineTo(x - 12 * s, y - 15 * s - bob + armSwing); ctx.stroke();
  if (lantern) {
    // Raised lantern arm — the hero pose.
    ctx.beginPath(); ctx.moveTo(x + 8 * s, y - 27 * s - bob); ctx.lineTo(x + 17 * s * facing, y - 22 * s - bob); ctx.stroke();
    drawLantern(ctx, x + 19 * s * facing, y - 16 * s - bob, s);
  } else {
    ctx.beginPath(); ctx.moveTo(x + 8 * s, y - 27 * s - bob); ctx.lineTo(x + 12 * s, y - 15 * s - bob - armSwing); ctx.stroke();
  }
  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, y - 39 * s - bob, 7.5 * s, 0, Math.PI * 2); ctx.fill();
  // Hair / hat.
  if (hat) {
    ctx.fillStyle = hat;
    ctx.beginPath(); ctx.ellipse(x, y - 44 * s - bob, 10 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 45 * s - bob, 6 * s, Math.PI, 0); ctx.fill();
  } else {
    ctx.fillStyle = '#5a4030';
    ctx.beginPath(); ctx.arc(x, y - 41 * s - bob, 7.5 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#2e2620';
  ctx.beginPath(); ctx.arc(x - 2.6 * s + facing * 1.4 * s, y - 38.5 * s - bob, 1.1 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 2.6 * s + facing * 1.4 * s, y - 38.5 * s - bob, 1.1 * s, 0, Math.PI * 2); ctx.fill();
  if (gathering) {
    ctx.fillStyle = 'rgba(255,215,106,0.95)';
    ctx.font = `${13 * s}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', x, y - 54 * s - bob);
  }
  if (name) {
    ctx.font = `600 ${12 * s}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,24,18,0.55)';
    const w = ctx.measureText(name).width + 12;
    roundRect(ctx, x - w / 2, y - 68 * s, w, 17 * s, 8 * s);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.fillText(name, x, y - 56 * s);
  }
}

export function drawLantern(ctx, x, y, s = 1) {
  ctx.strokeStyle = '#3a2e20';
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 9 * s); ctx.lineTo(x, y - 4 * s); ctx.stroke();
  ctx.fillStyle = '#4a3826';
  roundRect(ctx, x - 5 * s, y - 5 * s, 10 * s, 13 * s, 2.5 * s);
  ctx.fill();
  const flicker = 0.85 + Math.sin(performance.now() / 90) * 0.15;
  ctx.fillStyle = `rgba(255,${Math.floor(205 * flicker)},90,0.98)`;
  roundRect(ctx, x - 3.4 * s, y - 3.4 * s, 6.8 * s, 9.6 * s, 2 * s);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,250,220,0.95)';
  ctx.beginPath(); ctx.arc(x, y + 1.4 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
}

function drawTree(ctx, tree, x, y, time) {
  const s = tree.s;
  const region = REGIONS.find((r) => r.id === tree.region) ?? REGIONS[4];
  ctx.fillStyle = 'rgba(30,40,25,0.28)';
  ctx.beginPath(); ctx.ellipse(x + 6 * s, y + 3, 16 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 2.6 * s, y - 16 * s, 5.2 * s, 17 * s);
  const sway = Math.sin(time * 1.1 + tree.tx * 0.8 + tree.ty) * 1.6 * s;
  if (tree.kind === 'snow' || tree.kind === 'highland') {
    // Pine.
    for (let i = 0; i < 3; i++) {
      const w = (24 - i * 6) * s, top = y - (30 + i * 15) * s;
      ctx.fillStyle = i === 2 ? region.treeTop : region.tree;
      ctx.beginPath();
      ctx.moveTo(x + sway * (i + 1) * 0.4, top);
      ctx.lineTo(x + w / 2, top + 22 * s);
      ctx.lineTo(x - w / 2, top + 22 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (tree.kind === 'desert' || tree.kind === 'coast') {
    // Palm / scrub.
    ctx.strokeStyle = region.tree;
    ctx.lineWidth = 3.4 * s;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + sway * 0.02;
      ctx.beginPath();
      ctx.moveTo(x, y - 22 * s);
      ctx.quadraticCurveTo(x + Math.cos(a) * 16 * s, y - 30 * s + Math.sin(a) * 6 * s,
        x + Math.cos(a) * 24 * s, y - 20 * s + Math.sin(a) * 10 * s);
      ctx.stroke();
    }
  } else {
    // Round canopy, layered.
    const blobs = [[0, -34, 19], [-13, -24, 13], [13, -24, 13], [0, -20, 15]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = i === 0 ? region.treeTop : region.tree;
      ctx.beginPath();
      ctx.arc(x + dx * s + sway, y + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(x - 6 * s + sway, y - 40 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    if (tree.kind === 'forest') {
      // Emberwood copper glow-fruit.
      ctx.fillStyle = 'rgba(255,170,80,0.9)';
      ctx.beginPath(); ctx.arc(x + 8 * s + sway, y - 28 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 10 * s + sway, y - 22 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBuilding(ctx, b, x, y, night) {
  const w = b.w * TILE, h = b.h * TILE;
  ctx.fillStyle = 'rgba(30,35,25,0.3)';
  ctx.beginPath(); ctx.ellipse(x + w / 2 + 8, y + h + 4, w * 0.55, 10, 0, 0, Math.PI * 2); ctx.fill();
  // Walls.
  ctx.fillStyle = b.wall;
  ctx.fillRect(x, y + h * 0.32, w, h * 0.68);
  ctx.fillStyle = 'rgba(120,90,60,0.35)';
  ctx.fillRect(x, y + h * 0.32, w, 4);
  // Timber framing.
  ctx.strokeStyle = 'rgba(90,64,40,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, y + h * 0.34, w - 4, h * 0.64);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + h * 0.34); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  // Roof.
  const roofH = (b.tall ? 52 : 38);
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h * 0.38);
  ctx.lineTo(x + w / 2, y + h * 0.38 - roofH);
  ctx.lineTo(x + w + 10, y + h * 0.38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h * 0.38);
  ctx.lineTo(x + w / 2, y + h * 0.38 - roofH);
  ctx.lineTo(x + w / 2, y + h * 0.38);
  ctx.closePath(); ctx.fill();
  // Chimney + smoke handled by particles in main.
  ctx.fillStyle = '#8a7a6a';
  ctx.fillRect(x + w * 0.72, y + h * 0.38 - roofH * 0.72, 12, 22);
  // Door and windows (lit at night — the vale gathers to light).
  ctx.fillStyle = '#5a4030';
  roundRect(ctx, x + w / 2 - 11, y + h - 40, 22, 40, 9);
  ctx.fill();
  const win = night > 0.4 ? '#ffd76a' : '#7a9ab8';
  ctx.fillStyle = win;
  ctx.fillRect(x + 14, y + h * 0.52, 16, 16);
  ctx.fillRect(x + w - 30, y + h * 0.52, 16, 16);
  ctx.strokeStyle = 'rgba(90,64,40,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 14, y + h * 0.52, 16, 16);
  ctx.strokeRect(x + w - 30, y + h * 0.52, 16, 16);
}

function drawShrine(ctx, x, y, lit, time) {
  ctx.fillStyle = 'rgba(30,35,25,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8b0a0';
  ctx.fillRect(x - 26, y - 8, 52, 12);
  ctx.fillStyle = '#a89f8d';
  ctx.fillRect(x - 20, y - 16, 40, 10);
  // Pillars and roof.
  ctx.fillStyle = '#c9c0ac';
  ctx.fillRect(x - 20, y - 52, 7, 38);
  ctx.fillRect(x + 13, y - 52, 7, 38);
  ctx.fillStyle = lit ? '#c96f3a' : '#6a6a72';
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 50);
  ctx.lineTo(x, y - 74);
  ctx.lineTo(x + 30, y - 50);
  ctx.closePath(); ctx.fill();
  // The shrine flame.
  if (lit) {
    const flick = Math.sin(time * 6) * 2;
    const grad = ctx.createRadialGradient(x, y - 30, 2, x, y - 30, 46);
    grad.addColorStop(0, 'rgba(255,215,106,0.85)');
    grad.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y - 30, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(x, y - 46 + flick);
    ctx.quadraticCurveTo(x + 9, y - 30, x, y - 18);
    ctx.quadraticCurveTo(x - 9, y - 30, x, y - 46 + flick);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(x, y - 27, 4.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#4a4a52';
    ctx.beginPath(); ctx.arc(x, y - 28, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,210,230,0.8)';
    ctx.font = '600 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('z z', x + 14, y - 52 + Math.sin(time * 2) * 3);
  }
}

function drawLandmark(ctx, lm, x, y, time, beaconLit) {
  ctx.fillStyle = 'rgba(30,35,25,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 42, 12, 0, 0, Math.PI * 2); ctx.fill();
  switch (lm.kind) {
    case 'spire': {
      // Crownspire Beacon: a great stone spire with a brazier.
      ctx.fillStyle = '#9a927f';
      ctx.beginPath();
      ctx.moveTo(x - 44, y);
      ctx.lineTo(x - 20, y - 190);
      ctx.lineTo(x + 20, y - 190);
      ctx.lineTo(x + 44, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(x - 44, y); ctx.lineTo(x - 20, y - 190); ctx.lineTo(x, y - 190); ctx.lineTo(x, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a7260';
      for (let i = 0; i < 5; i++) ctx.fillRect(x - 34 + i * 3, y - 36 - i * 34, 68 - i * 6, 5);
      // Banner.
      ctx.fillStyle = '#6a4a8a';
      ctx.beginPath();
      ctx.moveTo(x - 14, y - 150);
      ctx.lineTo(x + 14, y - 150);
      ctx.lineTo(x + 14, y - 104);
      ctx.lineTo(x, y - 114);
      ctx.lineTo(x - 14, y - 104);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.font = '20px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('✦', x, y - 122);
      // Brazier.
      ctx.fillStyle = '#4a4238';
      ctx.beginPath();
      ctx.moveTo(x - 26, y - 192); ctx.lineTo(x + 26, y - 192); ctx.lineTo(x + 14, y - 172); ctx.lineTo(x - 14, y - 172);
      ctx.closePath(); ctx.fill();
      if (beaconLit) {
        const flick = Math.sin(time * 7) * 4;
        const grad = ctx.createRadialGradient(x, y - 215, 4, x, y - 215, 150);
        grad.addColorStop(0, 'rgba(255,220,130,0.9)');
        grad.addColorStop(0.4, 'rgba(255,170,70,0.45)');
        grad.addColorStop(1, 'rgba(255,150,50,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y - 215, 150, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffbe4a';
        ctx.beginPath();
        ctx.moveTo(x, y - 258 + flick);
        ctx.quadraticCurveTo(x + 24, y - 215, x, y - 190);
        ctx.quadraticCurveTo(x - 24, y - 215, x, y - 258 + flick);
        ctx.fill();
        ctx.fillStyle = '#fff6d8';
        ctx.beginPath(); ctx.arc(x, y - 208, 11, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#3a3a42';
        ctx.beginPath(); ctx.ellipse(x, y - 190, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'oak': {
      ctx.fillStyle = '#5a4030';
      ctx.beginPath();
      ctx.moveTo(x - 14, y); ctx.quadraticCurveTo(x - 8, y - 70, x - 20, y - 104);
      ctx.lineTo(x - 6, y - 108); ctx.quadraticCurveTo(x, y - 70, x + 8, y - 108);
      ctx.lineTo(x + 22, y - 100); ctx.quadraticCurveTo(x + 10, y - 60, x + 15, y);
      ctx.closePath(); ctx.fill();
      const blobs = [[0, -138, 58], [-48, -108, 38], [48, -108, 38], [-24, -88, 34], [26, -86, 34]];
      blobs.forEach(([dx, dy, r], i) => {
        ctx.fillStyle = i === 0 ? '#c96f3a' : i % 2 ? '#a85a34' : '#b86438';
        ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,215,106,0.95)';
      for (let i = 0; i < 9; i++) {
        const a = time * 0.7 + i * 0.9;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * (34 + (i % 3) * 14), y - 112 + Math.sin(a * 1.3) * 26, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'stones': {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sx = x + Math.cos(a) * 52, sy = y + Math.sin(a) * 20;
        ctx.fillStyle = i % 2 ? '#8a94a4' : '#9aa4b4';
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.sin(i * 2.4) * 0.08);
        ctx.fillRect(-11, -64 - (i % 3) * 10, 22, 64 + (i % 3) * 10);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(-11, -64 - (i % 3) * 10, 22, 7);
        ctx.restore();
      }
      break;
    }
    case 'garden': {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, r = 12 + (i % 7) * 11;
        const fx = x + Math.cos(a) * r * 1.5, fy = y + Math.sin(a) * r * 0.55;
        ctx.strokeStyle = '#4e7a44'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 16); ctx.stroke();
        ctx.fillStyle = ['#ffd76a', '#f2b8c8', '#c9a2ff', '#fff6e0'][i % 4];
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2 + time * 0.4;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(pa) * 5, fy - 18 + Math.sin(pa) * 5, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#e08a3a';
        ctx.beginPath(); ctx.arc(fx, fy - 18, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'ruin': {
      ctx.fillStyle = '#b0a58e';
      [[-52, 74], [-20, 96], [16, 58], [48, 84]].forEach(([dx, h]) => {
        ctx.fillRect(x + dx - 9, y - h, 18, h);
        ctx.fillStyle = '#c2b89e';
        ctx.fillRect(x + dx - 13, y - h - 8, 26, 9);
        ctx.fillStyle = '#b0a58e';
      });
      ctx.fillRect(x - 62, y - 106, 124, 12);
      ctx.fillStyle = 'rgba(90,140,80,0.7)';
      ctx.beginPath(); ctx.arc(x - 40, y - 96, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 34, y - 100, 13, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'windmill': {
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.moveTo(x - 26, y); ctx.lineTo(x - 15, y - 104); ctx.lineTo(x + 15, y - 104); ctx.lineTo(x + 26, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c98a2e';
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 102); ctx.lineTo(x, y - 132); ctx.lineTo(x + 20, y - 102);
      ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.translate(x, y - 112);
      ctx.rotate(time * 0.55);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = 'rgba(245,238,220,0.95)';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(9, -12); ctx.lineTo(9, -62); ctx.lineTo(0, -58);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -62); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#5a4030';
      roundRect(ctx, x - 10, y - 38, 20, 38, 8); ctx.fill();
      break;
    }
    case 'tower': {
      ctx.fillStyle = '#a89a80';
      ctx.fillRect(x - 28, y - 128, 56, 128);
      ctx.fillStyle = '#96876c';
      for (let i = 0; i < 4; i++) ctx.fillRect(x - 28 + i * 15, y - 142, 10, 16);
      ctx.fillStyle = '#4e5e3a';
      ctx.beginPath();
      ctx.moveTo(x - 36, y - 126); ctx.lineTo(x, y - 162); ctx.lineTo(x + 36, y - 126);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(x, y - 108, 9, 0, Math.PI * 2); ctx.fill(); // the self-ringing bell
      ctx.fillStyle = '#3a3226';
      roundRect(ctx, x - 11, y - 44, 22, 44, 10); ctx.fill();
      ctx.fillStyle = 'rgba(90,140,80,0.75)';
      ctx.beginPath(); ctx.arc(x - 24, y - 60, 15, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'pier': {
      ctx.fillStyle = '#9a7648';
      ctx.fillRect(x - 70, y - 8, 140, 16);
      ctx.fillStyle = 'rgba(70,48,24,0.6)';
      for (let i = 0; i < 9; i++) ctx.fillRect(x - 66 + i * 16, y - 8, 3, 16);
      ctx.fillStyle = '#7a5a38';
      [-58, -18, 24, 60].forEach((dx) => ctx.fillRect(x + dx, y + 4, 8, 22));
      drawLantern(ctx, x + 62, y - 34, 1.2);
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 62, y - 8); ctx.lineTo(x + 62, y - 42); ctx.stroke();
      break;
    }
    case 'cliff': {
      ctx.fillStyle = '#d8d2c4';
      ctx.beginPath();
      ctx.moveTo(x - 70, y + 10); ctx.lineTo(x - 34, y - 92); ctx.lineTo(x + 6, y - 118);
      ctx.lineTo(x + 46, y - 70); ctx.lineTo(x + 70, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(140,150,160,0.5)';
      ctx.beginPath();
      ctx.moveTo(x + 6, y - 118); ctx.lineTo(x + 46, y - 70); ctx.lineTo(x + 70, y + 10); ctx.lineTo(x + 6, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 5; i++) {
        const gx = x - 50 + i * 26 + Math.sin(time * 1.4 + i * 2) * 8;
        const gy = y - 118 - (i % 3) * 16 + Math.cos(time * 1.8 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(gx - 9, gy); ctx.quadraticCurveTo(gx - 3, gy - 6, gx, gy);
        ctx.quadraticCurveTo(gx + 3, gy - 6, gx + 9, gy);
        ctx.stroke();
      }
      break;
    }
    case 'pans': {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#f2c8d4' : '#eeb4c6';
        ctx.fillRect(x - 84 + c * 44, y - 34 + r * 26, 40, 22);
        ctx.strokeStyle = 'rgba(180,140,120,0.8)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 84 + c * 44, y - 34 + r * 26, 40, 22);
      }
      break;
    }
    default:
      ctx.fillStyle = '#b8b0a0';
      ctx.beginPath(); ctx.arc(x, y - 20, 22, 0, Math.PI * 2); ctx.fill();
  }
  // Name plate when discovered / near.
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(lm.name).width + 16;
  ctx.fillStyle = 'rgba(20,26,20,0.55)';
  roundRect(ctx, x - w / 2, y + 12, w, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.fillText(lm.name, x, y + 26);
}

export function drawBeast(ctx, beast, x, y, time) {
  const def = beast.def;
  const s = def.id === 'gloom-knight' ? 1.5 : def.id === 'snow-wraith' ? 1.3 : 1;
  const bob = Math.sin(time * 7 + beast.phase) * 2;
  ctx.fillStyle = 'rgba(20,18,35,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Smoky body.
  ctx.fillStyle = def.color;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.ellipse(x, y - 18 * s + bob, 24 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + beast.facing * 20 * s, y - 28 * s + bob, 12 * s, 0, Math.PI * 2);
  ctx.fill();
  // Ears / horns.
  ctx.beginPath();
  ctx.moveTo(x + beast.facing * 14 * s, y - 38 * s + bob);
  ctx.lineTo(x + beast.facing * 18 * s, y - 52 * s + bob);
  ctx.lineTo(x + beast.facing * 24 * s, y - 38 * s + bob);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  // Legs.
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  const swing = Math.sin(time * 9 + beast.phase) * 7 * s;
  [[-14, swing], [12, -swing]].forEach(([dx, sw]) => {
    ctx.beginPath(); ctx.moveTo(x + dx * s, y - 8 * s); ctx.lineTo(x + dx * s + sw, y + 2); ctx.stroke();
  });
  // Glowing eyes.
  ctx.fillStyle = def.eye;
  ctx.shadowColor = def.eye;
  ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.arc(x + beast.facing * 24 * s, y - 30 * s + bob, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + beast.facing * 17 * s, y - 30 * s + bob, 2.2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // Fleeing from lamplight: show it.
  if (beast.fleeing) {
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    ctx.font = `700 ${15 * s}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 58 * s + bob);
  }
  // Health bar when hurt.
  if (beast.hp < beast.maxHp) {
    ctx.fillStyle = 'rgba(20,20,25,0.65)';
    roundRect(ctx, x - 24 * s, y - 62 * s, 48 * s, 7, 3.5); ctx.fill();
    ctx.fillStyle = '#ff5a6a';
    roundRect(ctx, x - 23 * s, y - 61 * s, 46 * s * Math.max(0, beast.hp / beast.maxHp), 5, 2.5); ctx.fill();
  }
}

export function drawCart(ctx, cart, x, y, time, occupied) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(cart.angle);
  ctx.fillStyle = 'rgba(30,35,25,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 12, 44, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Wheels.
  ctx.fillStyle = '#4a3826';
  [[-26, 14], [26, 14]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(dx, dy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9ab7a'; ctx.lineWidth = 3;
    const spin = occupied ? time * 6 : 0;
    for (let i = 0; i < 3; i++) {
      const a = spin + (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx + Math.cos(a) * 11, dy + Math.sin(a) * 11);
      ctx.stroke();
    }
  });
  // Hull.
  ctx.fillStyle = '#8a6a44';
  roundRect(ctx, -40, -16, 80, 30, 9); ctx.fill();
  ctx.fillStyle = cart.color;
  roundRect(ctx, -40, -16, 80, 11, 6); ctx.fill();
  // Mast and sail — the windcart's namesake.
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(2, -84); ctx.stroke();
  const billow = Math.sin(time * 2.2 + cart.tx) * 6;
  ctx.fillStyle = 'rgba(250,244,226,0.97)';
  ctx.beginPath();
  ctx.moveTo(4, -82);
  ctx.quadraticCurveTo(38 + billow, -58, 34, -20);
  ctx.lineTo(4, -20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = cart.color;
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✦', 17, -44);
  // Headlight lantern.
  drawLantern(ctx, 44, -12, 1.15);
  ctx.restore();
  if (!occupied) {
    ctx.font = '600 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,26,20,0.55)';
    roundRect(ctx, x - 42, y + 22, 84, 19, 9); ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.fillText('Windcart · E', x, y + 35);
  }
}

function drawCollectible(ctx, c, x, y, time) {
  const bob = Math.sin(time * 2.6 + c.phase) * 4;
  const color = kindColor[c.kind] ?? '#ffd76a';
  const grad = ctx.createRadialGradient(x, y - 14 + bob, 1, x, y - 14 + bob, 26);
  grad.addColorStop(0, color + 'cc');
  grad.addColorStop(1, color + '00');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y - 14 + bob, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.save();
  ctx.translate(x, y - 14 + bob);
  ctx.rotate(Math.sin(time * 1.8 + c.phase) * 0.25);
  if (c.kind === 'mote') {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? 4 : 10;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  } else if (c.kind === 'lore') {
    ctx.fillStyle = '#8a94a4';
    roundRect(ctx, -9, -16, 18, 26, 3); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-5, -9 + i * 7); ctx.lineTo(5, -9 + i * 7); ctx.stroke();
    }
  } else if (c.kind === 'herb' || c.kind === 'bloom') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 6, Math.sin(a) * 6, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill();
  } else if (c.kind === 'eel') {
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.quadraticCurveTo(-4, -8, 4, 2);
    ctx.quadraticCurveTo(9, 8, 13, -2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(8, 0); ctx.lineTo(0, 11); ctx.lineTo(-8, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(-2, -3, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- main view
export function drawWorld(ctx, game, w, h) {
  const { world, state, camera, time } = game;
  const camX = camera.x - w / 2, camY = camera.y - h / 2;
  const x0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const y0 = Math.max(0, Math.floor(camY / TILE) - 1);
  const x1 = Math.min(TX - 1, Math.ceil((camX + w) / TILE) + 1);
  const y1 = Math.min(TY - 1, Math.ceil((camY + h) / TILE) + 1);

  // Terrain.
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(world, tx, ty);
      const x = tx * TILE - camX, y = ty * TILE - camY;
      ctx.fillStyle = tileColor(world, tx, ty, t, time);
      ctx.fillRect(x - 0.5, y - 0.5, TILE + 1, TILE + 1);
      drawTileDetails(ctx, world, tx, ty, t, x, y, time);
    }
  }

  // Golden quest route (dotted, over terrain, under actors).
  if (game.route && game.route.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,200,70,0.9)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.setLineDash([1, 17]);
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath();
    game.route.forEach(([tx, ty], i) => {
      const x = (tx + 0.5) * TILE - camX, y = (ty + 0.5) * TILE - camY;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Collectibles.
  for (const c of world.collectibles) {
    if (c.taken) continue;
    const x = c.tx * TILE - camX, y = c.ty * TILE - camY;
    if (x < -60 || y < -60 || x > w + 60 || y > h + 60) continue;
    drawCollectible(ctx, c, x, y, time);
  }

  // Painter-sorted actors and structures.
  const drawables = [];
  for (const b of world.buildings) {
    const x = b.tx * TILE - camX, y = b.ty * TILE - camY;
    if (x > -200 && y > -220 && x < w + 60 && y < h + 60) {
      drawables.push({ y: y + b.h * TILE, fn: () => drawBuilding(ctx, b, x, y, 1 - daylight(state.time.hour)) });
    }
  }
  for (const tree of world.trees) {
    const x = tree.tx * TILE - camX, y = tree.ty * TILE - camY;
    if (x > -80 && y > -120 && x < w + 80 && y < h + 80) {
      drawables.push({ y, fn: () => drawTree(ctx, tree, x, y, time) });
    }
  }
  for (const s of world.shrines) {
    const x = s.tx * TILE - camX, y = s.ty * TILE - camY;
    if (x > -120 && y > -160 && x < w + 120 && y < h + 80) {
      drawables.push({ y, fn: () => drawShrine(ctx, x, y, state.litShrines.includes(s.id), time) });
    }
  }
  for (const lm of LANDMARKS) {
    const x = (lm.tx + 0.5) * TILE - camX, y = (lm.ty + 0.5) * TILE - camY;
    if (x > -260 && y > -380 && x < w + 260 && y < h + 120) {
      drawables.push({ y, fn: () => drawLandmark(ctx, lm, x, y, time, state.beaconLit) });
    }
  }
  for (const cart of game.carts) {
    const x = cart.x - camX, y = cart.y - camY;
    if (x > -140 && y > -180 && x < w + 140 && y < h + 100) {
      drawables.push({ y: y + 14, fn: () => drawCart(ctx, cart, x, y, time, state.player.inCart === cart.id) });
    }
  }
  for (const npc of game.npcs) {
    const x = npc.x - camX, y = npc.y - camY;
    if (x < -80 || y < -120 || x > w + 80 || y > h + 80) continue;
    const near = Math.hypot(npc.x - state.player.x, npc.y - state.player.y) < 340;
    drawables.push({
      y,
      fn: () => drawPerson(ctx, x, y, {
        color: npc.def.color, facing: npc.facing, walkPhase: npc.walkPhase,
        name: near ? npc.def.name : null, gathering: npc.gathering,
        hat: npc.def.role.includes('Warden') || npc.def.role.includes('Captain') ? '#4a4a5e' : null,
      }),
    });
    if (npc.hasQuest) {
      drawables.push({
        y: y + 1,
        fn: () => {
          ctx.fillStyle = '#ffd76a';
          ctx.font = '700 24px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', x, y - 76 + Math.sin(time * 3.4) * 3);
        },
      });
    }
  }
  for (const beast of game.beasts) {
    const x = beast.x - camX, y = beast.y - camY;
    if (x < -100 || y < -120 || x > w + 100 || y > h + 100) continue;
    drawables.push({ y, fn: () => drawBeast(ctx, beast, x, y, time) });
  }
  // The player (or player-in-cart).
  const px = state.player.x - camX, py = state.player.y - camY;
  if (!state.player.inCart) {
    drawables.push({
      y: py + 1,
      fn: () => drawPerson(ctx, px, py, {
        color: '#2e6a8a', scale: 1.12, facing: game.playerFacing,
        walkPhase: game.playerWalk, lantern: true, hat: '#c96f3a',
      }),
    });
  } else {
    drawables.push({
      y: py + 2,
      fn: () => drawPerson(ctx, px, py - 26, {
        color: '#2e6a8a', scale: 1.05, facing: game.playerFacing, lantern: true, hat: '#c96f3a',
      }),
    });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Particles (motes, hits, chimney smoke, fireflies).
  for (const p of game.particles) {
    const x = p.x - camX, y = p.y - camY;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating combat/quest text.
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 1.2));
    ctx.font = `700 ${f.size ?? 17}px Georgia, serif`;
    ctx.fillStyle = 'rgba(20,24,18,0.6)';
    ctx.fillText(f.text, f.x - camX + 1.5, f.y - camY + 1.5);
    ctx.fillStyle = f.color ?? '#fff6e0';
    ctx.fillText(f.text, f.x - camX, f.y - camY);
  }
  ctx.globalAlpha = 1;

  // Target marker.
  if (game.target) {
    const x = game.target.x - camX, y = game.target.y - camY;
    const bounce = Math.sin(time * 3.6) * 6;
    if (x > -60 && x < w + 60 && y > -80 && y < h + 60) {
      ctx.save();
      ctx.translate(x, y - 74 + bounce);
      ctx.fillStyle = '#ffd76a';
      ctx.shadowColor = '#ffaa2e';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, 20); ctx.lineTo(13, 0); ctx.lineTo(0, -20); ctx.lineTo(-13, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a4a10';
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      // Edge arrow toward an off-screen objective.
      const cx = w / 2, cy = h / 2;
      const a = Math.atan2(y - cy, x - cx);
      const ex = cx + Math.cos(a) * (Math.min(w, h) / 2 - 54);
      const ey = cy + Math.sin(a) * (Math.min(w, h) / 2 - 54);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,215,106,0.95)';
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(-10, -12); ctx.lineTo(-4, 0); ctx.lineTo(-10, 12);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.font = '600 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff6e0';
      const dist = Math.round(Math.hypot(game.target.x - state.player.x, game.target.y - state.player.y) / TILE);
      ctx.fillText(`${dist} paces`, ex, ey + 30);
    }
  }

  drawLighting(ctx, game, w, h, camX, camY);
  drawWeather(ctx, game, w, h);
}

// Night darkness with a warm lantern hole; dusk/dawn tint; shrine glows.
function drawLighting(ctx, game, w, h, camX, camY) {
  const { state, time } = game;
  const day = daylight(state.time.hour);
  const dark = 1 - day;
  if (dark <= 0.02 && state.time.weather !== 'storm') return;
  const px = state.player.x - camX, py = state.player.y - camY - 20;
  const radius = lanternRadius(state) * (1 + Math.sin(time * 5.2) * 0.025);
  const grad = ctx.createRadialGradient(px, py, radius * 0.25, px, py, Math.max(w, h) * 0.85);
  const alpha = 0.78 * dark + (state.time.weather === 'storm' ? 0.18 : 0);
  grad.addColorStop(0, 'rgba(16,20,48,0)');
  grad.addColorStop(Math.min(0.9, radius / (Math.max(w, h) * 0.85)), `rgba(16,20,48,${alpha * 0.45})`);
  grad.addColorStop(1, `rgba(10,14,40,${alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Warm lantern glow.
  const glow = ctx.createRadialGradient(px, py, 4, px, py, radius);
  glow.addColorStop(0, `rgba(255,205,110,${0.34 * dark + 0.1})`);
  glow.addColorStop(0.55, `rgba(255,175,80,${0.16 * dark + 0.04})`);
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI * 2); ctx.fill();
  // Lit shrines and the beacon shine through the dark.
  for (const s of game.world.shrines) {
    if (!state.litShrines.includes(s.id)) continue;
    const x = s.tx * TILE - camX, y = s.ty * TILE - camY - 30;
    if (x < -160 || y < -160 || x > w + 160 || y > h + 160) continue;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 130);
    g.addColorStop(0, `rgba(255,205,110,${0.4 * dark})`);
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 130, 0, Math.PI * 2); ctx.fill();
  }
  if (state.beaconLit) {
    const bx = 96.5 * TILE - camX, by = 10.5 * TILE - camY - 215;
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, 420);
    g.addColorStop(0, `rgba(255,220,140,${0.5 * dark + 0.15})`);
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by, 420, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // Stars.
  if (dark > 0.55) {
    ctx.fillStyle = `rgba(255,250,230,${(dark - 0.55) * 1.6})`;
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 137.5 + Math.floor(camX / 8)) % w + w) % w;
      const sy = ((i * 89.3) % (h * 0.5));
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
}

function drawWeather(ctx, game, w, h) {
  const { state, time } = game;
  const weather = state.time.weather;
  if (weather === 'rain' || weather === 'storm') {
    ctx.strokeStyle = 'rgba(190,215,245,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const count = weather === 'storm' ? 150 : 90;
    for (let i = 0; i < count; i++) {
      const x = ((i * 173 + time * 620) % (w + 80)) - 40;
      const y = ((i * 257 + time * 980) % (h + 60)) - 30;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 19);
    }
    ctx.stroke();
    if (weather === 'storm' && Math.sin(time * 0.9) > 0.997) {
      ctx.fillStyle = 'rgba(230,235,255,0.35)';
      ctx.fillRect(0, 0, w, h);
    }
  } else if (weather === 'snowfall') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 110; i++) {
      const x = ((i * 149 + Math.sin(time + i) * 22 + time * 26) % w + w) % w;
      const y = ((i * 211 + time * 74) % h + h) % h;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  } else if (weather === 'mist') {
    for (let i = 0; i < 7; i++) {
      const y = ((i * 131 + time * 13) % (h + 160)) - 80;
      const grad = ctx.createLinearGradient(0, y - 44, 0, y + 44);
      grad.addColorStop(0, 'rgba(235,242,245,0)');
      grad.addColorStop(0.5, 'rgba(235,242,245,0.26)');
      grad.addColorStop(1, 'rgba(235,242,245,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 44, w, 88);
    }
  } else if (weather === 'breeze') {
    ctx.fillStyle = 'rgba(255,240,190,0.75)';
    for (let i = 0; i < 26; i++) {
      const x = ((i * 197 + time * 190) % (w + 60)) - 30;
      const y = ((i * 167 + Math.sin(time * 2 + i) * 30) % h + h) % h;
      ctx.beginPath(); ctx.ellipse(x, y, 5, 2.4, 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ------------------------------------------------------------------- minimap
let minimapBase = null;
function buildMinimapBase(world) {
  const c = document.createElement('canvas');
  c.width = TX; c.height = TY;
  const g = c.getContext('2d');
  for (let ty = 0; ty < TY; ty++) {
    for (let tx = 0; tx < TX; tx++) {
      g.fillStyle = tileColor(world, tx, ty, tileAt(world, tx, ty), 0);
      g.fillRect(tx, ty, 1, 1);
    }
  }
  return c;
}

export function drawMinimap(ctx, game, x, y, size) {
  const { world, state } = game;
  if (!minimapBase) minimapBase = buildMinimapBase(world);
  const mh = size * TY / TX;
  ctx.save();
  ctx.fillStyle = 'rgba(18,24,20,0.82)';
  roundRect(ctx, x - 5, y - 5, size + 10, mh + 10, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.65)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x - 5, y - 5, size + 10, mh + 10, 12); ctx.stroke();
  ctx.beginPath();
  roundRect(ctx, x, y, size, mh, 8);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(minimapBase, x, y, size, mh);
  const sx = (tx) => x + (tx / TX) * size;
  const sy = (ty) => y + (ty / TY) * mh;
  // Route.
  if (game.route && game.route.length > 1) {
    ctx.strokeStyle = 'rgba(255,200,70,0.95)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    game.route.forEach(([tx, ty], i) => {
      if (i === 0) ctx.moveTo(sx(tx), sy(ty)); else ctx.lineTo(sx(tx), sy(ty));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const s of SETTLEMENTS) {
    ctx.fillStyle = state.litShrines.includes(s.id) ? '#ffd76a' : '#e8e2d2';
    ctx.beginPath(); ctx.arc(sx(s.tx), sy(s.ty), 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,34,20,0.8)'; ctx.lineWidth = 1; ctx.stroke();
  }
  if (game.target) {
    ctx.fillStyle = '#ffdf6a';
    ctx.save();
    ctx.translate(sx(game.target.x / TILE), sy(game.target.y / TILE));
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4.4, -4.4, 8.8, 8.8);
    ctx.restore();
  }
  // Player arrow.
  const px = sx(state.player.x / TILE), py = sy(state.player.y / TILE);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(game.playerAngle ?? -Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2e6a8a'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, 0); ctx.lineTo(-5, -5); ctx.lineTo(-2.4, 0); ctx.lineTo(-5, 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ full map
export function mapTransform(w, h) {
  const scale = Math.min((w - 260) / TX, (h - 150) / TY);
  return { ox: (w - TX * scale) / 2, oy: 84, scale };
}

export function drawFullMap(ctx, game, w, h) {
  const { world, state, time } = game;
  if (!minimapBase) minimapBase = buildMinimapBase(world);
  ctx.fillStyle = 'rgba(14,18,24,0.94)';
  ctx.fillRect(0, 0, w, h);
  // Parchment frame.
  const { ox, oy, scale } = mapTransform(w, h);
  const mw = TX * scale, mh = TY * scale;
  ctx.fillStyle = '#e9dcbc';
  roundRect(ctx, ox - 16, oy - 16, mw + 32, mh + 32, 14); ctx.fill();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3;
  roundRect(ctx, ox - 16, oy - 16, mw + 32, mh + 32, 14); ctx.stroke();
  ctx.save();
  ctx.beginPath(); roundRect(ctx, ox, oy, mw, mh, 8); ctx.clip();
  ctx.drawImage(minimapBase, ox, oy, mw, mh);
  const sx = (tx) => ox + tx * scale;
  const sy = (ty) => oy + ty * scale;
  // Region tints and names.
  ctx.textAlign = 'center';
  for (const r of REGIONS) {
    ctx.fillStyle = 'rgba(255,252,240,0.10)';
    ctx.fillRect(sx(r.x), sy(r.y), r.w * scale, r.h * scale);
    ctx.strokeStyle = 'rgba(90,70,44,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx(r.x), sy(r.y), r.w * scale, r.h * scale);
    ctx.font = '700 15px Georgia, serif';
    ctx.fillStyle = 'rgba(52,42,26,0.88)';
    ctx.fillText(r.name.toUpperCase(), sx(r.x + r.w / 2), sy(r.y + 5));
  }
  // Golden route.
  if (game.route && game.route.length > 1) {
    ctx.strokeStyle = 'rgba(214,144,20,0.95)';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.lineDashOffset = -time * 30;
    ctx.beginPath();
    game.route.forEach(([tx, ty], i) => {
      if (i === 0) ctx.moveTo(sx(tx + 0.5), sy(ty + 0.5)); else ctx.lineTo(sx(tx + 0.5), sy(ty + 0.5));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Landmarks.
  ctx.font = '12px Georgia, serif';
  for (const lm of LANDMARKS) {
    const discovered = state.discoveredLandmarks.includes(lm.id);
    const x = sx(lm.tx + 0.5), y = sy(lm.ty + 0.5);
    ctx.fillStyle = discovered ? '#7a4a8a' : 'rgba(90,80,64,0.75)';
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    if (discovered) {
      ctx.fillStyle = 'rgba(52,42,26,0.92)';
      ctx.fillText(lm.name, x, y - 10);
    }
  }
  // Settlements and shrines (click lit ones to fast-travel).
  for (const s of SETTLEMENTS) {
    const x = sx(s.tx), y = sy(s.ty);
    const lit = state.litShrines.includes(s.id);
    if (lit) {
      const g = ctx.createRadialGradient(x, y, 2, x, y, 30);
      g.addColorStop(0, 'rgba(255,200,80,0.75)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffb84a' : '#f4ecd8';
    ctx.strokeStyle = '#6a4a26'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a4a10';
    ctx.font = '12px Georgia, serif';
    ctx.fillText('✦', x, y + 4);
    ctx.font = '700 14px Georgia, serif';
    ctx.fillStyle = '#3a2e1c';
    ctx.fillText(s.name, x, y - 15);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = lit ? '#9a6a10' : 'rgba(90,80,64,0.9)';
    ctx.fillText(lit ? 'shrine lit · click to travel' : 'shrine sleeping', x, y + 24);
  }
  // Target and player.
  if (game.target) {
    const x = sx(game.target.x / TILE), y = sy(game.target.y / TILE);
    ctx.fillStyle = '#e08a10';
    ctx.save();
    ctx.translate(x, y - 14 + Math.sin(time * 3.6) * 3);
    ctx.beginPath();
    ctx.moveTo(0, 12); ctx.lineTo(8, 0); ctx.lineTo(0, -12); ctx.lineTo(-8, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const px = sx(state.player.x / TILE), py = sy(state.player.y / TILE);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2e6a8a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2e6a8a';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('YOU', px, py - 13);
  ctx.restore();

  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Lanternfall Vale', w / 2, 48);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,224,0.85)';
  ctx.fillText('9 regions · 8 shrines · 14 landmarks — click a lit shrine to travel the shrine-road · M / Esc to close', w / 2, h - 26);
  // Compass.
  ctx.save();
  ctx.translate(ox + mw + 44, oy + 30);
  ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(6, 4); ctx.lineTo(0, 0); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('N', 0, -30);
  ctx.restore();
}

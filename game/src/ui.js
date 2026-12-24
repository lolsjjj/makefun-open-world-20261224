// Author: lolsjjj
// Lanternfall Vale — HUD and panels: health/XP/clock, quest tracker, toasts,
// dialogue, inventory & gear, skill trees, journal (quests, factions,
// achievements), crafting, shops, help, title and ending screens.
// Each panel returns clickable hit-regions for main.js to dispatch.

import {
  ITEMS, RECIPES, SKILLS, ACHIEVEMENTS, FACTIONS, QUESTS, SETTLEMENTS,
  itemById, npcById, questById, TAGLINE,
} from './data.js';
import {
  itemCount, canCraft, buyPrice, sellPrice, skillRank, xpForLevel,
  clockLabel, questState, lanternRadius, meleeDamage,
} from './state.js';
import { roundRect, drawPerson, drawLantern } from './render.js';
import { regionAt } from './world.js';

const INK = '#fff6e0';
const DIM = 'rgba(255,246,224,0.72)';
const GOLD = '#ffd76a';
const PANEL = 'rgba(22,28,26,0.94)';

export function panel(ctx, x, y, w, h, title, subtitle) {
  ctx.fillStyle = 'rgba(10,14,16,0.55)';
  ctx.fillRect(0, 0, ctx.canvas.width / (window.devicePixelRatio || 1), ctx.canvas.height / (window.devicePixelRatio || 1));
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '700 27px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 28, y + 44);
  if (subtitle) {
    ctx.fillStyle = DIM;
    ctx.font = '15px Georgia, serif';
    ctx.fillText(subtitle, x + 28, y + 68);
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(10,14,16,0.72)';
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,224,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = color;
  const fw = Math.max(h, w * Math.max(0, Math.min(1, frac)));
  roundRect(ctx, x + 1.5, y + 1.5, fw - 3, h - 3, (h - 3) / 2); ctx.fill();
  if (label) {
    ctx.fillStyle = INK;
    ctx.font = '700 12.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h - 4.5);
  }
}

export function drawHUD(ctx, game, w, h) {
  const { state } = game;
  const p = state.player;
  // Top-left vitals.
  ctx.fillStyle = 'rgba(16,22,20,0.78)';
  roundRect(ctx, 16, 14, 308, 104, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.45)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, 16, 14, 308, 104, 14); ctx.stroke();
  drawLantern(ctx, 44, 48, 1.5);
  ctx.fillStyle = INK;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Lantern-bearer · Lv ${p.level}`, 66, 42);
  ctx.fillStyle = GOLD;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`${p.gold} gold`, 66, 64);
  if (p.skillPoints > 0) {
    ctx.fillStyle = '#7fe0a8';
    ctx.fillText(`· ${p.skillPoints} skill point${p.skillPoints > 1 ? 's' : ''} (K)`, 138, 64);
  }
  bar(ctx, 30, 74, 280, 17, p.hp / p.maxHp, '#e05a5a', `${Math.ceil(p.hp)} / ${p.maxHp} health`);
  bar(ctx, 30, 96, 280, 12, p.xp / xpForLevel(p.level), '#7a6ad4', null);

  // Clock, weather, region (top-right, above minimap drawn by main).
  const region = regionAt(Math.floor(p.x / 40), Math.floor(p.y / 40));
  ctx.fillStyle = 'rgba(16,22,20,0.78)';
  roundRect(ctx, w - 252, 14, 236, 76, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.45)';
  roundRect(ctx, w - 252, 14, 236, 76, 14); ctx.stroke();
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = '700 19px Georgia, serif';
  const weatherName = { clear: 'Clear', breeze: 'Vale Breeze', rain: 'Soft Rain', mist: 'Lake Mist', storm: 'Gloom Storm', snowfall: 'Snowfall' }[state.time.weather];
  ctx.fillText(`Day ${state.time.day} · ${clockLabel(state.time.hour)}`, w - 32, 42);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`${weatherName} · ${region.name}`, w - 32, 66);
  // Sun/moon arc.
  const t = (state.time.hour % 24) / 24;
  const ax = w - 226 + t * 180, ay = 82 - Math.sin(t * Math.PI) * 0; // baseline
  ctx.strokeStyle = 'rgba(255,246,224,0.3)';
  ctx.beginPath(); ctx.moveTo(w - 226, 82); ctx.lineTo(w - 46, 82); ctx.stroke();
  ctx.fillStyle = state.time.hour > 6 && state.time.hour < 19 ? '#ffd76a' : '#dfe8ff';
  ctx.beginPath(); ctx.arc(ax, ay - 3, 5, 0, Math.PI * 2); ctx.fill();

  // Quest tracker (top-centre).
  const tracked = state.trackedQuest ? questById(state.trackedQuest) : null;
  if (tracked && questState(state, tracked.id) === 'active' && game.targetInfo) {
    const obj = game.targetInfo.objective;
    const label = obj.count > 1 ? `${obj.label}  ${game.targetInfo.progress}/${obj.count}` : obj.label;
    ctx.font = '700 16px Georgia, serif';
    const tw = Math.max(ctx.measureText(tracked.title).width, ctx.measureText(label).width) + 64;
    const tx = w / 2 - tw / 2;
    ctx.fillStyle = 'rgba(16,22,20,0.82)';
    roundRect(ctx, tx, 14, tw, 62, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.6)';
    roundRect(ctx, tx, 14, tw, 62, 14); ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'center';
    ctx.fillText(`✦ ${tracked.title}`, w / 2, 40);
    ctx.fillStyle = INK;
    ctx.font = '15.5px Georgia, serif';
    ctx.fillText(label, w / 2, 63);
  }

  // Interact prompt (bottom-centre).
  if (game.prompt) {
    ctx.font = '600 17px Georgia, serif';
    const tw = ctx.measureText(game.prompt).width + 44;
    ctx.fillStyle = 'rgba(16,22,20,0.88)';
    roundRect(ctx, w / 2 - tw / 2, h - 96, tw, 38, 19); ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.6;
    roundRect(ctx, w / 2 - tw / 2, h - 96, tw, 38, 19); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(game.prompt, w / 2, h - 71);
  }

  // Controls strip.
  ctx.fillStyle = 'rgba(16,22,20,0.66)';
  roundRect(ctx, 16, h - 44, 760, 30, 15); ctx.fill();
  ctx.fillStyle = DIM;
  ctx.font = '13.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Shift run · E talk / shrine / cart · Space or click: swing · M map · I bag · K skills · J journal · C craft · H help', 32, h - 24);

  // Toasts (right side, under minimap).
  let ty = 294;
  ctx.textAlign = 'right';
  for (const toast of game.toasts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, toast.life / 0.8));
    ctx.font = '600 15px Georgia, serif';
    const tw = Math.min(470, ctx.measureText(toast.text).width + 30);
    ctx.fillStyle = 'rgba(16,22,20,0.86)';
    roundRect(ctx, w - 16 - tw, ty, tw, 34, 10); ctx.fill();
    ctx.strokeStyle = toast.color ?? 'rgba(255,215,106,0.5)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, w - 16 - tw, ty, tw, 34, 10); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(toast.text, w - 31, ty + 22);
    ty += 42;
  }
  ctx.globalAlpha = 1;
}

export function drawDialogue(ctx, game, w, h) {
  const { state, dialogue } = game;
  const npc = npcById(dialogue.npcId);
  const pw = Math.min(880, w - 120), ph = 300;
  const x = (w - pw) / 2, y = h - ph - 58;
  const hits = [];
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, pw, ph, 18); ctx.stroke();
  // Portrait.
  ctx.fillStyle = 'rgba(255,215,106,0.14)';
  ctx.beginPath(); ctx.arc(x + 86, y + 108, 62, 0, Math.PI * 2); ctx.fill();
  drawPerson(ctx, x + 86, y + 168, { color: npc.color, scale: 1.9, facing: 1 });
  ctx.fillStyle = GOLD;
  ctx.font = '700 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(npc.name, x + 172, y + 52);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(`${npc.role} · ${SETTLEMENTS.find((s) => s.id === npc.home).name}`, x + 172, y + 76);
  // Lines.
  ctx.fillStyle = INK;
  ctx.font = '18.5px Georgia, serif';
  wrapText(ctx, dialogue.text, x + 172, y + 116, pw - 210, 27, 4);
  if (dialogue.lanternMoment) {
    ctx.fillStyle = GOLD;
    ctx.font = 'italic 15.5px Georgia, serif';
    ctx.fillText('✦ They step into your lantern-light, and stay a while.', x + 172, y + 196);
  }
  // Options.
  const options = [];
  if (dialogue.questOffer) options.push({ label: `Accept: ${dialogue.questOffer.title}`, action: 'accept-quest', data: dialogue.questOffer.id });
  if (dialogue.questTurnIn) options.push({ label: `Complete: ${dialogue.questTurnIn.title}`, action: 'turn-in', data: dialogue.questTurnIn.id });
  if (npc.shop) options.push({ label: 'Trade', action: 'open-shop', data: npc.shop });
  options.push({ label: 'More talk', action: 'more-talk' });
  options.push({ label: 'Farewell (Esc)', action: 'close-dialogue' });
  let ox = x + 172;
  ctx.font = '600 15.5px Georgia, serif';
  for (const opt of options) {
    const ow = ctx.measureText(opt.label).width + 34;
    if (ox + ow > x + pw - 20) break;
    ctx.fillStyle = 'rgba(255,215,106,0.16)';
    roundRect(ctx, ox, y + ph - 58, ow, 38, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.7)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, ox, y + ph - 58, ow, 38, 19); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(opt.label, ox + ow / 2, y + ph - 33);
    hits.push({ x: ox, y: y + ph - 58, w: ow, h: 38, action: opt.action, data: opt.data });
    ox += ow + 12;
  }
  return hits;
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
  const words = String(text).split(/\s+/);
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
  return lines + 1;
}

export function drawInventory(ctx, game, w, h) {
  const { state } = game;
  const pw = Math.min(980, w - 80), ph = Math.min(640, h - 70);
  const x = (w - pw) / 2, y = (h - ph) / 2;
  panel(ctx, x, y, pw, ph, 'Lantern-bearer’s Bag',
    `${state.player.gold} gold · click food/tonics to use, gear to equip · I / Esc to close`);
  const hits = [];
  const owned = ITEMS.filter((i) => itemCount(state, i.id) > 0);
  const cols = 4, cellW = (pw - 360) / cols, cellH = 104;
  owned.slice(0, 16).forEach((item, i) => {
    const cx = x + 28 + (i % cols) * cellW;
    const cy = y + 96 + Math.floor(i / cols) * cellH;
    const equipped = Object.values(state.gear).includes(item.id);
    ctx.fillStyle = equipped ? 'rgba(255,215,106,0.2)' : 'rgba(255,246,224,0.07)';
    roundRect(ctx, cx, cy, cellW - 12, cellH - 12, 12); ctx.fill();
    ctx.strokeStyle = equipped ? GOLD : 'rgba(255,246,224,0.22)';
    ctx.lineWidth = 1.3;
    roundRect(ctx, cx, cy, cellW - 12, cellH - 12, 12); ctx.stroke();
    ctx.fillStyle = item.color;
    ctx.font = '30px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(item.glyph, cx + 14, cy + 40);
    ctx.fillStyle = INK;
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText(item.name.length > 15 ? item.name.slice(0, 14) + '…' : item.name, cx + 50, cy + 30);
    ctx.fillStyle = GOLD;
    ctx.font = '600 14px Georgia, serif';
    ctx.fillText(`× ${itemCount(state, item.id)}${equipped ? ' · equipped' : ''}`, cx + 50, cy + 50);
    ctx.fillStyle = DIM;
    ctx.font = '12.5px Georgia, serif';
    wrapText(ctx, item.desc, cx + 14, cy + 72, cellW - 40, 16, 1);
    hits.push({ x: cx, y: cy, w: cellW - 12, h: cellH - 12, action: 'use-item', data: item.id });
  });
  if (!owned.length) {
    ctx.fillStyle = DIM;
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Your bag is empty. The vale is full of things — go and gather.', x + 28, y + 140);
  }
  // Character sheet.
  const sx = x + pw - 318;
  ctx.fillStyle = 'rgba(255,215,106,0.1)';
  roundRect(ctx, sx, y + 96, 290, ph - 128, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.4)';
  roundRect(ctx, sx, y + 96, 290, ph - 128, 14); ctx.stroke();
  drawPerson(ctx, sx + 145, y + 238, { color: '#2e6a8a', scale: 2.1, lantern: true, hat: '#c96f3a' });
  const p = state.player;
  const lines = [
    `Level ${p.level} · ${p.xp}/${xpForLevel(p.level)} XP`,
    `Health ${Math.ceil(p.hp)}/${p.maxHp}`,
    `Melee damage ${meleeDamage(state)}`,
    `Lantern radius ${Math.round(lanternRadius(state) / 40 * 10) / 10} paces`,
    `Shrines lit ${state.litShrines.length}/8`,
    `Quests done ${state.stats.questsDone}/18`,
    `Beasts defeated ${state.stats.kills}`,
    `Motes ${state.stats.motes}/24 · Relics ${state.stats.relics}/12`,
    `Lore ${state.stats.lore}/12 · Moonmint ${state.stats.herbs}/12`,
  ];
  ctx.textAlign = 'left';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? GOLD : INK;
    ctx.font = `${i === 0 ? '700 ' : ''}15.5px Georgia, serif`;
    ctx.fillText(line, sx + 24, y + 282 + i * 27);
  });
  return hits;
}

export function drawSkills(ctx, game, w, h) {
  const { state } = game;
  const pw = Math.min(1020, w - 80), ph = Math.min(600, h - 70);
  const x = (w - pw) / 2, y = (h - ph) / 2;
  panel(ctx, x, y, pw, ph, 'Skills',
    `${state.player.skillPoints} skill point${state.player.skillPoints === 1 ? '' : 's'} to spend · click to learn · K / Esc to close`);
  const hits = [];
  const trees = ['Lantern', 'Blade', 'Road'];
  trees.forEach((tree, ti) => {
    const tx = x + 28 + ti * ((pw - 56) / 3);
    const tw = (pw - 56) / 3 - 16;
    ctx.fillStyle = ['#ffd76a', '#ff9a8a', '#7fe0c8'][ti];
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${['✦', '†', '♞'][ti]} ${tree}`, tx, y + 112);
    SKILLS.filter((s) => s.tree === tree).forEach((skill, si) => {
      const cy = y + 132 + si * 132;
      const rank = skillRank(state, skill.id);
      ctx.fillStyle = rank >= skill.max ? 'rgba(255,215,106,0.18)' : 'rgba(255,246,224,0.07)';
      roundRect(ctx, tx, cy, tw, 118, 12); ctx.fill();
      ctx.strokeStyle = rank > 0 ? 'rgba(255,215,106,0.65)' : 'rgba(255,246,224,0.22)';
      ctx.lineWidth = 1.3;
      roundRect(ctx, tx, cy, tw, 118, 12); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '700 17px Georgia, serif';
      ctx.fillText(skill.name, tx + 16, cy + 30);
      // Rank pips.
      for (let r = 0; r < skill.max; r++) {
        ctx.fillStyle = r < rank ? GOLD : 'rgba(255,246,224,0.25)';
        ctx.beginPath(); ctx.arc(tx + 22 + r * 22, cy + 52, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = DIM;
      ctx.font = '14px Georgia, serif';
      wrapText(ctx, skill.desc, tx + 16, cy + 80, tw - 32, 19, 2);
      hits.push({ x: tx, y: cy, w: tw, h: 118, action: 'learn-skill', data: skill.id });
    });
  });
  return hits;
}

export function drawJournal(ctx, game, w, h) {
  const { state } = game;
  const pw = Math.min(1080, w - 60), ph = Math.min(660, h - 60);
  const x = (w - pw) / 2, y = (h - ph) / 2;
  panel(ctx, x, y, pw, ph, 'Vale Journal',
    'Click a quest to track it (the golden route follows) · J / Esc to close');
  const hits = [];
  // Quests column.
  ctx.fillStyle = GOLD;
  ctx.font = '700 18px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Quests', x + 28, y + 108);
  const questRows = QUESTS.filter((q) => questState(state, q.id) !== 'available' || q.main);
  questRows.slice(0, 12).forEach((quest, i) => {
    const cy = y + 124 + i * 41;
    const st = questState(state, quest.id);
    const tracked = state.trackedQuest === quest.id;
    ctx.fillStyle = tracked ? 'rgba(255,215,106,0.18)' : 'rgba(255,246,224,0.05)';
    roundRect(ctx, x + 28, cy, 560, 36, 9); ctx.fill();
    ctx.fillStyle = st === 'done' ? '#7fe0a8' : st === 'active' ? GOLD : DIM;
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(st === 'done' ? '✓' : st === 'active' ? '✦' : '·', x + 42, cy + 23);
    ctx.fillStyle = st === 'done' ? DIM : INK;
    ctx.font = `${quest.main ? '700 ' : ''}15.5px Georgia, serif`;
    ctx.fillText(`${quest.main ? `Ch.${quest.chapter} ` : ''}${quest.title}`, x + 66, cy + 23);
    ctx.fillStyle = DIM;
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(st === 'done' ? 'complete' : st === 'active' ? (tracked ? 'tracking' : 'click to track') : 'locked', x + 572, cy + 23);
    ctx.textAlign = 'left';
    if (st === 'active') hits.push({ x: x + 28, y: cy, w: 560, h: 36, action: 'track-quest', data: quest.id });
  });
  // Right column: factions, collections, achievements.
  const rx = x + 624;
  ctx.fillStyle = GOLD;
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('Factions', rx, y + 108);
  FACTIONS.forEach((faction, i) => {
    const cy = y + 124 + i * 44;
    ctx.fillStyle = faction.color;
    ctx.beginPath(); ctx.arc(rx + 10, cy + 12, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '600 15.5px Georgia, serif';
    ctx.fillText(faction.name, rx + 28, cy + 17);
    ctx.fillStyle = DIM;
    ctx.font = '13.5px Georgia, serif';
    ctx.fillText(`standing ${state.factionRep[faction.id]}`, rx + 28, cy + 36);
  });
  ctx.fillStyle = GOLD;
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(`Achievements ${state.achievements.length}/${ACHIEVEMENTS.length}`, rx, y + 292);
  ACHIEVEMENTS.slice(0, 8).forEach((ach, i) => {
    const cy = y + 308 + i * 30;
    const got = state.achievements.includes(ach.id);
    ctx.fillStyle = got ? GOLD : 'rgba(255,246,224,0.35)';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(got ? '★' : '☆', rx, cy + 15);
    ctx.fillStyle = got ? INK : DIM;
    ctx.font = '14.5px Georgia, serif';
    ctx.fillText(ach.name, rx + 26, cy + 15);
  });
  ctx.fillStyle = DIM;
  ctx.font = '13.5px Georgia, serif';
  wrapText(ctx, `Landmarks ${state.discoveredLandmarks.length}/14 · Regions ${state.visitedRegions.length}/9 · Shrines ${state.litShrines.length}/8 · Crafted ${state.stats.crafted} · Cart paces ${Math.floor(state.stats.cartPaces)}`,
    rx, y + ph - 44, pw - 652, 19, 2);
  return hits;
}

export function drawCraft(ctx, game, w, h) {
  const { state } = game;
  const pw = Math.min(980, w - 80), ph = Math.min(640, h - 70);
  const x = (w - pw) / 2, y = (h - ph) / 2;
  panel(ctx, x, y, pw, ph, 'Crafting',
    'Ten recipes: tonics, gear and lantern-work · click to craft · C / Esc to close');
  const hits = [];
  RECIPES.forEach((recipe, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cx = x + 28 + col * ((pw - 56) / 2);
    const cy = y + 96 + row * 102;
    const cw = (pw - 56) / 2 - 14;
    const ok = canCraft(state, recipe);
    const out = itemById(recipe.out);
    ctx.fillStyle = ok ? 'rgba(255,215,106,0.14)' : 'rgba(255,246,224,0.05)';
    roundRect(ctx, cx, cy, cw, 90, 12); ctx.fill();
    ctx.strokeStyle = ok ? 'rgba(255,215,106,0.7)' : 'rgba(255,246,224,0.2)';
    ctx.lineWidth = 1.3;
    roundRect(ctx, cx, cy, cw, 90, 12); ctx.stroke();
    ctx.fillStyle = out.color;
    ctx.font = '28px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(out.glyph, cx + 16, cy + 40);
    ctx.fillStyle = INK;
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(recipe.name, cx + 56, cy + 30);
    ctx.fillStyle = DIM;
    ctx.font = '13.5px Georgia, serif';
    ctx.fillText(recipe.desc, cx + 56, cy + 51);
    const needs = Object.entries(recipe.needs)
      .map(([id, n]) => `${itemById(id).name} ${itemCount(state, id)}/${n}`).join(' · ');
    ctx.fillStyle = ok ? '#7fe0a8' : '#e0a08a';
    ctx.font = '600 13.5px Georgia, serif';
    ctx.fillText(needs, cx + 16, cy + 76);
    hits.push({ x: cx, y: cy, w: cw, h: 90, action: 'craft', data: recipe.id });
  });
  return hits;
}

export function drawShop(ctx, game, w, h) {
  const { state, shop } = game;
  const pw = Math.min(880, w - 100), ph = Math.min(560, h - 90);
  const x = (w - pw) / 2, y = (h - ph) / 2;
  panel(ctx, x, y, pw, ph, `${shop.npcName} — Trade`,
    `Your gold: ${state.player.gold} · click to buy (left) or sell (right) · Esc to close`);
  const hits = [];
  ctx.fillStyle = GOLD;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('For sale', x + 28, y + 112);
  ctx.fillText('Your bag (sell)', x + pw / 2 + 14, y + 112);
  shop.stock.forEach((itemId, i) => {
    const item = itemById(itemId);
    const cy = y + 128 + i * 92;
    ctx.fillStyle = 'rgba(255,246,224,0.07)';
    roundRect(ctx, x + 28, cy, pw / 2 - 48, 80, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,224,0.22)';
    roundRect(ctx, x + 28, cy, pw / 2 - 48, 80, 12); ctx.stroke();
    ctx.fillStyle = item.color;
    ctx.font = '27px Georgia, serif';
    ctx.fillText(item.glyph, x + 44, cy + 38);
    ctx.fillStyle = INK;
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(item.name, x + 84, cy + 30);
    ctx.fillStyle = GOLD;
    ctx.font = '600 14.5px Georgia, serif';
    ctx.fillText(`${buyPrice(state, itemId)} gold · you own ${itemCount(state, itemId)}`, x + 84, cy + 53);
    hits.push({ x: x + 28, y: cy, w: pw / 2 - 48, h: 80, action: 'buy', data: itemId });
  });
  const sellable = ITEMS.filter((i) => itemCount(state, i.id) > 0).slice(0, 5);
  sellable.forEach((item, i) => {
    const cy = y + 128 + i * 72;
    const cx = x + pw / 2 + 14;
    ctx.fillStyle = 'rgba(255,246,224,0.05)';
    roundRect(ctx, cx, cy, pw / 2 - 42, 62, 11); ctx.fill();
    ctx.fillStyle = item.color;
    ctx.font = '22px Georgia, serif';
    ctx.fillText(item.glyph, cx + 14, cy + 34);
    ctx.fillStyle = INK;
    ctx.font = '600 15px Georgia, serif';
    ctx.fillText(`${item.name} × ${itemCount(state, item.id)}`, cx + 48, cy + 27);
    ctx.fillStyle = GOLD;
    ctx.font = '14px Georgia, serif';
    ctx.fillText(`sell for ${sellPrice(state, item.id)} gold`, cx + 48, cy + 48);
    hits.push({ x: cx, y: cy, w: pw / 2 - 42, h: 62, action: 'sell', data: item.id });
  });
  return hits;
}

export function drawHelp(ctx, w, h) {
  const pw = Math.min(860, w - 100), ph = Math.min(620, h - 70);
  const x = (w - pw) / 2, y = (h - ph) / 2;
  panel(ctx, x, y, pw, ph, 'How to play', 'Lanternfall Vale — a living light in a darkening vale · H / Esc to close');
  const rows = [
    ['Move', 'WASD / arrows · Shift to run. Roads are faster; marsh is slow.'],
    ['Your lantern', 'Villagers gather to its light after dark and share more. Gloom-beasts flee it — the brighter, the further.'],
    ['Talk / use', 'E near villagers, shrines, the beacon, and windcarts.'],
    ['Fight', 'Space or mouse click to swing. Beasts hunt at night; keep them in your light.'],
    ['Windcarts', 'E to drive: fast, with a headlight that scares beasts twice as far. E again to step down.'],
    ['Map & travel', 'M opens the vale map. Light a settlement’s shrine to unlock fast travel there.'],
    ['Bag / skills', 'I bag & gear · K skills (level up for points) · C crafting · J journal.'],
    ['Quests', 'Follow the golden dotted route. 6 main chapters, 12 side errands, 24 villagers.'],
    ['Gather', '110 collectibles: motes, relics, moonmint, lore-stones and more, across 9 regions.'],
    ['Save', 'Autosaves as you play. Rest at a lit shrine to mend.'],
  ];
  ctx.textAlign = 'left';
  rows.forEach(([key, text], i) => {
    const cy = y + 112 + i * 48;
    ctx.fillStyle = GOLD;
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(key, x + 32, cy);
    ctx.fillStyle = INK;
    ctx.font = '15.5px Georgia, serif';
    wrapText(ctx, text, x + 190, cy, pw - 226, 21, 2);
  });
  return [];
}

export function drawTitle(ctx, game, w, h) {
  const { time } = game;
  // Dusk gradient sky over a silhouette vale.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1c2447');
  sky.addColorStop(0.45, '#4a3a63');
  sky.addColorStop(0.72, '#c96f4a');
  sky.addColorStop(1, '#2e4a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,250,230,0.9)';
  for (let i = 0; i < 120; i++) {
    const sx = (i * 173.3) % w, sy = (i * 97.7) % (h * 0.42);
    ctx.globalAlpha = 0.35 + ((i * 37) % 10) / 16;
    ctx.fillRect(sx, sy, i % 6 === 0 ? 2.6 : 1.5, i % 6 === 0 ? 2.6 : 1.5);
  }
  ctx.globalAlpha = 1;
  // Hills and the dark beacon.
  ctx.fillStyle = '#33455e';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, h * 0.72 - Math.sin(x / 190) * 46 - Math.cos(x / 97) * 18);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#24382e';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.84);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, h * 0.84 - Math.sin(x / 150 + 2) * 30);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  const bx = w * 0.78, by = h * 0.66;
  ctx.fillStyle = '#1c2a3a';
  ctx.beginPath();
  ctx.moveTo(bx - 34, by); ctx.lineTo(bx - 13, by - 170); ctx.lineTo(bx + 13, by - 170); ctx.lineTo(bx + 34, by);
  ctx.closePath(); ctx.fill();
  // The bearer, lantern raised.
  const px = w * 0.3, py = h * 0.86;
  const glow = ctx.createRadialGradient(px + 30, py - 44, 4, px + 30, py - 44, 230);
  glow.addColorStop(0, 'rgba(255,210,120,0.75)');
  glow.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(px + 30, py - 44, 230, 0, Math.PI * 2); ctx.fill();
  drawPerson(ctx, px, py, { color: '#2e6a8a', scale: 2.6, lantern: true, hat: '#c96f3a', walkPhase: time * 2.2 });
  // Motes drifting.
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 34; i++) {
    const mx = ((i * 211 + time * 26) % w + w) % w;
    const my = h * 0.55 + Math.sin(time * 1.3 + i * 1.7) * 70 + (i % 5) * 26;
    ctx.globalAlpha = 0.4 + Math.sin(time * 2.4 + i) * 0.35;
    ctx.beginPath(); ctx.arc(mx, my, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.font = '700 76px Georgia, serif';
  ctx.fillText('Lanternfall Vale', w / 2, h * 0.24);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,224,0.92)';
  wrapText(ctx, TAGLINE, w / 2 - 430, h * 0.24 + 46, 860, 27, 3);
  // Density line.
  ctx.font = '600 16.5px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('9 regions · 18 quests · 24 villagers · 14 landmarks · 110 collectibles · 8 shrines · windcarts', w / 2, h * 0.24 + 138);
  const hits = [];
  const options = game.hasSave
    ? [{ label: 'Continue the journey', action: 'continue' }, { label: 'New journey', action: 'new-game' }, { label: 'How to play', action: 'help' }]
    : [{ label: 'Begin the journey', action: 'new-game' }, { label: 'How to play', action: 'help' }];
  options.forEach((opt, i) => {
    const bw = 320, bh = 54;
    const bx2 = w / 2 - bw / 2, by2 = h * 0.56 + i * 70;
    ctx.fillStyle = i === 0 ? 'rgba(255,190,80,0.92)' : 'rgba(20,28,26,0.82)';
    roundRect(ctx, bx2, by2, bw, bh, 27); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,170,0.9)';
    ctx.lineWidth = 1.8;
    roundRect(ctx, bx2, by2, bw, bh, 27); ctx.stroke();
    ctx.fillStyle = i === 0 ? '#4a2e08' : INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(opt.label, w / 2, by2 + 35);
    hits.push({ x: bx2, y: by2, w: bw, h: bh, action: opt.action });
  });
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,224,0.75)';
  ctx.fillText('WASD move · E talk & drive · Space swing · M map · autosaves in your browser', w / 2, h - 30);
  return hits;
}

export function drawEnding(ctx, game, w, h) {
  const { state, time } = game;
  ctx.fillStyle = 'rgba(14,18,30,0.72)';
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h * 0.34, 10, w / 2, h * 0.34, 460);
  glow.addColorStop(0, 'rgba(255,215,130,0.55)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.34, 460, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('The Beacon Burns Again', w / 2, h * 0.3);
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  const lines = [
    'Light rolls down Crownspire like slow sunrise. In Hearthollow, Pip cheers.',
    'In Glowfen the reeds answer. In the Thornwild, the hedge leans back.',
    'Twenty-four villagers look up at the same bright thing, and the vale is one place again.',
    '',
    `Day ${state.time.day} · Level ${state.player.level} · Quests ${state.stats.questsDone}/18 · Shrines ${state.litShrines.length}/8 · Achievements ${state.achievements.length}/${ACHIEVEMENTS.length}`,
    'The vale is yours to keep wandering — side errands, relics and lore remain.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.3 + 54 + i * 31));
  const bw = 340, bh = 54, bx = w / 2 - bw / 2, by = h * 0.3 + 54 + lines.length * 31 + 26;
  ctx.fillStyle = 'rgba(255,190,80,0.95)';
  roundRect(ctx, bx, by, bw, bh, 27); ctx.fill();
  ctx.fillStyle = '#4a2e08';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('Keep wandering', w / 2, by + 35);
  // Fireworks of motes.
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4 + time * 0.24;
    const r = 120 + (i % 9) * 34 + Math.sin(time * 1.7 + i) * 14;
    ctx.globalAlpha = 0.35 + Math.sin(time * 3 + i * 2) * 0.3;
    ctx.beginPath();
    ctx.arc(w / 2 + Math.cos(a) * r * 1.7, h * 0.34 + Math.sin(a) * r * 0.72, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return [{ x: bx, y: by, w: bw, h: bh, action: 'close-ending' }];
}

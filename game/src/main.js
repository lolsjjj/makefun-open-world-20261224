// Author: lolsjjj
// Lanternfall Vale — main loop and simulation: movement on foot and by
// windcart, villagers with daily schedules who gather to your lantern after
// dark, gloom-beasts that flee its light, combat, quests with a golden route,
// shrines and fast travel, day/night + weather, autosave, and deterministic
// ?shot= staging for screenshots.

import {
  NPCS, BEASTS, SETTLEMENTS, LANDMARKS, SHOPS, LORE_TEXTS,
  npcById, questById, settlementById, landmarkById, itemById,
} from './data.js';
import {
  buildWorld, findPath, blockedAt, speedFactorAt, regionAt, TILE, rng,
} from './world.js';
import {
  newGame, startQuest, questEvent, questTarget, questState, availableQuests,
  lightShrine, fastTravel, discoverLandmark, visitRegion, checkAchievements,
  advanceTime, daylight, isNight, lanternRadius, meleeDamage, damageTakenFactor,
  moveSpeed, cartSpeed, addItem, addGold, gainXp, useItem, craft, learnSkill,
  buyItem, sellItem, saveTo, loadFrom, SAVE_KEY,
} from './state.js';
import { drawWorld, drawMinimap, drawFullMap, mapTransform } from './render.js';
import {
  drawHUD, drawDialogue, drawInventory, drawSkills, drawJournal, drawCraft,
  drawShop, drawHelp, drawTitle, drawEnding,
} from './ui.js';
import { initAudio, setNightAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

let W = 1280, H = 800, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
}
window.addEventListener('resize', resize);
resize();

const world = buildWorld();
const rand = rng(987654321);

const game = {
  world,
  state: newGame(),
  camera: { x: 0, y: 0 },
  time: 0,
  npcs: [],
  beasts: [],
  carts: [],
  particles: [],
  floaters: [],
  toasts: [],
  route: null,
  target: null,
  targetInfo: null,
  prompt: null,
  screen: 'title', // title | play | ending
  panel: null, // map | inventory | skills | journal | craft | shop | help
  dialogue: null,
  shop: null,
  hits: [],
  playerFacing: 1,
  playerAngle: -Math.PI / 2,
  playerWalk: 0,
  hasSave: false,
  swingCooldown: 0,
  routeTimer: 0,
  saveTimer: 0,
  stepTimer: 0,
  loreIndex: 0,
};

// ------------------------------------------------------------- NPC runtime
function settlementPoint(settlementId, dx, dy) {
  const s = settlementById(settlementId);
  return { x: (s.tx + dx) * TILE + 20, y: (s.ty + dy) * TILE + 20 };
}

function initNpcs() {
  game.npcs = NPCS.map((def, i) => {
    const slot = i % 3;
    const home = settlementPoint(def.home, [-7, 0, 7][slot], [5, -6, 5][slot]);
    const work = settlementPoint(def.home, [-4, 5, 0][slot], [-3, 2, 4][slot]);
    const market = settlementPoint(def.home, [-2.5, 0, 2.5][slot], [1.5, 2.5, 1.5][slot]);
    return {
      def, x: market.x, y: market.y, home, work, market,
      facing: 1, walkPhase: rand() * 6, gathering: false, hasQuest: false,
      gatherAngle: (i / NPCS.length) * Math.PI * 2, talkCount: 0,
    };
  });
}

function initCarts() {
  game.carts = world.carts.map((c) => ({
    ...c, x: c.tx * TILE + 20, y: c.ty * TILE + 20,
  }));
}

function resetCollectibles() {
  const taken = new Set(game.state.takenCollectibles);
  for (const c of world.collectibles) c.taken = taken.has(c.id);
}

function toast(text, color) {
  game.toasts.push({ text, color, life: 5.2 });
  if (game.toasts.length > 6) game.toasts.shift();
  if (statusEl) statusEl.textContent = text;
}

function floatText(x, y, text, color = '#fff6e0', size = 17) {
  game.floaters.push({ x, y, text, color, size, life: 1.5 });
}

function burst(x, y, color, count = 14, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, v = speed * (0.35 + rand() * 0.85);
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      r: 2 + rand() * 3.4, color, life: 0.7 + rand() * 0.7, maxLife: 1.4,
    });
  }
}

function announce(messages) {
  for (const m of messages ?? []) {
    if (m.startsWith('Quest complete') || m.startsWith('New quest')) { toast(m, '#ffd76a'); sfx.quest(); }
    else if (m.startsWith('Achievement')) toast(m, '#c9a2ff');
    else if (m.startsWith('Level')) { toast(m, '#7fe0a8'); sfx.level(); }
    else if (m.startsWith('Shrine lit') || m.startsWith('Landmark')) toast(m, '#ffd76a');
    else toast(m);
  }
}

// ------------------------------------------------------------ quest target
function resolveTarget() {
  const { state } = game;
  game.target = null;
  game.targetInfo = null;
  if (!state.trackedQuest) return;
  const info = questTarget(state, state.trackedQuest);
  if (!info) return;
  game.targetInfo = info;
  const obj = info.objective;
  let pos = null;
  if (obj.type === 'talk' || obj.type === 'deliver') {
    const npc = game.npcs.find((n) => n.def.id === obj.target);
    if (npc) pos = { x: npc.x, y: npc.y, label: npc.def.name };
  } else if (obj.type === 'collect') {
    let best = null, bestD = Infinity;
    for (const c of world.collectibles) {
      if (c.taken || c.item !== obj.target) continue;
      const d = Math.hypot(c.tx * TILE - state.player.x, c.ty * TILE - state.player.y);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best) pos = { x: best.tx * TILE, y: best.ty * TILE, label: itemById(obj.target).name };
  } else if (obj.type === 'kill') {
    let best = null, bestD = Infinity;
    for (const b of game.beasts) {
      if (obj.target !== 'any' && b.def.id !== obj.target) continue;
      const d = Math.hypot(b.x - state.player.x, b.y - state.player.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) pos = { x: best.x, y: best.y, label: best.def.name };
    else {
      // Point at the beast's home region.
      const beast = BEASTS.find((b) => b.id === obj.target);
      const regionId = beast?.regions[0] ?? 'thornwild';
      const settlement = SETTLEMENTS.find((s) => s.region === regionId) ?? SETTLEMENTS[0];
      pos = { x: settlement.tx * TILE, y: settlement.ty * TILE, label: beast?.name ?? 'Gloom-beasts' };
    }
  } else if (obj.type === 'reach') {
    const s = settlementById(obj.target);
    const lm = landmarkById(obj.target);
    if (s) pos = { x: s.tx * TILE + 20, y: s.ty * TILE + 20, label: s.name };
    else if (lm) pos = { x: (lm.tx + 0.5) * TILE, y: (lm.ty + 0.5) * TILE, label: lm.name };
  } else if (obj.type === 'light') {
    if (obj.target === 'beacon') {
      const lm = landmarkById('beacon');
      pos = { x: (lm.tx + 0.5) * TILE, y: (lm.ty + 0.5) * TILE, label: lm.name };
    } else {
      const shrine = world.shrines.find((s) => s.id === obj.target);
      if (shrine) pos = { x: shrine.tx * TILE, y: shrine.ty * TILE, label: shrine.name };
    }
  } else if (obj.type === 'craft') {
    pos = { x: state.player.x, y: state.player.y - 60, label: 'Craft (C)' };
  }
  game.target = pos;
}

function refreshRoute() {
  resolveTarget();
  if (!game.target || game.targetInfo?.objective.type === 'craft') {
    game.route = null;
    return;
  }
  const p = game.state.player;
  const path = findPath(world, p.x / TILE, p.y / TILE, game.target.x / TILE, game.target.y / TILE);
  // Thin the path for drawing: keep every 2nd tile plus corners.
  game.route = path ? path.filter((_, i) => i % 2 === 0 || i === path.length - 1) : null;
}

// ------------------------------------------------------------------- input
const keys = new Set();
let mouse = { x: 0, y: 0, down: false };

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(key);
  initAudio();
  handleKey(key);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', (e) => {
  initAudio();
  mouse.down = true;
  handleClick(e.clientX, e.clientY);
});
window.addEventListener('mouseup', () => { mouse.down = false; });

function handleKey(key) {
  if (game.screen === 'title') {
    if (key === 'enter' || key === ' ') startPlay(game.hasSave);
    return;
  }
  if (game.screen === 'ending') {
    if (key === 'escape' || key === 'enter') game.screen = 'play';
    return;
  }
  if (key === 'escape') {
    if (game.dialogue) closeDialogue();
    else if (game.panel) game.panel = null;
    return;
  }
  if (game.dialogue) {
    if (key === 'e' || key === ' ') moreTalk();
    return;
  }
  switch (key) {
    case 'e': interact(); break;
    case ' ': swing(); break;
    case 'm': game.panel = game.panel === 'map' ? null : 'map'; sfx.ui(); break;
    case 'i': game.panel = game.panel === 'inventory' ? null : 'inventory'; sfx.ui(); break;
    case 'k': game.panel = game.panel === 'skills' ? null : 'skills'; sfx.ui(); break;
    case 'j': game.panel = game.panel === 'journal' ? null : 'journal'; sfx.ui(); break;
    case 'c': game.panel = game.panel === 'craft' ? null : 'craft'; sfx.ui(); break;
    case 'h': game.panel = game.panel === 'help' ? null : 'help'; sfx.ui(); break;
    case 'q': cycleTrackedQuest(); break;
    case 'f': eatBestFood(); break;
    case 'p': toggleMute(); toast('Sound toggled (P)'); break;
    default: break;
  }
}

function handleClick(x, y) {
  // Panel / title / dialogue buttons first.
  for (const hit of game.hits) {
    if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) {
      dispatch(hit.action, hit.data);
      return;
    }
  }
  if (game.screen !== 'play' || game.dialogue) return;
  if (game.panel === 'map') {
    // Click a lit shrine to fast-travel.
    const { ox, oy, scale } = mapTransform(W, H);
    for (const s of SETTLEMENTS) {
      const sx = ox + s.tx * scale, sy = oy + s.ty * scale;
      if (Math.hypot(x - sx, y - sy) < 26) {
        const result = fastTravel(game.state, s.id);
        toast(result.msg, result.ok ? '#7fd4c0' : '#e0a08a');
        if (result.ok) {
          sfx.travel();
          game.panel = null;
          burst(game.state.player.x, game.state.player.y - 30, '#ffd76a', 26, 180);
          refreshRoute();
          save();
        }
        return;
      }
    }
    return;
  }
  if (game.panel) return;
  swing();
}

function dispatch(action, data) {
  const { state } = game;
  sfx.ui();
  switch (action) {
    case 'continue': startPlay(true); break;
    case 'new-game': startPlay(false); break;
    case 'help': game.panel = 'help'; if (game.screen === 'title') game.screen = 'play-help'; break;
    case 'close-ending': game.screen = 'play'; break;
    case 'close-dialogue': closeDialogue(); break;
    case 'more-talk': moreTalk(); break;
    case 'accept-quest': {
      const quest = startQuest(state, data);
      if (quest) {
        toast(`Quest accepted: ${quest.title}`, '#ffd76a');
        sfx.quest();
        game.dialogue.questOffer = null;
        game.dialogue.text = quest.desc;
        refreshRoute();
      }
      break;
    }
    case 'open-shop': {
      const npc = npcById(game.dialogue.npcId);
      game.shop = { npcName: npc.name, stock: SHOPS[data] ?? [] };
      game.dialogue = null;
      game.panel = 'shop';
      break;
    }
    case 'use-item': {
      const result = useItem(state, data);
      toast(result.msg, result.ok ? '#7fe0a8' : '#e0a08a');
      if (result.ok) sfx.pickup();
      break;
    }
    case 'learn-skill': {
      const result = learnSkill(state, data);
      toast(result.msg, result.ok ? '#7fe0a8' : '#e0a08a');
      break;
    }
    case 'track-quest':
      state.trackedQuest = data;
      toast(`Tracking: ${questById(data).title}`);
      refreshRoute();
      break;
    case 'craft': {
      const result = craft(state, data);
      toast(result.msg, result.ok ? '#7fe0a8' : '#e0a08a');
      if (result.ok) { sfx.craft(); announce(result.events); announce(checkAchievements(state)); }
      break;
    }
    case 'buy': {
      const result = buyItem(state, data);
      toast(result.msg, result.ok ? '#ffd76a' : '#e0a08a');
      if (result.ok) {
        sfx.coin();
        announce(questEvent(state, { type: 'collect', target: data }));
      }
      break;
    }
    case 'sell': {
      const result = sellItem(state, data);
      toast(result.msg, result.ok ? '#ffd76a' : '#e0a08a');
      if (result.ok) sfx.coin();
      break;
    }
    default: break;
  }
}

function cycleTrackedQuest() {
  const active = Object.keys(game.state.quests).filter((id) => questState(game.state, id) === 'active');
  if (!active.length) return;
  const i = active.indexOf(game.state.trackedQuest);
  game.state.trackedQuest = active[(i + 1) % active.length];
  toast(`Tracking: ${questById(game.state.trackedQuest).title}`);
  refreshRoute();
}

function eatBestFood() {
  const foods = ['feast', 'tonic', 'bread', 'eel'];
  for (const id of foods) {
    if ((game.state.inventory[id] ?? 0) > 0) {
      const result = useItem(game.state, id);
      toast(result.msg, result.ok ? '#7fe0a8' : '#e0a08a');
      return;
    }
  }
  toast('No food in your bag. (F eats; I opens the bag)');
}

// ------------------------------------------------------------------ actions
function nearestInteractable() {
  const p = game.state.player;
  if (p.inCart) return { kind: 'exit-cart', label: 'E — step down from the windcart', dist: 0 };
  const options = [];
  for (const npc of game.npcs) {
    const d = Math.hypot(npc.x - p.x, npc.y - p.y);
    if (d < 78) options.push({ kind: 'npc', npc, dist: d, label: `E — talk to ${npc.def.name}` });
  }
  for (const shrine of world.shrines) {
    const x = shrine.tx * TILE, y = shrine.ty * TILE;
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < 92) {
      const lit = game.state.litShrines.includes(shrine.id);
      options.push({
        kind: 'shrine', shrine, dist: d,
        label: lit ? `E — rest at the ${shrine.name}` : `E — light the ${shrine.name} with your lantern`,
      });
    }
  }
  const beacon = landmarkById('beacon');
  const bx = (beacon.tx + 0.5) * TILE, by = (beacon.ty + 0.5) * TILE;
  if (Math.hypot(bx - p.x, by - p.y) < 130 && !game.state.beaconLit) {
    options.push({ kind: 'beacon', dist: Math.hypot(bx - p.x, by - p.y), label: 'E — relight the Crownspire Beacon' });
  }
  for (const cart of game.carts) {
    const d = Math.hypot(cart.x - p.x, cart.y - p.y);
    if (d < 92) options.push({ kind: 'cart', cart, dist: d, label: 'E — drive the windcart' });
  }
  options.sort((a, b) => a.dist - b.dist);
  return options[0] ?? null;
}

function interact() {
  if (game.panel) return;
  const target = nearestInteractable();
  if (!target) return;
  const { state } = game;
  if (target.kind === 'npc') openDialogue(target.npc);
  else if (target.kind === 'shrine') {
    if (state.litShrines.includes(target.shrine.id)) {
      state.player.hp = state.player.maxHp;
      toast(`You rest in the ${target.shrine.name}’s light. Fully mended.`, '#7fe0a8');
      sfx.shrine();
      burst(state.player.x, state.player.y - 40, '#ffd76a', 22, 140);
      save();
    } else {
      announce(lightShrine(state, target.shrine.id));
      sfx.shrine();
      burst(target.shrine.tx * TILE, target.shrine.ty * TILE - 34, '#ffd76a', 40, 220);
      refreshRoute();
      save();
    }
  } else if (target.kind === 'beacon') {
    state.beaconLit = true;
    sfx.beacon();
    burst(state.player.x, state.player.y - 80, '#ffd76a', 70, 300);
    announce(questEvent(state, { type: 'light', target: 'beacon' }));
    announce(checkAchievements(state));
    toast('The Crownspire Beacon burns again!', '#ffd76a');
    refreshRoute();
    save();
    if (!state.flags.endingSeen) {
      state.flags.endingSeen = true;
      setTimeout(() => { game.screen = 'ending'; }, 1400);
    }
  } else if (target.kind === 'cart') {
    state.player.inCart = target.cart.id;
    state.player.x = target.cart.x;
    state.player.y = target.cart.y;
    sfx.cart();
    toast('Windcart away! WASD to drive, E to step down. Its headlight scares beasts.');
  } else if (target.kind === 'exit-cart') {
    const cart = game.carts.find((c) => c.id === state.player.inCart);
    state.player.inCart = null;
    if (cart) {
      state.player.x = cart.x + 46;
      state.player.y = cart.y + 20;
      if (blockedAt(world, state.player.x, state.player.y, 12)) {
        state.player.x = cart.x - 46;
      }
    }
    sfx.cart();
  }
}

function openDialogue(npc) {
  const { state } = game;
  state.stats.talks++;
  sfx.talk();
  const night = isNight(state.time.hour);
  const inLight = Math.hypot(npc.x - state.player.x, npc.y - state.player.y) < lanternRadius(state);
  const lanternMoment = night && inLight;
  // Quest events: talking, and delivering to this villager.
  const messages = [
    ...questEvent(state, { type: 'talk', target: npc.def.id }),
    ...questEvent(state, { type: 'deliver', target: npc.def.id }),
  ];
  const offer = availableQuests(state).find((q) => q.giver === npc.def.id && !q.main) ?? null;
  npc.talkCount++;
  const line = lanternMoment && npc.talkCount % 2 === 1
    ? npc.def.lanternLine
    : npc.def.lines[(npc.talkCount - 1) % npc.def.lines.length];
  game.dialogue = {
    npcId: npc.def.id,
    text: offer ? `${line}  (Quest: ${offer.title} — ${offer.desc})` : line,
    questOffer: offer,
    lanternMoment,
  };
  npc.gathering = lanternMoment;
  announce(messages);
  refreshRoute();
  save();
}

function moreTalk() {
  if (!game.dialogue) return;
  const npc = game.npcs.find((n) => n.def.id === game.dialogue.npcId);
  if (npc) openDialogue(npc);
}

function closeDialogue() {
  game.dialogue = null;
  refreshRoute();
}

function swing() {
  if (game.screen !== 'play' || game.panel || game.dialogue) return;
  if (game.swingCooldown > 0 || game.state.player.inCart) return;
  game.swingCooldown = 0.42;
  sfx.swing();
  const p = game.state.player;
  // Aim at the mouse if it has moved, else facing.
  const aimX = game.camera.x + (mouse.x - W / 2);
  const aimY = game.camera.y + (mouse.y - H / 2);
  const aimAngle = Math.atan2(aimY - p.y, aimX - p.x);
  let hitAny = false;
  for (const beast of game.beasts) {
    const d = Math.hypot(beast.x - p.x, beast.y - p.y);
    if (d > 92) continue;
    const a = Math.atan2(beast.y - p.y, beast.x - p.x);
    let diff = Math.abs(a - aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.25 && d > 44) continue;
    const dmg = Math.round(meleeDamage(game.state) * (0.85 + rand() * 0.4));
    beast.hp -= dmg;
    beast.knockX = Math.cos(a) * 260;
    beast.knockY = Math.sin(a) * 260;
    floatText(beast.x, beast.y - 56, `-${dmg}`, '#ffd76a', 19);
    burst(beast.x, beast.y - 24, beast.def.eye, 10, 150);
    hitAny = true;
    if (beast.hp <= 0) killBeast(beast);
  }
  if (hitAny) sfx.hit();
}

function killBeast(beast) {
  const { state } = game;
  beast.dead = true;
  state.stats.kills++;
  sfx.beastDie();
  burst(beast.x, beast.y - 24, '#c9a2ff', 30, 220);
  floatText(beast.x, beast.y - 70, `${beast.def.name} defeated`, '#c9a2ff', 16);
  addGold(state, beast.def.gold);
  announce(gainXp(state, beast.def.xp));
  announce(questEvent(state, { type: 'kill', target: beast.def.id }));
  if ((state.skills.fury ?? 0) > 0) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6 * state.skills.fury);
  }
  announce(checkAchievements(state));
  refreshRoute();
}

// ---------------------------------------------------------------- simulation
function moveActor(actor, dx, dy, radius = 12) {
  if (!blockedAt(world, actor.x + dx, actor.y, radius)) actor.x += dx;
  if (!blockedAt(world, actor.x, actor.y + dy, radius)) actor.y += dy;
}

function updatePlayer(dt) {
  const { state } = game;
  const p = state.player;
  let mx = 0, my = 0;
  if (!game.panel && !game.dialogue && game.screen === 'play') {
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
  }
  const moving = mx !== 0 || my !== 0;
  if (moving) {
    const len = Math.hypot(mx, my);
    mx /= len; my /= len;
    game.playerAngle = Math.atan2(my, mx);
    if (mx !== 0) game.playerFacing = Math.sign(mx);
  }
  if (p.inCart) {
    const cart = game.carts.find((c) => c.id === p.inCart);
    if (cart && moving) {
      const speed = cartSpeed(state);
      const before = { x: cart.x, y: cart.y };
      moveActor(cart, mx * speed * dt, my * speed * dt, 24);
      const travelled = Math.hypot(cart.x - before.x, cart.y - before.y);
      state.stats.cartPaces += travelled / TILE;
      cart.angle = Math.atan2(my, mx);
      p.x = cart.x; p.y = cart.y;
      game.playerWalk += dt * 4;
      if (rand() < 0.3) {
        game.particles.push({
          x: cart.x - mx * 40, y: cart.y - my * 40 + 8,
          vx: -mx * 40, vy: -24, r: 3.4, color: 'rgba(220,200,160,0.8)',
          life: 0.6, maxLife: 0.6,
        });
      }
      announce(checkAchievements(state));
    }
  } else if (moving) {
    const run = keys.has('shift') ? 1.45 : 1;
    const speed = moveSpeed(state) * run *
      (state.gear.boots === 'boots' ? 1 : speedFactorAt(world, p.x, p.y));
    moveActor(p, mx * speed * dt, my * speed * dt, 12);
    game.playerWalk += dt * (run > 1 ? 13 : 9.5);
    game.stepTimer -= dt;
    if (game.stepTimer <= 0) { game.stepTimer = run > 1 ? 0.26 : 0.36; sfx.step(); }
  }
  // Camera follows with a soft lead.
  const lead = 46;
  const tx = p.x + Math.cos(game.playerAngle) * lead * (moving ? 1 : 0.3);
  const ty = p.y + Math.sin(game.playerAngle) * lead * (moving ? 1 : 0.3);
  game.camera.x += (tx - game.camera.x) * Math.min(1, dt * 5);
  game.camera.y += (ty - game.camera.y) * Math.min(1, dt * 5);
  const halfW = W / 2, halfH = H / 2;
  game.camera.x = Math.max(halfW - 80, Math.min(world.tiles.length ? 192 * TILE - halfW + 80 : tx, game.camera.x));
  game.camera.y = Math.max(halfH - 80, Math.min(144 * TILE - halfH + 80, game.camera.y));
}

function updateNpcs(dt) {
  const { state } = game;
  const hour = state.time.hour;
  const night = isNight(hour);
  const radius = lanternRadius(state);
  for (const npc of game.npcs) {
    npc.hasQuest = availableQuests(state).some((q) => q.giver === npc.def.id && !q.main);
    const distToPlayer = Math.hypot(npc.x - state.player.x, npc.y - state.player.y);
    // THE HOOK: after dark, villagers within the lantern's glow gather round it.
    npc.gathering = night && distToPlayer < radius * 1.05 && !state.player.inCart;
    let dest;
    if (game.dialogue?.npcId === npc.def.id) dest = { x: npc.x, y: npc.y };
    else if (npc.gathering) {
      dest = {
        x: state.player.x + Math.cos(npc.gatherAngle) * 74,
        y: state.player.y + Math.sin(npc.gatherAngle) * 58,
      };
    } else if (hour >= 21 || hour < 6) dest = npc.home;
    else if (hour < 9) dest = npc.market;
    else if (hour < 17) dest = npc.work;
    else dest = npc.market;
    const dx = dest.x - npc.x, dy = dest.y - npc.y;
    const d = Math.hypot(dx, dy);
    if (d > 7) {
      const speed = npc.gathering ? 92 : 56;
      moveActor(npc, (dx / d) * speed * dt, (dy / d) * speed * dt, 11);
      npc.walkPhase += dt * 8.5;
      if (Math.abs(dx) > 2) npc.facing = Math.sign(dx);
    } else if (npc.gathering) {
      npc.facing = state.player.x >= npc.x ? 1 : -1;
    }
  }
}

function spawnBeast() {
  const { state } = game;
  const p = state.player;
  const region = regionAt(Math.floor(p.x / TILE), Math.floor(p.y / TILE));
  const candidates = BEASTS.filter((b) => b.regions.includes(region.id));
  const def = candidates.length ? candidates[Math.floor(rand() * candidates.length)] : BEASTS[0];
  const angle = rand() * Math.PI * 2;
  const dist = 560 + rand() * 380;
  const x = Math.max(80, Math.min(192 * TILE - 80, p.x + Math.cos(angle) * dist));
  const y = Math.max(80, Math.min(144 * TILE - 80, p.y + Math.sin(angle) * dist));
  if (blockedAt(world, x, y, 16)) return;
  const scale = 1 + (state.player.level - 1) * 0.06;
  game.beasts.push({
    def, x, y, hp: Math.round(def.hp * scale), maxHp: Math.round(def.hp * scale),
    facing: 1, phase: rand() * 9, fleeing: false, attackTimer: 0,
    knockX: 0, knockY: 0, wanderAngle: rand() * Math.PI * 2, dead: false,
  });
}

function updateBeasts(dt) {
  const { state } = game;
  const night = isNight(state.time.hour);
  const wanted = night ? 15 : 8;
  if (game.beasts.length < wanted && rand() < dt * 1.6) spawnBeast();
  const radius = lanternRadius(state);
  const p = state.player;
  for (const beast of game.beasts) {
    const dx = p.x - beast.x, dy = p.y - beast.y;
    const dist = Math.hypot(dx, dy);
    // THE HOOK, other side: gloom-beasts flee the lantern's light.
    beast.fleeing = dist < radius * 0.98;
    let vx = 0, vy = 0;
    const speed = beast.def.speed * TILE * (night ? 1.12 : 0.9);
    if (beast.fleeing) {
      vx = -(dx / (dist || 1)) * speed * 1.18;
      vy = -(dy / (dist || 1)) * speed * 1.18;
    } else if (dist < 430 && (night || dist < 240)) {
      vx = (dx / (dist || 1)) * speed;
      vy = (dy / (dist || 1)) * speed;
    } else {
      beast.wanderAngle += (rand() - 0.5) * dt * 2.2;
      vx = Math.cos(beast.wanderAngle) * speed * 0.32;
      vy = Math.sin(beast.wanderAngle) * speed * 0.32;
    }
    vx += beast.knockX; vy += beast.knockY;
    beast.knockX *= Math.pow(0.001, dt);
    beast.knockY *= Math.pow(0.001, dt);
    moveActor(beast, vx * dt, vy * dt, 15);
    if (Math.abs(vx) > 4) beast.facing = Math.sign(vx);
    beast.attackTimer -= dt;
    if (dist < 52 && beast.attackTimer <= 0 && !p.inCart) {
      beast.attackTimer = 1.05;
      const dmg = Math.max(1, Math.round(beast.def.dmg * damageTakenFactor(state)));
      p.hp -= dmg;
      floatText(p.x, p.y - 64, `-${dmg}`, '#ff8a8a', 19);
      burst(p.x, p.y - 30, '#ff8a8a', 8, 120);
      sfx.hurt();
      if (p.hp <= 0) die();
    } else if (dist < 66 && beast.attackTimer <= 0 && p.inCart) {
      beast.attackTimer = 1.2;
      const dmg = Math.max(1, Math.round(beast.def.dmg * 0.5 * damageTakenFactor(state)));
      p.hp -= dmg;
      floatText(p.x, p.y - 80, `-${dmg}`, '#ff8a8a', 17);
      sfx.hurt();
      if (p.hp <= 0) die();
    }
  }
  game.beasts = game.beasts.filter((b) => !b.dead &&
    Math.hypot(b.x - p.x, b.y - p.y) < 2400);
}

function die() {
  const { state } = game;
  state.stats.deaths++;
  const lost = Math.floor(state.player.gold * 0.1);
  addGold(state, -lost);
  const home = state.litShrines.length
    ? settlementById(state.litShrines[state.litShrines.length - 1])
    : SETTLEMENTS[0];
  state.player.x = home.tx * TILE + 20;
  state.player.y = (home.ty + 2) * TILE + 20;
  state.player.hp = state.player.maxHp;
  state.player.inCart = null;
  game.beasts = [];
  toast(`The gloom takes you — and ${lost} gold. You wake at ${home.name}, lantern still lit.`, '#e0a08a');
  game.camera.x = state.player.x;
  game.camera.y = state.player.y;
  refreshRoute();
  save();
}

function updatePickupsAndPlaces() {
  const { state } = game;
  const p = state.player;
  for (const c of world.collectibles) {
    if (c.taken) continue;
    const x = c.tx * TILE, y = c.ty * TILE;
    if (Math.hypot(x - p.x, y - p.y) > 40) continue;
    c.taken = true;
    state.takenCollectibles.push(c.id);
    addItem(state, c.item);
    if (c.kind === 'mote') state.stats.motes++;
    if (c.kind === 'relic') state.stats.relics++;
    if (c.kind === 'lore') state.stats.lore++;
    if (c.kind === 'herb') state.stats.herbs++;
    const item = itemById(c.item);
    floatText(x, y - 44, `+1 ${item.name}`, item.color, 16);
    burst(x, y - 16, item.color, 16, 140);
    if (c.kind === 'mote') sfx.mote(); else sfx.pickup();
    if (c.kind === 'lore') {
      toast(LORE_TEXTS[game.loreIndex++ % LORE_TEXTS.length], '#a8c8e8');
    }
    if ((state.skills.gather ?? 0) > 0) {
      addGold(state, state.skills.gather * 2);
      announce(gainXp(state, state.skills.gather * 3));
    }
    announce(questEvent(state, { type: 'collect', target: c.item }));
    announce(checkAchievements(state));
    refreshRoute();
  }
  // Regions, settlements, landmarks.
  const region = regionAt(Math.floor(p.x / TILE), Math.floor(p.y / TILE));
  announce(visitRegion(state, region.id, region.name));
  for (const s of SETTLEMENTS) {
    if (Math.hypot(s.tx * TILE - p.x, s.ty * TILE - p.y) < 190) {
      announce(questEvent(state, { type: 'reach', target: s.id }));
    }
  }
  for (const lm of LANDMARKS) {
    if (Math.hypot((lm.tx + 0.5) * TILE - p.x, (lm.ty + 0.5) * TILE - p.y) < 150) {
      announce(discoverLandmark(state, lm.id));
    }
  }
}

function updateAmbient(dt) {
  const { state } = game;
  // Fireflies / motes drifting near the player at dusk and night.
  if (daylight(state.time.hour) < 0.6 && rand() < dt * 7) {
    game.particles.push({
      x: state.player.x + (rand() - 0.5) * 760,
      y: state.player.y + (rand() - 0.5) * 540,
      vx: (rand() - 0.5) * 26, vy: -8 - rand() * 16,
      r: 1.8 + rand() * 2, color: '#ffd76a', life: 2.4, maxLife: 2.4,
    });
  }
  // Chimney smoke over the nearest settlement.
  if (rand() < dt * 5) {
    const near = world.buildings.filter((b) =>
      Math.hypot(b.tx * TILE - state.player.x, b.ty * TILE - state.player.y) < 720);
    if (near.length) {
      const b = near[Math.floor(rand() * near.length)];
      game.particles.push({
        x: (b.tx + b.w * 0.72) * TILE + 6, y: b.ty * TILE - 30,
        vx: 9, vy: -30 - rand() * 14, r: 4.4,
        color: 'rgba(235,238,240,0.55)', life: 2.6, maxLife: 2.6,
      });
    }
  }
  for (const p of game.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy -= 26 * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) { f.y -= 42 * dt; f.life -= dt; }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  for (const t of game.toasts) t.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
}

function save() {
  if (shotMode) return;
  saveTo(localStorage, game.state);
  game.hasSave = true;
}

function startPlay(continueSave) {
  initAudio();
  if (continueSave) {
    const loaded = loadFrom(localStorage);
    if (loaded) game.state = loaded;
  } else {
    game.state = newGame();
    startQuest(game.state, 'm1');
    try { localStorage.removeItem(SAVE_KEY); } catch { /* private mode */ }
  }
  resetCollectibles();
  initNpcs();
  initCarts();
  game.beasts = [];
  game.panel = null;
  game.dialogue = null;
  game.screen = 'play';
  game.camera.x = game.state.player.x;
  game.camera.y = game.state.player.y;
  refreshRoute();
  if (!game.state.flags.introSeen) {
    game.state.flags.introSeen = true;
    toast('Elder Maren waits in Hearthollow. Follow the golden route.', '#ffd76a');
    toast('WASD to walk · E to talk · M for the vale map');
  }
  save();
}

// ------------------------------------------------------------- shot staging
function stageShot(name) {
  game.state = newGame();
  game.screen = 'play';
  initNpcs();
  initCarts();
  resetCollectibles();
  const { state } = game;
  const place = (tx, ty) => {
    state.player.x = tx * TILE + 20;
    state.player.y = ty * TILE + 20;
    game.camera.x = state.player.x;
    game.camera.y = state.player.y;
  };
  const gather = (ids, cx, cy) => {
    ids.forEach((id, i) => {
      const npc = game.npcs.find((n) => n.def.id === id);
      if (!npc) return;
      const a = -0.85 + i * 0.8;
      npc.x = cx + Math.cos(a) * 152;
      npc.y = cy + Math.sin(a) * 96 + 34;
      npc.gathering = true;
      npc.facing = npc.x < cx ? 1 : -1;
    });
  };
  if (name === 'cover') {
    // Dusk on the beacon road: character, gathering wardens, fleeing beasts,
    // the dark spire ahead, golden route, quest tracker, HUD + minimap.
    for (const q of ['m1', 'm2', 'm3', 'm4', 'm5']) {
      startQuest(state, q);
      state.quests[q].state = 'done';
      state.quests[q].progress = questById(q).objectives.map((o) => o.count);
    }
    startQuest(state, 'm6');
    state.trackedQuest = 'm6';
    state.litShrines = ['hearthollow', 'stilts', 'sunspill', 'citadel'];
    state.player.level = 6;
    state.player.hp = 118; state.player.maxHp = 148;
    state.player.gold = 214;
    state.time.hour = 19.35;
    state.time.weather = 'breeze';
    place(96, 15.7);
    game.playerFacing = 1;
    game.playerAngle = -Math.PI / 2;
    gather(['corvin', 'mira', 'dain'], state.player.x, state.player.y);
    // Gloom-beasts fleeing the lantern's edge.
    game.beasts = [
      { def: BEASTS[5], x: state.player.x - 330, y: state.player.y - 150, hp: 90, maxHp: 90, facing: -1, phase: 1, fleeing: true, attackTimer: 9, knockX: 0, knockY: 0, wanderAngle: 3, dead: false },
      { def: BEASTS[0], x: state.player.x + 356, y: state.player.y - 96, hp: 30, maxHp: 30, facing: 1, phase: 4, fleeing: true, attackTimer: 9, knockX: 0, knockY: 0, wanderAngle: 0, dead: false },
      { def: BEASTS[2], x: state.player.x + 300, y: state.player.y + 210, hp: 44, maxHp: 44, facing: 1, phase: 2, fleeing: true, attackTimer: 9, knockX: 0, knockY: 0, wanderAngle: 1, dead: false },
    ];
    // A windcart parked on the road beside the bearer.
    const cart = game.carts.find((c) => c.home === 'citadel');
    if (cart) { cart.x = state.player.x - 210; cart.y = state.player.y + 128; cart.angle = -0.5; }
    toast('Dusk: villagers gather, beasts flee your light.', '#ffd76a');
  } else if (name === 'map') {
    startQuest(state, 'm1');
    state.quests.m1.state = 'done';
    startQuest(state, 'm2');
    state.quests.m2.state = 'done';
    startQuest(state, 'm3');
    state.trackedQuest = 'm3';
    state.litShrines = ['hearthollow', 'sunspill', 'frostgate'];
    state.discoveredLandmarks = ['elder-oak', 'windmill-row', 'watch-stones', 'sunflower-sea', 'beacon'];
    state.visitedRegions = ['emberwood', 'sunspill', 'frostpeak', 'crownspire'];
    state.time.hour = 11;
    place(96, 70);
    game.panel = 'map';
  } else if (name === 'quest') {
    startQuest(state, 'm1');
    state.trackedQuest = 'm1';
    state.time.hour = 19.1;
    state.time.weather = 'clear';
    place(30, 74.6);
    game.playerFacing = 1;
    gather(['maren', 'tomas', 'pip'], state.player.x, state.player.y - 30);
    const maren = game.npcs.find((n) => n.def.id === 'maren');
    maren.x = state.player.x + 86;
    maren.y = state.player.y - 18;
    maren.facing = -1;
    game.dialogue = {
      npcId: 'maren',
      text: 'You carry it well — the last living light, and it chose your hand. Nine years the beacon has been dark. Walk the eight shrines, wake them with living flame, and carry dawn back to Crownspire.',
      questOffer: null,
      lanternMoment: true,
    };
    toast('Quest: The Last Living Light', '#ffd76a');
  } else if (name === 'growth') {
    startQuest(state, 'm1');
    state.player.level = 7;
    state.player.hp = 142; state.player.maxHp = 160;
    state.player.xp = 210;
    state.player.gold = 386;
    state.player.skillPoints = 2;
    state.inventory = {
      mote: 14, relic: 5, herb: 7, lore: 6, bread: 3, tonic: 4, feast: 1,
      shard: 5, ore: 4, bloom: 2, salt: 3, eel: 2, charm: 1, blade: 1, cloak: 1, boots: 1,
    };
    state.gear = { lantern: 'charm', blade: 'blade', cloak: 'cloak', boots: 'boots' };
    state.skills = { bright: 2, gather: 1, edge: 2, stride: 1 };
    state.litShrines = ['hearthollow', 'stilts', 'sunspill', 'frostgate', 'citadel'];
    state.stats = { ...state.stats, kills: 23, questsDone: 9, motes: 14, relics: 5, lore: 6, herbs: 7, crafted: 6, shrinesLit: 5, cartPaces: 1240 };
    state.time.hour = 16.4;
    place(96, 72);
    game.panel = 'inventory';
  }
  refreshRoute();
}

// -------------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  const { state } = game;

  if (game.screen === 'play' || game.screen === 'ending') {
    if (!shotMode || game.panel === 'map' || game.dialogue || game.panel === 'inventory') {
      // In shot mode the scene is staged; only ambient motion runs.
    }
    if (!game.panel && !game.dialogue && game.screen === 'play' && !shotMode) {
      announce(advanceTime(state, dt));
      setNightAudio(isNight(state.time.hour));
      updatePlayer(dt);
      updateNpcs(dt);
      updateBeasts(dt);
      updatePickupsAndPlaces();
      game.swingCooldown = Math.max(0, game.swingCooldown - dt);
      game.routeTimer -= dt;
      if (game.routeTimer <= 0) { game.routeTimer = 1.4; refreshRoute(); }
      game.saveTimer -= dt;
      if (game.saveTimer <= 0) { game.saveTimer = 12; save(); }
      const prompt = nearestInteractable();
      game.prompt = prompt ? prompt.label : null;
    } else {
      // Panels/dialogue/title: world idles (NPCs still gather, motes drift).
      if (!shotMode) updateNpcs(dt * 0.6);
      const prompt = game.dialogue || game.panel ? null : nearestInteractable();
      game.prompt = prompt ? prompt.label : null;
    }
    updateAmbient(dt);
  }

  // Render.
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  game.hits = [];
  if (game.screen === 'title') {
    game.hits = drawTitle(ctx, game, W, H);
    if (game.panel === 'help') drawHelp(ctx, W, H);
  } else if (game.screen === 'play-help') {
    game.hits = drawTitle(ctx, game, W, H);
    drawHelp(ctx, W, H);
    if (!game.panel) game.screen = 'title';
  } else {
    drawWorld(ctx, game, W, H);
    if (!game.panel) {
      drawHUD(ctx, game, W, H);
      drawMinimap(ctx, game, W - 252, 104, 236);
    }
    if (game.dialogue) game.hits = drawDialogue(ctx, game, W, H);
    else if (game.panel === 'map') drawFullMap(ctx, game, W, H);
    else if (game.panel === 'inventory') game.hits = drawInventory(ctx, game, W, H);
    else if (game.panel === 'skills') game.hits = drawSkills(ctx, game, W, H);
    else if (game.panel === 'journal') game.hits = drawJournal(ctx, game, W, H);
    else if (game.panel === 'craft') game.hits = drawCraft(ctx, game, W, H);
    else if (game.panel === 'shop') game.hits = drawShop(ctx, game, W, H);
    else if (game.panel === 'help') drawHelp(ctx, W, H);
    if (game.screen === 'ending') game.hits = drawEnding(ctx, game, W, H);
  }
  requestAnimationFrame(frame);
}

// -------------------------------------------------------------------- boot
initNpcs();
initCarts();
try { game.hasSave = !!localStorage.getItem(SAVE_KEY); } catch { game.hasSave = false; }
if (shotMode) stageShot(shotMode);
else {
  // Title backdrop state: a dusk vale behind the menu is drawn by drawTitle.
  game.camera.x = game.state.player.x;
  game.camera.y = game.state.player.y;
}
requestAnimationFrame(frame);

// Author: lolsjjj
// Lanternfall Vale — game state and rules: quests, inventory, crafting, skills,
// factions, achievements, shrines/fast-travel, day-night and weather cycles,
// and save/load serialisation. Pure logic (no DOM) for the headless verifier.

import {
  QUESTS, ITEMS, RECIPES, SKILLS, ACHIEVEMENTS, SETTLEMENTS, LANDMARKS,
  itemById, questById, WEATHERS,
} from './data.js';
import { rng } from './world.js';

export const SAVE_KEY = 'lanternfall-vale-save-v1';

export function newGame() {
  const start = SETTLEMENTS[0]; // Hearthollow
  return {
    version: 1,
    player: {
      x: start.tx * 40 + 20, y: (start.ty + 2) * 40 + 20,
      hp: 100, maxHp: 100, level: 1, xp: 0, gold: 25,
      skillPoints: 0, facing: 1, inCart: null,
    },
    time: { day: 1, hour: 9.5, weather: 'clear', weatherTimer: 240 },
    inventory: { bread: 2, tonic: 1 },
    gear: {}, // slot -> itemId
    skills: {}, // skillId -> rank
    quests: {}, // questId -> { state: 'active'|'done', progress: [n,...] }
    trackedQuest: 'm1',
    litShrines: [],
    beaconLit: false,
    takenCollectibles: [],
    discoveredLandmarks: [],
    visitedRegions: ['emberwood'],
    factionRep: { hearth: 0, wardens: 0, tidebound: 0 },
    achievements: [],
    stats: {
      kills: 0, crafted: 0, questsDone: 0, motes: 0, relics: 0, lore: 0, herbs: 0,
      cartPaces: 0, shrinesLit: 0, deaths: 0, goldEarned: 0, talks: 0,
    },
    flags: { introSeen: false, endingSeen: false },
  };
}

// ------------------------------------------------------------ derived stats
export function skillRank(state, id) { return state.skills[id] ?? 0; }

export function lanternRadius(state) {
  let r = 190;
  if (state.gear.lantern === 'charm') r *= 1.35;
  if (state.gear.lantern2 === 'lens') r *= 1.6;
  r *= 1 + skillRank(state, 'bright') * 0.2;
  if (state.player.inCart) r *= 1.45; // cart headlight
  if (state.beaconLit) r *= 1.15;
  return r;
}

export function meleeDamage(state) {
  let d = 12 + skillRank(state, 'edge') * 3;
  if (state.gear.blade === 'blade') d += 6;
  return d;
}

export function damageTakenFactor(state) {
  let f = 1 - skillRank(state, 'ward') * 0.12;
  if (state.gear.cloak === 'cloak') f *= 0.75;
  return Math.max(0.3, f);
}

export function moveSpeed(state) {
  let s = 215 * (1 + skillRank(state, 'stride') * 0.08);
  if (state.gear.boots === 'boots') s *= 1.18;
  return s;
}

export function cartSpeed(state) {
  return 430 * (1 + skillRank(state, 'cart') * 0.22);
}

export function xpForLevel(level) { return 60 + (level - 1) * 45; }

// ------------------------------------------------------------------ economy
export function addItem(state, itemId, count = 1) {
  state.inventory[itemId] = (state.inventory[itemId] ?? 0) + count;
  if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
}
export function itemCount(state, itemId) { return state.inventory[itemId] ?? 0; }

export function addGold(state, amount) {
  state.player.gold = Math.max(0, state.player.gold + amount);
  if (amount > 0) state.stats.goldEarned += amount;
}

export function gainXp(state, amount) {
  const events = [];
  state.player.xp += amount;
  while (state.player.xp >= xpForLevel(state.player.level)) {
    state.player.xp -= xpForLevel(state.player.level);
    state.player.level++;
    state.player.skillPoints++;
    state.player.maxHp += 12;
    state.player.hp = state.player.maxHp;
    events.push(`Level ${state.player.level}! +1 skill point (K)`);
  }
  return events;
}

export function buyPrice(state, itemId) {
  const item = itemById(itemId);
  return Math.max(1, Math.round(item.value * 1.6));
}
export function sellPrice(state, itemId) {
  const item = itemById(itemId);
  return Math.max(1, Math.round(item.value * (skillRank(state, 'tongue') ? 0.65 : 0.5)));
}

export function buyItem(state, itemId) {
  const price = buyPrice(state, itemId);
  if (state.player.gold < price) return { ok: false, msg: 'Not enough gold.' };
  addGold(state, -price);
  addItem(state, itemId);
  return { ok: true, msg: `Bought ${itemById(itemId).name} for ${price}g.` };
}

export function sellItem(state, itemId) {
  if (itemCount(state, itemId) <= 0) return { ok: false, msg: 'None to sell.' };
  const price = sellPrice(state, itemId);
  addItem(state, itemId, -1);
  addGold(state, price);
  return { ok: true, msg: `Sold ${itemById(itemId).name} for ${price}g.` };
}

export function useItem(state, itemId) {
  const item = itemById(itemId);
  if (!item || itemCount(state, itemId) <= 0) return { ok: false, msg: 'None left.' };
  if (item.gear) {
    state.gear[item.gear] = itemId;
    return { ok: true, msg: `Equipped ${item.name}.` };
  }
  if (item.heal) {
    if (state.player.hp >= state.player.maxHp) return { ok: false, msg: 'Already at full health.' };
    addItem(state, itemId, -1);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + item.heal);
    return { ok: true, msg: `${item.name}: +${item.heal} health.` };
  }
  return { ok: false, msg: `${item.name} is for crafting or selling.` };
}

export function canCraft(state, recipe) {
  return Object.entries(recipe.needs).every(([id, n]) => itemCount(state, id) >= n);
}

export function craft(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, msg: 'Unknown recipe.' };
  if (!canCraft(state, recipe)) return { ok: false, msg: 'Missing materials.' };
  for (const [id, n] of Object.entries(recipe.needs)) addItem(state, id, -n);
  addItem(state, recipe.out);
  state.stats.crafted++;
  const events = questEvent(state, { type: 'craft', target: recipe.out });
  return { ok: true, msg: `Crafted ${itemById(recipe.out).name}.`, events };
}

export function learnSkill(state, skillId) {
  const skill = SKILLS.find((s) => s.id === skillId);
  if (!skill) return { ok: false, msg: 'Unknown skill.' };
  if (state.player.skillPoints <= 0) return { ok: false, msg: 'No skill points. Level up first.' };
  if (skillRank(state, skillId) >= skill.max) return { ok: false, msg: 'Already mastered.' };
  state.player.skillPoints--;
  state.skills[skillId] = skillRank(state, skillId) + 1;
  return { ok: true, msg: `${skill.name} rank ${state.skills[skillId]}.` };
}

// ------------------------------------------------------------------- quests
export function questState(state, questId) {
  return state.quests[questId]?.state ?? 'available';
}

export function availableQuests(state) {
  // Main chain unlocks in chapter order; side quests are open from the start
  // (their givers offer them in dialogue).
  return QUESTS.filter((q) => {
    if (questState(state, q.id) !== 'available') return false;
    if (!q.main) return true;
    if (q.chapter === 1) return true;
    const prev = QUESTS.find((p) => p.main && p.chapter === q.chapter - 1);
    return questState(state, prev.id) === 'done';
  });
}

export function startQuest(state, questId) {
  const quest = questById(questId);
  if (!quest || questState(state, questId) !== 'available') return null;
  state.quests[questId] = { state: 'active', progress: quest.objectives.map(() => 0) };
  state.trackedQuest = questId;
  return quest;
}

export function activeQuests(state) {
  return QUESTS.filter((q) => questState(state, q.id) === 'active');
}

// Feed a world event into every active quest; returns human-readable events,
// completing quests whose objectives are all satisfied.
export function questEvent(state, event) {
  const messages = [];
  for (const quest of activeQuests(state)) {
    const record = state.quests[quest.id];
    let changed = false;
    quest.objectives.forEach((obj, i) => {
      if (record.progress[i] >= obj.count) return;
      // Objectives are sequential: only the first unfinished one advances,
      // except collect/kill which may progress in any order.
      const firstOpen = record.progress.findIndex((p, j) => p < quest.objectives[j].count);
      if (i !== firstOpen && obj.type !== 'collect' && obj.type !== 'kill') return;
      if (obj.type !== event.type) return;
      const targetOk = obj.target === 'any' || obj.target === event.target ||
        (obj.type === 'collect' && obj.target === event.target);
      if (!targetOk) return;
      if (obj.type === 'deliver') {
        if (itemCount(state, obj.item) <= 0) return;
        addItem(state, obj.item, -1);
      }
      record.progress[i] = Math.min(obj.count, record.progress[i] + (event.count ?? 1));
      changed = true;
      if (record.progress[i] >= obj.count) {
        messages.push(`Objective complete: ${obj.label}`);
      } else {
        messages.push(`${obj.label}: ${record.progress[i]}/${obj.count}`);
      }
    });
    if (changed && quest.objectives.every((obj, i) => record.progress[i] >= obj.count)) {
      messages.push(...completeQuest(state, quest.id));
    }
  }
  return messages;
}

export function completeQuest(state, questId) {
  const quest = questById(questId);
  const record = state.quests[questId];
  if (!quest || !record || record.state !== 'active') return [];
  record.state = 'done';
  state.stats.questsDone++;
  const goldBonus = Math.round(quest.reward.gold * (1 + skillRank(state, 'tongue') * 0.25));
  addGold(state, goldBonus);
  if (quest.reward.item) addItem(state, quest.reward.item);
  if (quest.faction) state.factionRep[quest.faction] += quest.main ? 3 : 2;
  const messages = [
    `Quest complete: ${quest.title} (+${quest.reward.xp} XP, +${goldBonus}g` +
      (quest.reward.item ? `, ${itemById(quest.reward.item).name}` : '') + ')',
    quest.complete,
  ];
  messages.push(...gainXp(state, quest.reward.xp));
  // Auto-track the next main chapter when it unlocks.
  const next = availableQuests(state).find((q) => q.main);
  if (next && quest.main) {
    startQuest(state, next.id);
    messages.push(`New quest: ${next.title}`);
  } else if (state.trackedQuest === questId) {
    const other = activeQuests(state)[0];
    state.trackedQuest = other ? other.id : null;
  }
  messages.push(...checkAchievements(state));
  return messages;
}

// Where should the golden route lead? First unfinished objective's target.
export function questTarget(state, questId) {
  const quest = questById(questId);
  const record = state.quests[questId];
  if (!quest || !record || record.state !== 'active') return null;
  const i = record.progress.findIndex((p, j) => p < quest.objectives[j].count);
  if (i === -1) return null;
  const obj = quest.objectives[i];
  return { quest, objective: obj, index: i, progress: record.progress[i] };
}

// ------------------------------------------------------- shrines and travel
export function lightShrine(state, settlementId) {
  if (state.litShrines.includes(settlementId)) return [];
  state.litShrines.push(settlementId);
  state.stats.shrinesLit++;
  const settlement = SETTLEMENTS.find((s) => s.id === settlementId);
  const messages = [`Shrine lit: ${settlement.name}. Fast travel unlocked (M, then click).`];
  messages.push(...gainXp(state, 40));
  messages.push(...questEvent(state, { type: 'light', target: settlementId }));
  messages.push(...checkAchievements(state));
  return messages;
}

export function canFastTravel(state, settlementId) {
  return state.litShrines.includes(settlementId);
}

export function fastTravel(state, settlementId) {
  if (!canFastTravel(state, settlementId)) return { ok: false, msg: 'Shrine not lit yet.' };
  const s = SETTLEMENTS.find((x) => x.id === settlementId);
  state.player.x = s.tx * 40 + 20;
  state.player.y = (s.ty + 2) * 40 + 20;
  state.player.inCart = null;
  if (skillRank(state, 'wake') > 0) state.player.hp = state.player.maxHp;
  state.time.hour = (state.time.hour + 1) % 24;
  return { ok: true, msg: `Shrine-road to ${s.name}.` };
}

export function discoverLandmark(state, landmarkId) {
  if (state.discoveredLandmarks.includes(landmarkId)) return [];
  state.discoveredLandmarks.push(landmarkId);
  const landmark = LANDMARKS.find((l) => l.id === landmarkId);
  const messages = [`Landmark discovered: ${landmark.name} (+15 XP)`];
  messages.push(...gainXp(state, 15));
  messages.push(...questEvent(state, { type: 'reach', target: landmarkId }));
  messages.push(...checkAchievements(state));
  return messages;
}

export function visitRegion(state, regionId, regionName) {
  if (state.visitedRegions.includes(regionId)) return [];
  state.visitedRegions.push(regionId);
  const messages = [`Entered ${regionName}`];
  messages.push(...checkAchievements(state));
  return messages;
}

// -------------------------------------------------------------- achievements
export function checkAchievements(state) {
  const s = state.stats;
  const conditions = {
    'first-light': s.shrinesLit >= 1,
    'eight-shrines': s.shrinesLit >= 8,
    'beacon': state.beaconLit,
    'motes-10': s.motes >= 10,
    'motes-24': s.motes >= 24,
    'relics-12': s.relics >= 12,
    'lore-12': s.lore >= 12,
    'herbs-12': s.herbs >= 12,
    'slayer-10': s.kills >= 10,
    'slayer-50': s.kills >= 50,
    'quests-10': s.questsDone >= 10,
    'quests-all': s.questsDone >= QUESTS.length,
    'regions-8': state.visitedRegions.length >= 8,
    'landmarks-14': state.discoveredLandmarks.length >= LANDMARKS.length,
    'crafter': s.crafted >= 5,
    'driver': s.cartPaces >= 2000,
  };
  const messages = [];
  for (const ach of ACHIEVEMENTS) {
    if (conditions[ach.id] && !state.achievements.includes(ach.id)) {
      state.achievements.push(ach.id);
      messages.push(`Achievement: ${ach.name} — ${ach.desc}`);
      messages.push(...gainXp(state, 25));
    }
  }
  return messages;
}

// ------------------------------------------------------------ time & weather
// One game day = 8 real minutes. Returns events (dawn/dusk/weather change).
export function advanceTime(state, dtSeconds, rand = Math.random) {
  const messages = [];
  const before = state.time.hour;
  state.time.hour += dtSeconds / 20; // 20s per game hour
  if (state.time.hour >= 24) {
    state.time.hour -= 24;
    state.time.day++;
    messages.push(`Day ${state.time.day} dawns over Lanternfall Vale.`);
  }
  if (before < 6 && state.time.hour >= 6) messages.push('Dawn. The gloom retreats.');
  if (before < 19 && state.time.hour >= 19) messages.push('Dusk. Your lantern matters now — villagers gather, beasts keep their distance.');
  state.time.weatherTimer -= dtSeconds;
  if (state.time.weatherTimer <= 0) {
    state.time.weatherTimer = 150 + rand() * 200;
    const total = WEATHERS.reduce((sum, w) => sum + w.weight, 0);
    let roll = rand() * total;
    for (const w of WEATHERS) {
      roll -= w.weight;
      if (roll <= 0) {
        if (w.id !== state.time.weather) {
          state.time.weather = w.id;
          messages.push(`Weather: ${w.name}.`);
        }
        break;
      }
    }
  }
  return messages;
}

// 0 = deep night, 1 = full day. Smooth dawn/dusk ramps.
export function daylight(hour) {
  if (hour >= 7.5 && hour <= 17.5) return 1;
  if (hour >= 5.5 && hour < 7.5) return (hour - 5.5) / 2;
  if (hour > 17.5 && hour <= 19.5) return 1 - (hour - 17.5) / 2;
  return 0;
}
export const isNight = (hour) => daylight(hour) < 0.35;

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- save/load
export function serialize(state) {
  return JSON.stringify(state);
}

export function deserialize(json) {
  try {
    const parsed = JSON.parse(json);
    if (!parsed || parsed.version !== 1 || !parsed.player) return null;
    const fresh = newGame();
    // Merge over defaults so older saves keep working as content grows.
    return {
      ...fresh, ...parsed,
      player: { ...fresh.player, ...parsed.player },
      time: { ...fresh.time, ...parsed.time },
      stats: { ...fresh.stats, ...parsed.stats },
      factionRep: { ...fresh.factionRep, ...parsed.factionRep },
      flags: { ...fresh.flags, ...parsed.flags },
    };
  } catch {
    return null;
  }
}

export function saveTo(storage, state) {
  try { storage.setItem(SAVE_KEY, serialize(state)); return true; } catch { return false; }
}
export function loadFrom(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    return raw ? deserialize(raw) : null;
  } catch { return null; }
}

// Deterministic weather sequence helper for the verifier.
export function weatherSequence(seed, steps) {
  const rand = rng(seed);
  const state = newGame();
  const seen = new Set();
  for (let i = 0; i < steps; i++) {
    advanceTime(state, 60, rand);
    seen.add(state.time.weather);
  }
  return { seen: [...seen], day: state.time.day, hour: state.time.hour };
}

export { ITEMS, RECIPES, SKILLS };

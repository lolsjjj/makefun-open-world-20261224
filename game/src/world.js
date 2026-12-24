// Author: lolsjjj
// Lanternfall Vale — deterministic world generation: terrain, water, roads,
// settlements, trees, collectible placement, collision and A* route-finding.
// Pure logic (no DOM) so the verifier can prove the vale is traversable.

import { WORLD, REGIONS, SETTLEMENTS, LANDMARKS, COLLECTIBLE_KINDS } from './data.js';

export const TX = WORLD.tilesX;
export const TY = WORLD.tilesY;
export const TILE = WORLD.tile;

// Tile kinds.
export const T = {
  GRASS: 0, ROAD: 1, WATER: 2, SAND: 3, MOUNTAIN: 4, FOREST: 5,
  FIELD: 6, MARSH: 7, SNOW: 8, BRIDGE: 9, PLAZA: 10, ROCK: 11, SALT: 12,
};

// Deterministic RNG (mulberry32) + value noise, so every visit is the same vale.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x, y, seed) {
  let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function noise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, seed) {
  return noise(x, y, seed) * 0.55 + noise(x * 2.1, y * 2.1, seed + 7) * 0.3 +
    noise(x * 4.3, y * 4.3, seed + 13) * 0.15;
}

export function regionAt(tx, ty) {
  for (const r of REGIONS) {
    if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) return r;
  }
  return REGIONS[4];
}

const idx = (x, y) => y * TX + x;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < TX && y < TY;

// Roads connect every settlement to its neighbours: the visible route network.
export const ROAD_LINKS = [
  ['hearthollow', 'sunspill'], ['sunspill', 'thornwatch'], ['hearthollow', 'frostgate'],
  ['frostgate', 'citadel'], ['citadel', 'dunewatch'], ['dunewatch', 'thornwatch'],
  ['sunspill', 'citadel'], ['hearthollow', 'stilts'], ['stilts', 'saltwind'],
  ['thornwatch', 'saltwind'], ['sunspill', 'stilts'], ['sunspill', 'saltwind'],
  ['citadel', 'beacon'],
];

function carveRoad(tiles, x0, y0, x1, y1, rand) {
  // A gently wandering L-road: horizontal then vertical, with wobble.
  let x = x0, y = y0;
  const step = (nx, ny) => {
    x = nx; y = ny;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!inBounds(x + dx, y + dy)) continue;
      const i = idx(x + dx, y + dy);
      if (tiles[i] === T.WATER) tiles[i] = T.BRIDGE;
      else if (tiles[i] !== T.MOUNTAIN) tiles[i] = T.ROAD;
    }
  };
  let guard = 0;
  while (x !== x1 && guard++ < 600) {
    step(x + Math.sign(x1 - x), y + (rand() < 0.16 ? (rand() < 0.5 ? 1 : -1) : 0));
    y = Math.max(2, Math.min(TY - 3, y));
  }
  guard = 0;
  while (y !== y1 && guard++ < 600) {
    step(x + (rand() < 0.16 ? (rand() < 0.5 ? 1 : -1) : 0), y + Math.sign(y1 - y));
    x = Math.max(2, Math.min(TX - 3, x));
  }
  // Final approach to the exact destination.
  guard = 0;
  while ((x !== x1 || y !== y1) && guard++ < 200) {
    step(x + Math.sign(x1 - x), y + Math.sign(y1 - y));
  }
}

export function buildWorld(seed = 20261224) {
  const rand = rng(seed);
  const tiles = new Uint8Array(TX * TY);
  const shade = new Float32Array(TX * TY);

  for (let y = 0; y < TY; y++) {
    for (let x = 0; x < TX; x++) {
      const region = regionAt(x, y);
      const n = fbm(x / 14, y / 14, seed);
      const n2 = fbm(x / 5, y / 5, seed + 99);
      shade[idx(x, y)] = n2;
      let t = T.GRASS;
      switch (region.biome) {
        case 'snow':
          t = n > 0.78 ? T.MOUNTAIN : T.SNOW;
          if (y < 6 && n > 0.55) t = T.MOUNTAIN;
          break;
        case 'highland':
          t = n > 0.82 ? T.ROCK : T.GRASS;
          if (y < 5 && n > 0.6) t = T.MOUNTAIN;
          break;
        case 'desert':
          t = n > 0.85 ? T.ROCK : T.SAND;
          break;
        case 'forest':
          t = n > 0.52 ? T.FOREST : T.GRASS;
          break;
        case 'fields':
          t = (Math.floor(x / 6) + Math.floor(y / 6)) % 2 === 0 ? T.FIELD : T.GRASS;
          if (n > 0.8) t = T.FOREST;
          break;
        case 'thorn':
          t = n > 0.5 ? T.FOREST : T.GRASS;
          break;
        case 'marsh':
          t = n > 0.62 ? T.MARSH : T.GRASS;
          if (n > 0.8) t = T.WATER;
          break;
        case 'lake': {
          // Mistmere: a great ellipse of water with a marshy shore.
          const dx = (x - 96) / 26, dy = (y - 120) / 17;
          const d = dx * dx + dy * dy + (n - 0.5) * 0.35;
          t = d < 0.72 ? T.WATER : d < 0.95 ? T.MARSH : T.GRASS;
          break;
        }
        case 'coast': {
          t = n > 0.55 ? T.SAND : T.GRASS;
          if (x > 178 && n > 0.45) t = T.WATER; // the sea edge
          if (y > 128 && x > 134 && x < 152) t = T.SALT; // salt pans
          break;
        }
      }
      // A river runs from Frostpeak down through Emberwood to the fen.
      const riverX = 44 + Math.sin(y / 11) * 5 + Math.sin(y / 4.7) * 2;
      if (Math.abs(x - riverX) < 1.6 && y > 8 && y < 118) t = T.WATER;
      const river2X = 128 + Math.sin(y / 13 + 2) * 5;
      if (Math.abs(x - river2X) < 1.4 && y > 30 && y < 112) t = T.WATER;
      // World rim: mountains and deep water keep the vale a vale.
      if (x < 2 || y < 2 || x >= TX - 2 || y >= TY - 2) {
        t = region.biome === 'coast' || region.biome === 'lake' ? T.WATER : T.MOUNTAIN;
      }
      tiles[idx(x, y)] = t;
    }
  }

  // Settlement clearings and plazas.
  for (const s of SETTLEMENTS) {
    for (let dy = -9; dy <= 9; dy++) for (let dx = -11; dx <= 11; dx++) {
      const x = s.tx + dx, y = s.ty + dy;
      if (!inBounds(x, y)) continue;
      const d = Math.hypot(dx / 11, dy / 9);
      if (d < 1) tiles[idx(x, y)] = d < 0.45 ? T.PLAZA : T.GRASS;
    }
  }
  // Landmark clearings so every named place is reachable on foot.
  for (const l of LANDMARKS) {
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = l.tx + dx, y = l.ty + dy;
      if (!inBounds(x, y)) continue;
      const i = idx(x, y);
      if (tiles[i] === T.MOUNTAIN || tiles[i] === T.WATER || tiles[i] === T.ROCK) tiles[i] = T.GRASS;
    }
  }

  // The road network (bridges where roads cross water).
  const place = (id) => SETTLEMENTS.find((s) => s.id === id) || LANDMARKS.find((l) => l.id === id);
  for (const [a, b] of ROAD_LINKS) {
    const pa = place(a), pb = place(b);
    carveRoad(tiles, pa.tx, pa.ty, pb.tx, pb.ty, rand);
  }
  // Re-clear plazas over road ends.
  for (const s of SETTLEMENTS) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -5; dx <= 5; dx++) {
      const x = s.tx + dx, y = s.ty + dy;
      if (inBounds(x, y) && tiles[idx(x, y)] !== T.WATER) tiles[idx(x, y)] = T.PLAZA;
    }
  }

  // Buildings: 6-9 houses per settlement around the plaza, never on roads.
  const buildings = [];
  for (const s of SETTLEMENTS) {
    const spots = [
      [-8, -6], [-3, -7], [3, -7], [8, -6], [-8, 5], [-3, 6], [4, 6], [8, 5], [0, -8],
    ];
    spots.forEach(([dx, dy], i) => {
      if (i === 8 && rand() < 0.5) return;
      buildings.push({
        settlement: s.id, tx: s.tx + dx, ty: s.ty + dy,
        w: 3, h: 2.4, roof: s.roof, wall: s.wall,
        seed: rand(), tall: i === 1 || i === 6,
      });
    });
  }

  // Trees and props, scattered by biome, kept off roads/plazas/water.
  const trees = [];
  const props = [];
  for (let y = 2; y < TY - 2; y++) {
    for (let x = 2; x < TX - 2; x++) {
      const t = tiles[idx(x, y)];
      if (t === T.WATER || t === T.ROAD || t === T.PLAZA || t === T.BRIDGE || t === T.MOUNTAIN) continue;
      const region = regionAt(x, y);
      const density = { forest: 0.34, thorn: 0.3, snow: 0.2, highland: 0.14, fields: 0.05,
        marsh: 0.16, lake: 0.12, coast: 0.06, desert: 0.03 }[region.biome] ?? 0.1;
      const r = hash2(x, y, seed + 555);
      const nearSettlement = SETTLEMENTS.some((s) => Math.hypot(s.tx - x, s.ty - y) < 8);
      if (r < density && !nearSettlement) {
        trees.push({ tx: x + hash2(x, y, 1), ty: y + hash2(x, y, 2), region: region.id,
          s: 0.8 + hash2(x, y, 3) * 0.7, kind: region.biome });
      } else if (r > 0.985 && t !== T.SALT) {
        props.push({ tx: x, ty: y, kind: ['rock', 'flowers', 'mushrooms', 'grass-tuft'][Math.floor(r * 400) % 4],
          region: region.id, seed: r });
      }
    }
  }

  const world = { seed, tiles, shade, buildings, trees, props };
  world.collectibles = placeCollectibles(world, rand);
  world.shrines = SETTLEMENTS.map((s) => ({ id: s.id, name: `${s.name} Shrine`, tx: s.tx + 6, ty: s.ty - 4 }));
  world.carts = SETTLEMENTS.map((s, i) => ({
    id: `cart-${s.id}`, home: s.id, tx: s.tx - 6, ty: s.ty + 3, angle: i * 0.7, color: s.roof,
  }));
  return world;
}

export function tileAt(world, tx, ty) {
  if (!inBounds(tx, ty)) return T.MOUNTAIN;
  return world.tiles[idx(tx, ty)];
}

export function isWalkable(world, tx, ty) {
  const t = tileAt(world, tx, ty);
  return t !== T.WATER && t !== T.MOUNTAIN && t !== T.ROCK;
}

// Pixel-space collision: water/mountains/rocks block; buildings block as rects.
export function blockedAt(world, px, py, radius = 12) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = tx + dx, cy = ty + dy;
    if (isWalkable(world, cx, cy)) continue;
    const nx = Math.max(cx * TILE, Math.min(px, (cx + 1) * TILE));
    const ny = Math.max(cy * TILE, Math.min(py, (cy + 1) * TILE));
    if (Math.hypot(px - nx, py - ny) < radius) return true;
  }
  for (const b of world.buildings) {
    const bx = b.tx * TILE, by = b.ty * TILE, bw = b.w * TILE, bh = b.h * TILE;
    if (px > bx - radius && px < bx + bw + radius && py > by - radius && py < by + bh + radius) return true;
  }
  return false;
}

export function speedFactorAt(world, px, py) {
  const t = tileAt(world, Math.floor(px / TILE), Math.floor(py / TILE));
  if (t === T.MARSH) return 0.55;
  if (t === T.SAND || t === T.SNOW) return 0.82;
  if (t === T.ROAD || t === T.BRIDGE || t === T.PLAZA) return 1.18;
  if (t === T.FOREST) return 0.9;
  return 1;
}

// Collectibles: deterministic scatter on walkable land, spread across regions.
function placeCollectibles(world, rand) {
  const out = [];
  const used = new Set();
  const regionBias = {
    mote: null, relic: null, herb: ['thornwild', 'glowfen', 'emberwood'],
    lore: null, shard: ['glowfen', 'mistmere', 'ashen'], ore: ['frostpeak', 'crownspire', 'ashen'],
    bloom: ['ashen', 'crownspire'], salt: ['saltwind'], eel: ['glowfen', 'mistmere'],
    bread: ['sunspill', 'emberwood'],
  };
  for (const def of COLLECTIBLE_KINDS) {
    let placed = 0, guard = 0;
    while (placed < def.count && guard++ < 20000) {
      const tx = 3 + Math.floor(rand() * (TX - 6));
      const ty = 3 + Math.floor(rand() * (TY - 6));
      const key = `${tx},${ty}`;
      if (used.has(key)) continue;
      if (!isWalkable(world, tx, ty)) continue;
      const t = tileAt(world, tx, ty);
      if (t === T.ROAD || t === T.PLAZA || t === T.BRIDGE) continue;
      const region = regionAt(tx, ty);
      const bias = regionBias[def.kind];
      if (bias && !bias.includes(region.id) && rand() < 0.85) continue;
      if (SETTLEMENTS.some((s) => Math.hypot(s.tx - tx, s.ty - ty) < 6)) continue;
      if (world.buildings.some((b) => tx >= b.tx - 1 && tx <= b.tx + b.w && ty >= b.ty - 1 && ty <= b.ty + b.h)) continue;
      used.add(key);
      out.push({
        id: `${def.kind}-${placed}`, kind: def.kind, item: def.item,
        tx: tx + 0.5, ty: ty + 0.5, region: region.id, taken: false,
        phase: rand() * Math.PI * 2,
      });
      placed++;
    }
  }
  return out;
}

// A* over the tile grid (4-dir). Returns tile path or null. Used for the
// golden route line, NPC walks and the verifier's reachability proof.
export function findPath(world, sx, sy, gx, gy, maxNodes = 40000) {
  sx = Math.floor(sx); sy = Math.floor(sy); gx = Math.floor(gx); gy = Math.floor(gy);
  if (!inBounds(sx, sy) || !inBounds(gx, gy)) return null;
  if (!isWalkable(world, gx, gy)) {
    // Snap goal to nearest walkable tile.
    let best = null, bestD = 1e9;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      if (isWalkable(world, gx + dx, gy + dy)) {
        const d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = [gx + dx, gy + dy]; }
      }
    }
    if (!best) return null;
    [gx, gy] = best;
  }
  const open = new MinHeap();
  const came = new Map();
  const gScore = new Map([[idx(sx, sy), 0]]);
  const h = (x, y) => Math.abs(x - gx) + Math.abs(y - gy);
  open.push(idx(sx, sy), h(sx, sy));
  let nodes = 0;
  while (open.size) {
    const cur = open.pop();
    if (++nodes > maxNodes) return null;
    const cx = cur % TX, cy = Math.floor(cur / TX);
    if (cx === gx && cy === gy) {
      const path = [];
      let c = cur;
      while (c !== undefined) {
        path.push([c % TX, Math.floor(c / TX)]);
        c = came.get(c);
      }
      return path.reverse();
    }
    const g = gScore.get(cur);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!inBounds(nx, ny) || !isWalkable(world, nx, ny)) continue;
      const cost = tileAt(world, nx, ny) === T.ROAD || tileAt(world, nx, ny) === T.BRIDGE ? 0.6 : 1;
      const ng = g + cost;
      const ni = idx(nx, ny);
      if (ng < (gScore.get(ni) ?? Infinity)) {
        gScore.set(ni, ng);
        came.set(ni, cur);
        open.push(ni, ng + h(nx, ny));
      }
    }
  }
  return null;
}

class MinHeap {
  constructor() { this.keys = []; this.vals = []; }
  get size() { return this.keys.length; }
  push(key, val) {
    this.keys.push(key); this.vals.push(val);
    let i = this.keys.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.vals[p] <= this.vals[i]) break;
      [this.keys[p], this.keys[i]] = [this.keys[i], this.keys[p]];
      [this.vals[p], this.vals[i]] = [this.vals[i], this.vals[p]];
      i = p;
    }
  }
  pop() {
    const top = this.keys[0];
    const lk = this.keys.pop(), lv = this.vals.pop();
    if (this.keys.length) {
      this.keys[0] = lk; this.vals[0] = lv;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < this.keys.length && this.vals[l] < this.vals[m]) m = l;
        if (r < this.keys.length && this.vals[r] < this.vals[m]) m = r;
        if (m === i) break;
        [this.keys[m], this.keys[i]] = [this.keys[i], this.keys[m]];
        [this.vals[m], this.vals[i]] = [this.vals[i], this.vals[m]];
        i = m;
      }
    }
    return top;
  }
}

// Flood fill of walkable tiles from a start: the verifier's reachability set.
export function reachableSet(world, sx, sy) {
  const seen = new Uint8Array(TX * TY);
  const stack = [[Math.floor(sx), Math.floor(sy)]];
  seen[idx(stack[0][0], stack[0][1])] = 1;
  while (stack.length) {
    const [x, y] = stack.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny) || seen[idx(nx, ny)] || !isWalkable(world, nx, ny)) continue;
      seen[idx(nx, ny)] = 1;
      stack.push([nx, ny]);
    }
  }
  return seen;
}
export const tileIndex = idx;

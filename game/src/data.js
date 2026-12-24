// Author: lolsjjj
// Lanternfall Vale — all authored world content: regions, settlements, landmarks,
// villagers, quests, items, recipes, skills, beasts, factions and achievements.
// Pure data (no DOM), so the headless verifier can import it too.

export const WORLD = { tilesX: 192, tilesY: 144, tile: 40 };
export const TITLE = 'Lanternfall Vale';
export const TAGLINE =
  'Carry the last living light across a darkening vale: villagers gather to your lantern, gloom-beasts flee it, and only lamplight can wake the eight shrines.';

// ---------------------------------------------------------------- regions
// Eight themed regions in a 3x3 vale (the centre-south is the lake).
export const REGIONS = [
  { id: 'frostpeak', name: 'Frostpeak Pass', x: 0, y: 0, w: 64, h: 48, biome: 'snow',
    grass: ['#dfe9f2', '#d3e2ee', '#e9f1f8'], accent: '#9db8cc', tree: '#3d5a4c', treeTop: '#e8f2f8',
    blurb: 'A white stair of pines and old watch-stones. The wind here edits every footprint.' },
  { id: 'crownspire', name: 'Crownspire Heights', x: 64, y: 0, w: 64, h: 48, biome: 'highland',
    grass: ['#8fae6d', '#84a363', '#9bb87a'], accent: '#6d8a52', tree: '#4a6b3a', treeTop: '#5d8448',
    blurb: 'Terraced meadows under the great beacon spire, where the vale keeps its oldest flame.' },
  { id: 'ashen', name: 'Ashen Dunes', x: 128, y: 0, w: 64, h: 48, biome: 'desert',
    grass: ['#e3c491', '#dcb982', '#eccfa2'], accent: '#c4a06a', tree: '#7a8a4a', treeTop: '#93a55c',
    blurb: 'Grey-gold dunes over a buried road. Glass flowers ring when the heat rises.' },
  { id: 'emberwood', name: 'Emberwood', x: 0, y: 48, w: 64, h: 48, biome: 'forest',
    grass: ['#5d8a4e', '#548145', '#67955a'], accent: '#476f3c', tree: '#2f5a34', treeTop: '#c96f3a',
    blurb: 'Copper-leafed oaks that glow faintly at dusk, as if remembering a fire.' },
  { id: 'sunspill', name: 'Sunspill Fields', x: 64, y: 48, w: 64, h: 48, biome: 'fields',
    grass: ['#a8bf62', '#9db558', '#b3c971'], accent: '#d9b84a', tree: '#5a7a3c', treeTop: '#6f9448',
    blurb: 'Wheat, sunflowers and windmills — the vale’s breadbasket and its gossip exchange.' },
  { id: 'thornwild', name: 'Thornwild', x: 128, y: 48, w: 64, h: 48, biome: 'thorn',
    grass: ['#6b7a4a', '#616f42', '#758556'], accent: '#4c5a36', tree: '#3a4a2e', treeTop: '#55663c',
    blurb: 'A hedge-maze wilderness of blackthorn and abandoned toll towers.' },
  { id: 'glowfen', name: 'Glowfen Marsh', x: 0, y: 96, w: 64, h: 48, biome: 'marsh',
    grass: ['#4e7a63', '#466f59', '#57856d'], accent: '#7fd4c0', tree: '#33503f', treeTop: '#4a7a5c',
    blurb: 'Bioluminescent reeds and stilt houses. The fen lights its own way, mostly.' },
  { id: 'mistmere', name: 'Mistmere Lake', x: 64, y: 96, w: 64, h: 48, biome: 'lake',
    grass: ['#7aa06b', '#6f9462', '#85ab76'], accent: '#5d8a74', tree: '#456b44', treeTop: '#58824f',
    blurb: 'A mirror lake that keeps the morning mist until noon and secrets longer.' },
  { id: 'saltwind', name: 'Saltwind Coast', x: 128, y: 96, w: 64, h: 48, biome: 'coast',
    grass: ['#c9bd8f', '#bfb283', '#d4c89c'], accent: '#8fb8b0', tree: '#5d7a52', treeTop: '#71915f',
    blurb: 'Salt pans, gull cliffs and the little port that trades with nobody-knows-where.' },
];

// ------------------------------------------------------------ settlements
// Eight settlements, each with a shrine (fast travel once lit) and a windcart.
export const SETTLEMENTS = [
  { id: 'hearthollow', name: 'Hearthollow', region: 'emberwood', tx: 30, ty: 72, faction: 'hearth',
    roof: '#a84a32', wall: '#e8d9b8', blurb: 'Lantern-makers’ village under the copper oaks.' },
  { id: 'sunspill', name: 'Sunspill Farmstead', region: 'sunspill', tx: 96, ty: 70, faction: 'hearth',
    roof: '#c98a2e', wall: '#f0e2c0', blurb: 'Windmills, wheat and the vale’s best bread.' },
  { id: 'frostgate', name: 'Frostgate', region: 'frostpeak', tx: 32, ty: 26, faction: 'wardens',
    roof: '#4a6a8a', wall: '#d8e2ea', blurb: 'A stone gate-town guarding the high pass.' },
  { id: 'citadel', name: 'Crownspire Citadel', region: 'crownspire', tx: 96, ty: 24, faction: 'wardens',
    roof: '#6a4a8a', wall: '#e6ddcf', blurb: 'Seat of the Beacon Wardens, beneath the spire.' },
  { id: 'dunewatch', name: 'Dunewatch', region: 'ashen', tx: 160, ty: 26, faction: 'tidebound',
    roof: '#b87a3a', wall: '#ecd9ae', blurb: 'Caravan post among the glass flowers.' },
  { id: 'thornwatch', name: 'Thornwatch', region: 'thornwild', tx: 160, ty: 72, faction: 'wardens',
    roof: '#4e5e3a', wall: '#ddd2b4', blurb: 'Toll-keepers turned hedge-wardens.' },
  { id: 'stilts', name: 'Glowfen Stilts', region: 'glowfen', tx: 30, ty: 118, faction: 'tidebound',
    roof: '#3a7a6e', wall: '#d9e4c8', blurb: 'Stilt houses over glowing water.' },
  { id: 'saltwind', name: 'Saltwind Port', region: 'saltwind', tx: 160, ty: 118, faction: 'tidebound',
    roof: '#3a6a9a', wall: '#ece4d2', blurb: 'Salt, sails and stories from over the water.' },
];

// -------------------------------------------------------------- landmarks
export const LANDMARKS = [
  { id: 'beacon', name: 'Crownspire Beacon', tx: 96, ty: 10, kind: 'spire',
    desc: 'The great beacon. Dark for nine years. Your lantern remembers it.' },
  { id: 'elder-oak', name: 'The Elder Oak', tx: 14, ty: 58, kind: 'oak',
    desc: 'A copper oak older than the vale’s roads. Motes nest in its crown.' },
  { id: 'watch-stones', name: 'Frostpeak Watch-Stones', tx: 48, ty: 12, kind: 'stones',
    desc: 'Five standing stones that hum when a storm is coming.' },
  { id: 'glass-garden', name: 'Glass Flower Garden', tx: 176, ty: 12, kind: 'garden',
    desc: 'Flowers of spun glass that ring at noon.' },
  { id: 'buried-road', name: 'The Buried Road', tx: 140, ty: 38, kind: 'ruin',
    desc: 'Paving stones of a road the dunes are slowly eating.' },
  { id: 'windmill-row', name: 'Windmill Row', tx: 78, ty: 58, kind: 'windmill',
    desc: 'Four windmills that argue with the wind in turns.' },
  { id: 'sunflower-sea', name: 'Sunflower Sea', tx: 112, ty: 84, kind: 'garden',
    desc: 'Ten thousand sunflowers, all facing the beacon at dawn.' },
  { id: 'toll-tower', name: 'Old Toll Tower', tx: 142, ty: 58, kind: 'tower',
    desc: 'Nobody collects the toll anymore. The bell still rings itself, sometimes.' },
  { id: 'hedge-heart', name: 'Heart of the Hedge', tx: 178, ty: 88, kind: 'oak',
    desc: 'The thorn hedge’s oldest knot, hung with travellers’ ribbons.' },
  { id: 'fen-lanterns', name: 'Fen Lantern Field', tx: 14, ty: 132, kind: 'garden',
    desc: 'Reeds that bloom with light after rain.' },
  { id: 'drowned-chapel', name: 'Drowned Chapel', tx: 84, ty: 132, kind: 'ruin',
    desc: 'A chapel the lake borrowed. Its bell is under the water.' },
  { id: 'mirror-pier', name: 'Mirror Pier', tx: 108, ty: 108, kind: 'pier',
    desc: 'The pier where the mist comes ashore like a slow tide.' },
  { id: 'gull-cliffs', name: 'Gull Cliffs', tx: 182, ty: 108, kind: 'cliff',
    desc: 'White cliffs loud with gulls and salt wind.' },
  { id: 'salt-pans', name: 'The Salt Pans', tx: 142, ty: 132, kind: 'pans',
    desc: 'Mirror-flat pans that turn pink at sunset.' },
];

// ---------------------------------------------------------------- factions
export const FACTIONS = [
  { id: 'hearth', name: 'Hearthkeepers', color: '#e08a3a',
    desc: 'Lantern-makers, farmers and innkeepers who keep the vale fed and lit.' },
  { id: 'wardens', name: 'Beacon Wardens', color: '#7a6ad4',
    desc: 'Guards of the pass, the hedge and the dark beacon.' },
  { id: 'tidebound', name: 'Tidebound', color: '#3aa8a0',
    desc: 'Fen-folk, caravaners and sailors who trust water more than roads.' },
];

// -------------------------------------------------------------------- NPCs
// 24 named villagers, three per settlement, each with a daily schedule
// (home -> work -> market -> home), dialogue, and a line for when your
// lantern-light reaches them after dark.
const npc = (id, name, role, home, color, lines, lanternLine, extra = {}) =>
  ({ id, name, role, home, color, lines, lanternLine, ...extra });

export const NPCS = [
  npc('maren', 'Elder Maren', 'Lantern-keeper of Hearthollow', 'hearthollow', '#c96f3a', [
    'You carry it well. The last living light, and it chose your hand.',
    'Nine years the beacon has been dark, and the gloom grows bold. Walk the shrines, child.',
    'Villagers will gather to your light at night. Beasts will not. That is the whole law of it.',
  ], 'Ah — there it is. Stand a moment. Let an old woman remember daylight.', { questGiver: true }),
  npc('tomas', 'Tomas Reed', 'Glassblower', 'hearthollow', '#7a9a5a', [
    'I blow the lantern glass. Yours is older than my grandfather’s grandfather.',
    'Mind the gloom-hounds after dark. They hate your light, but hunger makes fools of us all.',
    'Bring me fen-glass shards and I’ll make you something that sings.',
  ], 'That glow through good glass… best work I never made.', { shop: 'glass' }),
  npc('pip', 'Pip Alder', 'Mote-catcher, age nine', 'hearthollow', '#e0b84a', [
    'I caught eleven motes once! Then I let them go. They looked bored.',
    'The Elder Oak has the fattest motes. Don’t tell Maren I climb it.',
    'When you light the beacon, will the stars get jealous?',
  ], 'Whoa. Your lantern makes my shadow do tricks!'),
  npc('bram', 'Bram Solace', 'Miller of Sunspill', 'sunspill', '#c98a2e', [
    'Wheat’s high, wind’s kind, gloom’s at the field’s edge. Two out of three.',
    'The windmills turn slower every year. Something is drinking the wind.',
    'Bread for the road? First loaf’s free for lantern-bearers.',
  ], 'Light like that on the wheat… looks like noon decided to visit.', { shop: 'food' }),
  npc('sella', 'Sella Vane', 'Sunflower keeper', 'sunspill', '#d9b84a', [
    'Every sunflower faces the beacon at dawn. Even in the dark years. Especially then.',
    'I count them. Ten thousand, give or take a bee.',
    'If you pass the Sunflower Sea, walk slowly. It notices.',
  ], 'See? They’re turning toward you. Toward the light.'),
  npc('oddo', 'Oddo Fenwick', 'Cartwright', 'sunspill', '#8a6a4a', [
    'Windcarts! Sail, wheels, and a lantern bracket. Faster than walking, prouder than a horse.',
    'Press E by a cart and she’s yours. Mind the thorn hedges, they bite paint.',
    'A cart’s headlight scares beasts twice as far. Science. Probably.',
  ], 'That bracket I fitted holds her steady, eh? Good light deserves good iron.', { shop: 'cart' }),
  npc('ysolde', 'Captain Ysolde', 'Warden of Frostgate', 'frostgate', '#4a6a8a', [
    'The pass is open, the stones are humming, and something nests in the snowfields.',
    'Wardens hold three gates: frost, thorn and crown. We are spread thin as first ice.',
    'Clear the snow-wraiths and Frostgate will remember it.',
  ], 'A light on the pass again. My watch just got easier.', { questGiver: true }),
  npc('fenwick', 'Old Fenwick', 'Stone-listener', 'frostgate', '#9db8cc', [
    'The watch-stones hum before storms. Today they hum a tune I don’t know.',
    'I’ve listened forty years. The mountain is polite, mostly.',
    'Snow-wraiths fear lamplight. Everything honest does, a little.',
  ], 'The stones went quiet when you came. Listening to you, I think.'),
  npc('halla', 'Halla Bright', 'Innkeeper, The Warm Gate', 'frostgate', '#b85a6a', [
    'Soup, beds, and gossip — in that order of reliability.',
    'Travellers say the dunes sing now. Glass flowers, my foot.',
    'Rest here and the morning will find you mended.',
  ], 'Come in, come in — your light makes the whole inn look richer.', { shop: 'food' }),
  npc('corvin', 'Warden Corvin', 'Keeper of the Dark Beacon', 'citadel', '#6a4a8a', [
    'I keep a beacon that does not burn. It is a strange profession.',
    'Bring living light up the spire and I will ring the bell myself.',
    'The citadel’s shrine first. Then the climb. The gloom will object.',
  ], 'Nine years I’ve waited to see that flame on my stairs.', { questGiver: true }),
  npc('mira', 'Mira Quill', 'Vale chronicler', 'citadel', '#7a6ad4', [
    'I write the vale’s chronicle. This year’s chapter is mostly weather and worry.',
    'Lore-stones remember what people forget. Read every one you find.',
    'A lantern-bearer, eight shrines, one beacon. It writes itself, almost.',
  ], 'Hold still — I must describe this light exactly. “Like bottled morning.”'),
  npc('dain', 'Dain Copper', 'Citadel smith', 'citadel', '#a86a3a', [
    'I shoe windcarts and mend warden mail. Bring ore, I’ll make you shine.',
    'A better blade? Craft one. The forge here is yours, lantern-bearer.',
    'Gloom-beasts hate iron almost as much as light. Almost.',
  ], 'That flame would temper steel nicely. Don’t tell the forge I said so.', { shop: 'smith' }),
  npc('zahir', 'Zahir of the Dunes', 'Caravan master', 'dunewatch', '#b87a3a', [
    'The buried road still runs under the sand. My camels know it by heart.',
    'Glass flowers ring at noon. At midnight, something else answers.',
    'Dunewatch trades in salt, glass and directions. Directions are free.',
  ], 'A light in the dunes is a promise. Travellers steer by you tonight.', { shop: 'glass' }),
  npc('noor', 'Noor Glass', 'Glass-flower gardener', 'dunewatch', '#e0c88a', [
    'I tend flowers that would cut you if they loved you less.',
    'Pick a glass bloom at dawn and it keeps its chime forever.',
    'The garden is east. Walk soft, listen hard.',
  ], 'Your light through the glass garden… the whole dune is ringing.'),
  npc('tam', 'Tam Buried', 'Road-digger', 'dunewatch', '#c4a06a', [
    'I dig the old road out, the dune puts it back. We have an understanding.',
    'Found a toll bell last spring. Thornwatch says it isn’t theirs. Liars.',
    'Relics under the sand, friend. The past is just shallow here.',
  ], 'Digging by lantern-light. The road looks almost new.'),
  npc('rhea', 'Rhea Thorn', 'Hedge-warden', 'thornwatch', '#4e5e3a', [
    'The hedge grows toward darkness. Lately it grows fast.',
    'Thorn-sprites nest in the deep hedge. Prune them, would you?',
    'Ribbons on the Hedge Heart are travellers’ promises. Add yours someday.',
  ], 'The hedge leaned back from your light. I saw it. I’ll swear it.', { questGiver: true }),
  npc('coll', 'Coll Tolliver', 'Former toll-keeper', 'thornwatch', '#8a7a5a', [
    'I collected tolls for thirty years. Now I collect stories. Better rates.',
    'The old tower bell rings itself. I pretend not to hear. It pretends back.',
    'Roads are just habits the land agrees to.',
  ], 'No toll for lantern-bearers. House rules. My house, my rules.'),
  npc('wren', 'Wren Halloway', 'Herb-witch', 'thornwatch', '#6a9a6a', [
    'Thornwild herbs cure everything except curiosity.',
    'Bring me moonmint and I’ll brew you a tonic that glows politely.',
    'Beasts fear your light, but herbs love it. Gather at dusk.',
  ], 'Moonmint opens for lamplight. Look — it thinks you’re the moon.', { shop: 'herbs' }),
  npc('ilsa', 'Ilsa Glow', 'Fen-lighter', 'stilts', '#3a7a6e', [
    'I light the fen paths. The reeds help. The mist undoes. We manage.',
    'Our shrine sleeps under reed-light. Wake it with living flame.',
    'Glowfen motes are the fattest in the vale. Pip would faint.',
  ], 'Two lights on the water. The fen approves of you.', { questGiver: true }),
  npc('moss', 'Moss Underhill', 'Eel-fisher', 'stilts', '#5a8a72', [
    'Eels glow before rain. Tonight they’re practically lanterns.',
    'The drowned chapel bell rings under water when the lake is calm.',
    'Mind the deep marsh. It’s slow going and the leeches gossip.',
  ], 'Fish are rising to your light. Even the eels are curious.'),
  npc('tilla', 'Tilla Reed', 'Stilt-builder', 'stilts', '#7fd4c0', [
    'Every house here stands on legs because the fen has moods.',
    'I built the shrine platform. Solid as a promise, mostly.',
    'Windcarts don’t swim. Remember that before the marsh remembers you.',
  ], 'Your light on the water doubles itself. Pretty trick.'),
  npc('marisol', 'Captain Marisol', 'Saltwind harbourmaster', 'saltwind', '#3a6a9a', [
    'Ships come from over the water. Where exactly is above my pay and below my curiosity.',
    'Salt pans pink at sunset, gulls loud at dawn, gloom polite at neither.',
    'Light our shrine and every sailor in the vale will toast you.',
  ], 'A harbour light again! The gulls are scandalised.', { questGiver: true }),
  npc('joram', 'Joram Salt', 'Salt-pan keeper', 'saltwind', '#d4c89c', [
    'Salt is just the sea, remembering itself slowly.',
    'The pans mirror the sky. Best sunsets in the vale, twice over.',
    'Bring me a relic from the pans and I’ll trade fair.',
  ], 'Lamplight on the salt pans. Looks like the stars fell in.'),
  npc('petra', 'Petra Gull', 'Cliff-climber', 'saltwind', '#8fb8b0', [
    'I climb the gull cliffs for eggs and opinions. Both are loud.',
    'From the top you can see the beacon. Dark, but you can see it.',
    'Relics wash up under the cliffs after storms.',
  ], 'Saw your light from the cliff top. The whole coast saw it.'),
];

// ------------------------------------------------------------------- items
export const ITEMS = [
  { id: 'mote', name: 'Lantern Mote', glyph: '✦', color: '#ffd76a', value: 3,
    desc: 'A spark of living light, warm as a held hand.' },
  { id: 'relic', name: 'Vale Relic', glyph: '◆', color: '#c9a2ff', value: 25,
    desc: 'A carved token from before the dark years.' },
  { id: 'herb', name: 'Moonmint', glyph: '❧', color: '#7fe0a8', value: 4,
    desc: 'Glowing mint that opens for lamplight.' },
  { id: 'lore', name: 'Lore-Stone Rubbing', glyph: '▤', color: '#a8c8e8', value: 8,
    desc: 'A rubbing of carved words. Mira pays well for these.' },
  { id: 'bread', name: 'Sunspill Loaf', glyph: '◍', color: '#e0b84a', value: 6, heal: 35,
    desc: 'Restores 35 health. Tastes like noon.' },
  { id: 'tonic', name: 'Glow Tonic', glyph: '⚗', color: '#7fd4c0', value: 14, heal: 70,
    desc: 'Restores 70 health and glows politely.' },
  { id: 'feast', name: 'Warden’s Feast', glyph: '♨', color: '#e08a5a', value: 30, heal: 140,
    desc: 'Restores 140 health. Soup, bread, courage.' },
  { id: 'shard', name: 'Fen-Glass Shard', glyph: '◇', color: '#a8e8dd', value: 9,
    desc: 'Glass the fen made from lightning and patience.' },
  { id: 'ore', name: 'Copper Ore', glyph: '⬣', color: '#d48a4a', value: 11,
    desc: 'Good citadel copper, green at the edges.' },
  { id: 'bloom', name: 'Glass Bloom', glyph: '❀', color: '#f2d8ff', value: 18,
    desc: 'A glass flower that chimes when held to the light.' },
  { id: 'salt', name: 'Pink Salt', glyph: '✧', color: '#f2b8c8', value: 7,
    desc: 'Sunset-pink salt from the pans.' },
  { id: 'eel', name: 'Glow Eel', glyph: '∿', color: '#8ae8c8', value: 10, heal: 25,
    desc: 'Restores 25 health. Still faintly luminous.' },
  { id: 'charm', name: 'Mote Charm', glyph: '☼', color: '#ffd76a', value: 40, gear: 'lantern',
    desc: 'Lantern gear: +35% light radius. Beasts keep further off.' },
  { id: 'blade', name: 'Dawnblade', glyph: '†', color: '#ffe9a8', value: 60, gear: 'blade',
    desc: 'Weapon: +6 damage. Edged with morning.' },
  { id: 'cloak', name: 'Hearth Cloak', glyph: '♜', color: '#e08a3a', value: 45, gear: 'cloak',
    desc: 'Armour: -25% damage taken. Smells of woodsmoke.' },
  { id: 'boots', name: 'Tidebound Boots', glyph: '♞', color: '#3aa8a0', value: 38, gear: 'boots',
    desc: 'Boots: +18% move speed, marsh no longer slows you.' },
  { id: 'lens', name: 'Beacon Lens', glyph: '◎', color: '#c9a2ff', value: 55, gear: 'lantern2',
    desc: 'Lantern gear: +60% light radius, shrines wake faster.' },
  { id: 'heart', name: 'Ember Heart', glyph: '♥', color: '#ff9a5a', value: 80,
    desc: 'The Elder Oak’s gift. Warm. Faintly beating.' },
];

// ----------------------------------------------------------------- recipes
export const RECIPES = [
  { id: 'r-tonic', name: 'Brew Glow Tonic', out: 'tonic', needs: { herb: 2, mote: 1 },
    desc: 'Moonmint steeped in mote-light.' },
  { id: 'r-feast', name: 'Cook Warden’s Feast', out: 'feast', needs: { bread: 1, eel: 1, salt: 1 },
    desc: 'A meal worth defending a gate for.' },
  { id: 'r-charm', name: 'Bind Mote Charm', out: 'charm', needs: { mote: 5, shard: 2 },
    desc: 'Five motes in fen-glass. Your light grows.' },
  { id: 'r-blade', name: 'Forge Dawnblade', out: 'blade', needs: { ore: 3, mote: 2 },
    desc: 'Copper quenched in living light.' },
  { id: 'r-cloak', name: 'Weave Hearth Cloak', out: 'cloak', needs: { herb: 3, salt: 1 },
    desc: 'Hearthkeepers’ weave, thorn-proof and kind.' },
  { id: 'r-boots', name: 'Stitch Tidebound Boots', out: 'boots', needs: { shard: 2, herb: 2 },
    desc: 'Fen-glass soles. The marsh lets you pass.' },
  { id: 'r-lens', name: 'Grind Beacon Lens', out: 'lens', needs: { shard: 4, bloom: 1, mote: 3 },
    desc: 'A lens that remembers the beacon’s shape.' },
  { id: 'r-bread', name: 'Bake Sunspill Loaf', out: 'bread', needs: { herb: 1 },
    desc: 'Field bread with a whisper of moonmint.' },
  { id: 'r-salt', name: 'Cure Glow Eel', out: 'eel', needs: { salt: 1 },
    desc: 'Salt-cured eel, keeps for weeks.' },
  { id: 'r-heart', name: 'Kindle Ember Heart', out: 'heart', needs: { mote: 8, relic: 1 },
    desc: 'Eight motes and a relic, kindled together.' },
];

// ------------------------------------------------------------------ skills
export const SKILLS = [
  { id: 'bright', tree: 'Lantern', name: 'Brightening', max: 3, desc: '+20% lantern radius per rank.' },
  { id: 'gather', tree: 'Lantern', name: 'Mote Shepherd', max: 3, desc: 'Collectibles grant bonus gold and XP.' },
  { id: 'wake', tree: 'Lantern', name: 'Shrine-Waker', max: 2, desc: 'Shrines wake instantly; fast travel heals.' },
  { id: 'edge', tree: 'Blade', name: 'Keen Edge', max: 3, desc: '+3 melee damage per rank.' },
  { id: 'ward', tree: 'Blade', name: 'Lamplight Ward', max: 3, desc: '-12% damage taken per rank.' },
  { id: 'fury', tree: 'Blade', name: 'Dawn Fury', max: 2, desc: 'Kills restore health and lantern flare.' },
  { id: 'stride', tree: 'Road', name: 'Long Stride', max: 3, desc: '+8% move speed per rank.' },
  { id: 'cart', tree: 'Road', name: 'Windcart Ace', max: 2, desc: 'Windcarts are faster and turn sharper.' },
  { id: 'tongue', tree: 'Road', name: 'Silver Tongue', max: 2, desc: '+25% quest gold; villagers share more.' },
];

// ------------------------------------------------------------- achievements
export const ACHIEVEMENTS = [
  { id: 'first-light', name: 'First Light', desc: 'Light your first shrine.' },
  { id: 'eight-shrines', name: 'Eightfold Dawn', desc: 'Light all eight shrines.' },
  { id: 'beacon', name: 'The Beacon Burns', desc: 'Relight the Crownspire Beacon.' },
  { id: 'motes-10', name: 'Mote Shepherd', desc: 'Gather 10 lantern motes.' },
  { id: 'motes-24', name: 'Constellation', desc: 'Gather all 24 lantern motes.' },
  { id: 'relics-12', name: 'Relic Hunter', desc: 'Recover all 12 vale relics.' },
  { id: 'lore-12', name: 'Stone Reader', desc: 'Read all 12 lore-stones.' },
  { id: 'herbs-12', name: 'Moonmint Harvest', desc: 'Gather all 12 moonmint sprigs.' },
  { id: 'slayer-10', name: 'Gloom’s Bane', desc: 'Defeat 10 gloom-beasts.' },
  { id: 'slayer-50', name: 'Night Watch', desc: 'Defeat 50 gloom-beasts.' },
  { id: 'quests-10', name: 'Vale’s Friend', desc: 'Complete 10 quests.' },
  { id: 'quests-all', name: 'Every Errand', desc: 'Complete all 18 quests.' },
  { id: 'regions-8', name: 'Vale Walker', desc: 'Visit all 9 regions.' },
  { id: 'landmarks-14', name: 'Landmark Pilgrim', desc: 'Discover all 14 landmarks.' },
  { id: 'crafter', name: 'Maker of Things', desc: 'Craft 5 items.' },
  { id: 'driver', name: 'Windcart Ace', desc: 'Drive a windcart 2,000 paces.' },
];

// ------------------------------------------------------------------ beasts
export const BEASTS = [
  { id: 'gloom-hound', name: 'Gloom-Hound', hp: 30, dmg: 8, speed: 2.6, xp: 14, gold: 4,
    color: '#3a3450', eye: '#ff5a6a', regions: ['emberwood', 'sunspill', 'thornwild'],
    desc: 'A dog-shaped absence with red eyes. Fears lamplight.' },
  { id: 'thorn-sprite', name: 'Thorn-Sprite', hp: 22, dmg: 6, speed: 3.1, xp: 12, gold: 5,
    color: '#2e4a2e', eye: '#b8ff7a', regions: ['thornwild', 'emberwood'],
    desc: 'A knot of living hedge that throws thorns.' },
  { id: 'snow-wraith', name: 'Snow-Wraith', hp: 44, dmg: 12, speed: 2.2, xp: 22, gold: 8,
    color: '#c8d8e8', eye: '#6ad4ff', regions: ['frostpeak', 'crownspire'],
    desc: 'A tall figure of driven snow. Melts a little in lamplight.' },
  { id: 'dune-stalker', name: 'Dune-Stalker', hp: 38, dmg: 11, speed: 3.4, xp: 20, gold: 9,
    color: '#a8845a', eye: '#ffb84a', regions: ['ashen', 'saltwind'],
    desc: 'It swims the sand and surfaces at ankles.' },
  { id: 'fen-lurker', name: 'Fen-Lurker', hp: 48, dmg: 13, speed: 2.0, xp: 24, gold: 10,
    color: '#2e5a4e', eye: '#7fffd4', regions: ['glowfen', 'mistmere'],
    desc: 'Reeds, teeth, and patience. Mostly teeth.' },
  { id: 'gloom-knight', name: 'Gloom-Knight', hp: 90, dmg: 18, speed: 2.4, xp: 45, gold: 22,
    color: '#262238', eye: '#c9a2ff', regions: ['crownspire', 'thornwild'],
    desc: 'Armour the gloom learned to wear. The beacon’s old guard, turned.' },
];

// ------------------------------------------------------------------ quests
// 18 quests: a 6-chapter main chain plus 12 side errands across the vale.
// Objective types: talk / collect / kill / reach / light / craft / deliver.
export const QUESTS = [
  { id: 'm1', main: true, chapter: 1, title: 'The Last Living Light', giver: 'maren',
    desc: 'Elder Maren has waited nine years for a lantern-bearer. Hear her out.',
    objectives: [{ type: 'talk', target: 'maren', count: 1, label: 'Speak with Elder Maren in Hearthollow' }],
    reward: { xp: 30, gold: 10, item: 'bread' }, faction: 'hearth',
    complete: '“Then it begins. The vale has missed its light.”' },
  { id: 'm2', main: true, chapter: 2, title: 'Gather the Sparks', giver: 'maren',
    desc: 'Your lantern is hungry. Gather lantern motes from the wilds to feed its flame.',
    objectives: [{ type: 'collect', target: 'mote', count: 5, label: 'Gather lantern motes' }],
    reward: { xp: 50, gold: 15 }, faction: 'hearth',
    complete: 'The flame stands taller. Somewhere, a shrine stirs in its sleep.' },
  { id: 'm3', main: true, chapter: 3, title: 'Wake the Fen Shrine', giver: 'ilsa',
    desc: 'South in Glowfen, a shrine sleeps under reed-light. Only living flame can wake it.',
    objectives: [
      { type: 'reach', target: 'stilts', count: 1, label: 'Reach Glowfen Stilts' },
      { type: 'light', target: 'stilts', count: 1, label: 'Light the Glowfen shrine (E)' },
    ],
    reward: { xp: 80, gold: 25, item: 'tonic' }, faction: 'tidebound',
    complete: 'Reed-light answers lantern-light. The fen is yours to cross by shrine-road now.' },
  { id: 'm4', main: true, chapter: 4, title: 'The Gloom Objects', giver: 'ysolde',
    desc: 'The gloom has noticed you. Thin its beasts wherever they hunt.',
    objectives: [{ type: 'kill', target: 'any', count: 5, label: 'Defeat gloom-beasts' }],
    reward: { xp: 110, gold: 35, item: 'ore' }, faction: 'wardens',
    complete: 'The dark keeps a little more distance tonight.' },
  { id: 'm5', main: true, chapter: 5, title: 'Carry the Flame North', giver: 'corvin',
    desc: 'Warden Corvin waits at the citadel. Carry living light to Crownspire Heights.',
    objectives: [
      { type: 'reach', target: 'citadel', count: 1, label: 'Reach Crownspire Citadel' },
      { type: 'talk', target: 'corvin', count: 1, label: 'Speak with Warden Corvin' },
    ],
    reward: { xp: 140, gold: 45, item: 'shard' }, faction: 'wardens',
    complete: '“Nine years,” Corvin says. “Nine years, and you walk in with morning in your hand.”' },
  { id: 'm6', main: true, chapter: 6, title: 'Relight the Beacon', giver: 'corvin',
    desc: 'Climb to the Crownspire Beacon and give the vale its dawn back.',
    objectives: [
      { type: 'reach', target: 'beacon', count: 1, label: 'Reach the Crownspire Beacon' },
      { type: 'light', target: 'beacon', count: 1, label: 'Relight the beacon (E)' },
    ],
    reward: { xp: 300, gold: 150, item: 'heart' }, faction: 'wardens',
    complete: 'The beacon burns. Sunflowers turn. Somewhere below, a whole vale exhales.' },

  { id: 's-glass', main: false, title: 'Glass That Sings', giver: 'tomas',
    desc: 'Tomas wants fen-glass shards for a lantern that hums in harmony.',
    objectives: [{ type: 'collect', target: 'shard', count: 3, label: 'Collect fen-glass shards' }],
    reward: { xp: 45, gold: 30 }, faction: 'hearth',
    complete: 'Tomas holds a shard to your light. It rings, very softly, in tune.' },
  { id: 's-wheat', main: false, title: 'Bread for the Road', giver: 'bram',
    desc: 'Bram’s first loaf is free; the second costs a favour. Deliver bread to Frostgate.',
    objectives: [
      { type: 'collect', target: 'bread', count: 1, label: 'Take a Sunspill loaf' },
      { type: 'deliver', target: 'halla', item: 'bread', count: 1, label: 'Deliver the loaf to Halla at Frostgate' },
    ],
    reward: { xp: 55, gold: 28 }, faction: 'hearth',
    complete: 'Halla trades you soup and the warmest corner of the inn.' },
  { id: 's-wraiths', main: false, title: 'Quiet the Snowfields', giver: 'ysolde',
    desc: 'Snow-wraiths nest above Frostgate. Captain Ysolde wants the pass quiet.',
    objectives: [{ type: 'kill', target: 'snow-wraith', count: 3, label: 'Defeat snow-wraiths' }],
    reward: { xp: 90, gold: 55, item: 'cloak' }, faction: 'wardens',
    complete: '“The pass breathes again,” Ysolde says. “So do I.”' },
  { id: 's-chronicle', main: false, title: 'What the Stones Remember', giver: 'mira',
    desc: 'Mira’s chronicle has gaps only lore-stones can fill.',
    objectives: [{ type: 'collect', target: 'lore', count: 4, label: 'Read lore-stones' }],
    reward: { xp: 70, gold: 48 }, faction: 'wardens',
    complete: 'Mira writes for an hour without looking up. “This changes chapter nine.”' },
  { id: 's-forge', main: false, title: 'Copper for the Forge', giver: 'dain',
    desc: 'Dain needs copper ore to mend warden mail before winter.',
    objectives: [{ type: 'collect', target: 'ore', count: 3, label: 'Collect copper ore' }],
    reward: { xp: 60, gold: 40, item: 'blade' }, faction: 'wardens',
    complete: 'Dain grins through his beard. “Now we’re in business.”' },
  { id: 's-blooms', main: false, title: 'A Chime for Noor', giver: 'noor',
    desc: 'Noor tends glass flowers but has never held a perfect bloom at dawn.',
    objectives: [{ type: 'collect', target: 'bloom', count: 2, label: 'Gather glass blooms' }],
    reward: { xp: 65, gold: 52 }, faction: 'tidebound',
    complete: 'The blooms chime against each other. Noor laughs like a girl.' },
  { id: 's-road', main: false, title: 'The Buried Road', giver: 'tam',
    desc: 'Tam swears the buried road hides relics. Prove him right.',
    objectives: [
      { type: 'reach', target: 'buried-road', count: 1, label: 'Find the Buried Road' },
      { type: 'collect', target: 'relic', count: 2, label: 'Recover vale relics' },
    ],
    reward: { xp: 75, gold: 60 }, faction: 'tidebound',
    complete: 'Tam turns a relic in the light. “Told you. Shallow past.”' },
  { id: 's-hedge', main: false, title: 'Prune the Hedge', giver: 'rhea',
    desc: 'Thorn-sprites are strangling the hedge paths. Rhea wants them pruned.',
    objectives: [{ type: 'kill', target: 'thorn-sprite', count: 4, label: 'Defeat thorn-sprites' }],
    reward: { xp: 85, gold: 50, item: 'boots' }, faction: 'wardens',
    complete: 'The hedge paths open like a held breath released.' },
  { id: 's-moonmint', main: false, title: 'Moonmint at Dusk', giver: 'wren',
    desc: 'Wren brews by moonmint and stubbornness. She is short on moonmint.',
    objectives: [{ type: 'collect', target: 'herb', count: 4, label: 'Gather moonmint' }],
    reward: { xp: 55, gold: 38, item: 'tonic' }, faction: 'hearth',
    complete: 'Wren’s tonic glows politely. So does Wren, a little.' },
  { id: 's-eels', main: false, title: 'Eels Before Rain', giver: 'moss',
    desc: 'Moss wants glow eels for the Stilts’ storm stores.',
    objectives: [{ type: 'collect', target: 'eel', count: 3, label: 'Catch glow eels' }],
    reward: { xp: 50, gold: 36 }, faction: 'tidebound',
    complete: 'Moss nods at the glowing basket. “Rain can come when it likes.”' },
  { id: 's-salt', main: false, title: 'Pink Salt, Fair Trade', giver: 'joram',
    desc: 'Joram will trade fair for a relic from the salt pans.',
    objectives: [
      { type: 'reach', target: 'salt-pans', count: 1, label: 'Visit the Salt Pans' },
      { type: 'collect', target: 'salt', count: 3, label: 'Gather pink salt' },
    ],
    reward: { xp: 60, gold: 44 }, faction: 'tidebound',
    complete: 'Joram weighs salt against sunset and calls it even.' },
  { id: 's-craft', main: false, title: 'Make Something That Shines', giver: 'oddo',
    desc: 'Oddo believes a lantern-bearer should make, not just carry. Craft anything.',
    objectives: [{ type: 'craft', target: 'any', count: 2, label: 'Craft items (C)' }],
    reward: { xp: 65, gold: 42 }, faction: 'hearth',
    complete: 'Oddo inspects your work and pronounces it “proud.”' },
];

// ------------------------------------------------------- lore-stone texts
export const LORE_TEXTS = [
  '“We lit the beacon so the vale could find itself in the dark.” — First Warden',
  '“The lantern chooses. The bearer merely agrees, loudly, with their feet.”',
  '“Eight shrines, eight promises: no road in the vale ends in darkness.”',
  '“Gloom is only light that forgot the way home.”',
  '“The fen lights its own way, mostly. The rest is kindness.”',
  '“Sunflowers face the beacon at dawn. Be like sunflowers.”',
  '“A windcart is a sail that learned manners.”',
  '“Salt is the sea remembering itself. Be patient with memory.”',
  '“The hedge grows toward darkness. So prune with love.”',
  '“Glass flowers ring at noon. Listen for what answers at midnight.”',
  '“Villagers gather to lamplight. Beasts flee it. Choose your company.”',
  '“When the beacon burns again, ring every bell. Even the drowned one.”',
];

// ------------------------------------------------------------ collectibles
// Placement is deterministic in world.js; kinds and counts live here.
export const COLLECTIBLE_KINDS = [
  { kind: 'mote', item: 'mote', count: 24, color: '#ffd76a', label: 'Lantern Mote' },
  { kind: 'relic', item: 'relic', count: 12, color: '#c9a2ff', label: 'Vale Relic' },
  { kind: 'herb', item: 'herb', count: 12, color: '#7fe0a8', label: 'Moonmint' },
  { kind: 'lore', item: 'lore', count: 12, color: '#a8c8e8', label: 'Lore-Stone' },
  { kind: 'shard', item: 'shard', count: 10, color: '#a8e8dd', label: 'Fen-Glass Shard' },
  { kind: 'ore', item: 'ore', count: 10, color: '#d48a4a', label: 'Copper Ore' },
  { kind: 'bloom', item: 'bloom', count: 8, color: '#f2d8ff', label: 'Glass Bloom' },
  { kind: 'salt', item: 'salt', count: 8, color: '#f2b8c8', label: 'Pink Salt' },
  { kind: 'eel', item: 'eel', count: 8, color: '#8ae8c8', label: 'Glow Eel' },
  { kind: 'bread', item: 'bread', count: 6, color: '#e0b84a', label: 'Sunspill Loaf' },
];

// ----------------------------------------------------------------- weather
export const WEATHERS = [
  { id: 'clear', name: 'Clear', weight: 46 },
  { id: 'breeze', name: 'Vale Breeze', weight: 20 },
  { id: 'rain', name: 'Soft Rain', weight: 16 },
  { id: 'mist', name: 'Lake Mist', weight: 10 },
  { id: 'storm', name: 'Gloom Storm', weight: 5 },
  { id: 'snowfall', name: 'Snowfall', weight: 3 },
];

// Shop stock by shop type (item ids with a price multiplier).
export const SHOPS = {
  food: ['bread', 'tonic', 'feast'],
  glass: ['shard', 'bloom', 'charm'],
  smith: ['ore', 'blade', 'cloak'],
  herbs: ['herb', 'tonic', 'boots'],
  cart: ['bread', 'tonic', 'boots'],
};

export const itemById = (id) => ITEMS.find((i) => i.id === id);
export const npcById = (id) => NPCS.find((n) => n.id === id);
export const questById = (id) => QUESTS.find((q) => q.id === id);
export const settlementById = (id) => SETTLEMENTS.find((s) => s.id === id);
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);
export const regionById = (id) => REGIONS.find((r) => r.id === id);
export const beastById = (id) => BEASTS.find((b) => b.id === id);

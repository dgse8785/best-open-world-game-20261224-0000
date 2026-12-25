// Ember Vale: world layout, landmarks, roads and the quest chain.
// One clear job: the static data every other module reads.

export const WORLD = { w: 3400, h: 2500 };

export const LANDMARKS = [
  { id: 'village', name: 'Ember Village', x: 560, y: 1780, r: 300, icon: '⌂', tint: '#e8a04c',
    blurb: 'Lantern-lit roofs, the elder, and your cart.' },
  { id: 'pinewatch', name: 'Pinewatch Camp', x: 980, y: 1020, r: 260, icon: '♣', tint: '#4d9a5f',
    blurb: 'Woodcutters under the tall pines.' },
  { id: 'lake', name: 'Mirror Lake', x: 1720, y: 1580, r: 340, icon: '≈', tint: '#4fa8c9',
    blurb: 'Still water that keeps the sky.' },
  { id: 'frostpeak', name: 'Frostpeak', x: 760, y: 430, r: 320, icon: '▲', tint: '#dfeaf2',
    blurb: 'Snow, prayer flags and thin air.' },
  { id: 'sunspire', name: 'Sunspire Ruins', x: 2620, y: 680, r: 330, icon: '☀', tint: '#e0b84f',
    blurb: 'A broken tower in the amber dunes.' },
  { id: 'port', name: 'Gullhaven Port', x: 2880, y: 1980, r: 300, icon: '⚓', tint: '#7fc4b5',
    blurb: 'Fishing boats and salt wind.' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Roads are polylines the renderer strokes and the route guide follows loosely.
export const ROADS = [
  [[560, 1780], [760, 1500], [980, 1020], [900, 700], [760, 430]],
  [[560, 1780], [1050, 1720], [1450, 1640], [1720, 1580], [2200, 1500], [2620, 1180], [2620, 680]],
  [[1720, 1580], [2150, 1800], [2520, 1900], [2880, 1980]],
  [[980, 1020], [1500, 900], [2050, 800], [2620, 680]],
  [[560, 1780], [900, 2050], [1500, 2150], [2200, 2080], [2880, 1980]],
];

// Terrain regions painted under everything: centre, radii, base colour.
export const REGIONS = [
  { x: 1700, y: 1250, rx: 1750, ry: 1280, color: '#7fae56' }, // vale grass
  { x: 950, y: 950, rx: 780, ry: 700, color: '#5d9450' },     // pine forest floor
  { x: 760, y: 420, rx: 760, ry: 520, color: '#cfe0e8' },     // snowfield
  { x: 2720, y: 650, rx: 700, ry: 560, color: '#e3c07a' },    // amber dunes
  { x: 2950, y: 2050, rx: 700, ry: 560, color: '#e8d49a' },   // shore sand
  { x: 560, y: 1800, rx: 560, ry: 460, color: '#93bc5e' },    // village meadow
  { x: 1900, y: 2150, rx: 900, ry: 420, color: '#a8c46a' },   // south fields
];

export const LAKE = { x: 1720, y: 1580, rx: 330, ry: 215 };
export const SEA = { x: 3380, y: 2050, rx: 520, ry: 760 };

// The quest chain. Each stage names where to go and what happens on arrival.
export const QUESTS = [
  { title: 'The Elder\'s Request', target: 'village', tx: 560, ty: 1700,
    text: 'Speak with Elder Mara in Ember Village  (E)',
    done: 'Mara: "Three star shards fell across the Vale. Bring them home."' },
  { title: 'Shard of the Pines', target: 'pinewatch', tx: 980, ty: 960,
    text: 'Follow the road north to Pinewatch Camp and claim the first Star Shard',
    done: 'The pine shard hums like a struck bell.  (1 of 3)' },
  { title: 'Shard of Still Water', target: 'lake', tx: 1460, ty: 1580,
    text: 'Ride east to Mirror Lake — the second shard waits on the dock',
    done: 'The lake shard is cold and clear as glass.  (2 of 3)' },
  { title: 'Shard of the Snows', target: 'frostpeak', tx: 760, ty: 470,
    text: 'Climb to Frostpeak shrine for the third Star Shard',
    done: 'The snow shard glows through your glove.  (3 of 3)' },
  { title: 'The Sunspire Rite', target: 'sunspire', tx: 2620, ty: 640,
    text: 'Carry the three shards to the Sunspire Ruins and set them in the shrine',
    done: 'Light runs up the broken tower. The Vale exhales.' },
  { title: 'Home for the Festival', target: 'village', tx: 560, ty: 1780,
    text: 'Return to Ember Village — the lantern festival is waiting',
    done: 'Every lantern in the Vale answers the tower. You did that.' },
];

export const NPC_LINES = [
  'Roads are just promises the land keeps.',
  'Rain smells of pine up at Pinewatch.',
  'I saw a star fall toward the lake, honest!',
  'Your cart horse knows every ford in the Vale.',
  'Frostpeak flags never stop moving. Neither should you.',
  'Gullhaven fish taste better after a long road.',
];

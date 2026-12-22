// Broke & Due — Explorable 2D Campus & Dorm World Map (960 x 560)
// Pure ES module shared by simulation engine, Canvas renderer, and automated tests.

export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 560;

export const ZONES = [
  {
    id: 'dorm',
    name: 'Dorm Room 402',
    shortName: 'Dorm 402',
    x: 42,
    y: 44,
    w: 224,
    h: 162,
    accent: '#818cf8',
    floor: '#242342',
    actionKey: 'E',
    actionLabel: 'Power Nap (+34 Energy, +16 Sanity)',
    altActionLabel: 'Instant Ramen (-$2.50, +24 Energy)',
    desc: 'Rest to fight burnout or cook cheap $2.50 dorm noodles. Watch for roommate noise waves.',
  },
  {
    id: 'exam',
    name: 'Exam Hall Gate',
    shortName: 'Exam Hall',
    x: 368,
    y: 34,
    w: 224,
    h: 112,
    accent: '#34d399',
    floor: '#19352f',
    actionKey: 'E',
    actionLabel: 'Submit Finished Assignment',
    desc: 'Walk in once your current assignment reaches 100% to lock it in before the deadline bell.',
  },
  {
    id: 'library',
    name: 'Quiet Library',
    shortName: 'Library',
    x: 694,
    y: 44,
    w: 224,
    h: 176,
    accent: '#38bdf8',
    floor: '#172c44',
    actionKey: 'SPACE',
    actionLabel: 'Study 2.3× Fast · SPACE Focus Shield',
    desc: 'Fastest deep-work focus zone. Pop Focus Shield (SPACE) to deflect AI Ping Swarms into Flow Combo.',
  },
  {
    id: 'canteen',
    name: 'Budget Canteen',
    shortName: 'Canteen',
    x: 42,
    y: 366,
    w: 232,
    h: 152,
    accent: '#fbbf24',
    floor: '#362a1a',
    actionKey: 'E',
    actionLabel: 'Budget Meal Prep (-$4, +38 Energy)',
    desc: 'Cook real $4 budget meals instead of falling for the AI Director’s $11 late-night delivery bait.',
  },
  {
    id: 'cafe',
    name: 'Freelance Cafe',
    shortName: 'Bounty Cafe',
    x: 686,
    y: 366,
    w: 232,
    h: 152,
    accent: '#f472b6',
    floor: '#351c31',
    actionKey: 'E',
    actionLabel: 'Quick Dev Gig (+$16 Cash, -18 Energy)',
    desc: 'Earn emergency cash when your $42 wallet runs dry—costs Energy and precious clock seconds.',
  },
];

// Risky Quad Shortcut lane through the center courtyard (+35% walk speed, higher AI ambush risk)
export const SHORTCUT_LANE = {
  id: 'quad_shortcut',
  name: 'Quad Express Shortcut',
  x: 348,
  y: 232,
  w: 264,
  h: 96,
};

// Decorative solid campus obstacles (fountain + hedges) that require real navigation
export const OBSTACLES = [
  { id: 'fountain', x: 452, y: 256, w: 56, h: 48, kind: 'fountain' },
  { id: 'planter_nw', x: 306, y: 174, w: 30, h: 52, kind: 'hedge' },
  { id: 'planter_ne', x: 624, y: 174, w: 30, h: 52, kind: 'hedge' },
  { id: 'planter_sw', x: 306, y: 334, w: 30, h: 52, kind: 'hedge' },
  { id: 'planter_se', x: 624, y: 334, w: 30, h: 52, kind: 'hedge' },
];

export function getZoneById(id) {
  return ZONES.find(z => z.id === id) || null;
}

export function getZoneCenter(zone) {
  return { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 };
}

export function getZoneAt(x, y) {
  for (const z of ZONES) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
      return z;
    }
  }
  return null;
}

export function isInShortcut(x, y) {
  const s = SHORTCUT_LANE;
  return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
}

export function resolveObstacleCollision(x, y, radius = 14) {
  let nx = Math.max(radius + 14, Math.min(WORLD_WIDTH - radius - 14, x));
  let ny = Math.max(radius + 14, Math.min(WORLD_HEIGHT - radius - 14, y));

  for (const ob of OBSTACLES) {
    const closestX = Math.max(ob.x, Math.min(nx, ob.x + ob.w));
    const closestY = Math.max(ob.y, Math.min(ny, ob.y + ob.h));
    const dx = nx - closestX;
    const dy = ny - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq === 0) {
      // Point is strictly inside AABB — eject via nearest edge
      const dLeft = Math.abs(nx - ob.x);
      const dRight = Math.abs(ob.x + ob.w - nx);
      const dTop = Math.abs(ny - ob.y);
      const dBottom = Math.abs(ob.y + ob.h - ny);
      const minD = Math.min(dLeft, dRight, dTop, dBottom);
      if (minD === dLeft) nx = ob.x - radius;
      else if (minD === dRight) nx = ob.x + ob.w + radius;
      else if (minD === dTop) ny = ob.y - radius;
      else ny = ob.y + ob.h + radius;
    } else if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      const overlap = radius - dist;
      nx += (dx / dist) * overlap;
      ny += (dy / dist) * overlap;
    }
  }
  return { x: nx, y: ny };
}

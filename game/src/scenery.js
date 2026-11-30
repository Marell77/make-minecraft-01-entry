// Dusk-wood trees and sun crystals scattered over the island. Scenery is placed
// after the terrain and before the first mesh is built, and crystals are pushed
// into the rim's path on purpose so some of them are on borrowed time.
import { CRYSTAL, LEAF, WOOD } from './blocks.js';
import { hash2, mulberry32 } from './random.js';
import { islandEdge } from './island.js';

const TREE_ANGLES = [0.55, 1.95, 3.4, 4.75, 5.7];
const TREE_RADII = [7.5, 11.5, 8.5, 12.5, 6.5];

export function growTrees(world) {
  for (let i = 0; i < TREE_ANGLES.length; i += 1) {
    const angle = TREE_ANGLES[i];
    const radius = Math.min(TREE_RADII[i], islandEdge(angle) - 3);
    const x = Math.round(Math.cos(angle) * radius);
    const z = Math.round(Math.sin(angle) * radius);
    const base = world.topY(x, z);
    if (base === null) continue;

    const height = 3 + Math.floor(hash2(x, z, 31) * 2);
    for (let y = 1; y <= height; y += 1) world.set(x, base + y, z, WOOD);

    const crown = base + height;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        const corner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
        if (corner && hash2(x + dx, z + dz, 41) > 0.5) continue;
        world.set(x + dx, crown, z + dz, LEAF);
      }
    }
    world.set(x, crown + 1, z, LEAF);
    world.set(x + 1, crown - 1, z, LEAF);
    world.set(x - 1, crown - 1, z, LEAF);
  }
}

// Fixed spread of crystals: most sit well inside the first two rings, two wait
// near the rim where collecting them is a gamble.
const CRYSTAL_SPOTS = [
  [0.2, 3.4], [1.1, 5.2], [2.0, 6.8], [2.9, 4.4], [3.8, 7.6], [4.6, 5.0],
  [5.4, 6.2], [0.7, 8.4], [1.6, 9.6], [2.5, 8.0], [3.3, 10.2], [4.2, 10.8],
  [5.1, 8.9], [5.9, 12.4],
];

export function seedCrystals(world) {
  const rng = mulberry32(97);
  const placed = [];

  for (const [angle, radius] of CRYSTAL_SPOTS) {
    let x = Math.round(Math.cos(angle) * radius);
    let z = Math.round(Math.sin(angle) * radius);
    let top = world.topY(x, z);

    // If a tree or another crystal is there, walk one step inward until free.
    for (let tries = 0; tries < 6 && top === null; tries += 1) {
      x -= Math.sign(x);
      z -= Math.sign(z);
      top = world.topY(x, z);
    }
    if (top === null || placed.some((p) => p.x === x && p.z === z)) continue;

    const buried = rng() < 0.25 ? 1 : 0;
    world.set(x, top - buried, z, CRYSTAL);
    placed.push({ x, y: top - buried, z });
  }

  return placed;
}

export function countCrystalBlocks(world) {
  let count = 0;
  world.forEach((x, y, z, id) => {
    if (id === CRYSTAL) count += 1;
  });
  return count;
}

export function crystalPositions(world) {
  const spots = [];
  world.forEach((x, y, z, id) => {
    if (id === CRYSTAL) spots.push({ x, y, z });
  });
  return spots;
}


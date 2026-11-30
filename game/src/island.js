// Builds the floating island itself: a rounded plate of Sky Soil over Cloud Stone,
// thickest at the middle and tapering to a point underneath so it reads as floating.
import { CONFIG } from './config.js';
import { SOIL, STONE } from './blocks.js';
import { hash2 } from './random.js';

export function islandEdge(angle) {
  return CONFIG.islandRadius
    + 0.9 * Math.sin(angle * 3 + 1.7)
    + 0.55 * Math.sin(angle * 7 - 0.6)
    + 0.3 * Math.sin(angle * 11 + 2.1);
}

export function generateIsland(world) {
  const R = CONFIG.islandRadius + 2;

  for (let x = -R; x <= R; x += 1) {
    for (let z = -R; z <= R; z += 1) {
      const distance = Math.hypot(x, z);
      const angle = Math.atan2(z, x);
      const edge = islandEdge(angle);
      if (distance > edge) continue;

      const inland = 1 - distance / edge;
      const roll = hash2(x, z, 11) - 0.5;
      const top = Math.round(
        Math.sin(x * 0.32 + 1.1) * Math.cos(z * 0.27) * 0.75
        + Math.sin((x + z) * 0.19) * 0.5,
      );
      const depth = Math.max(2, Math.round(2.6 + 4.2 * inland + roll * 1.6));

      for (let y = top; y > top - depth; y -= 1) {
        const isCrust = y >= top - 1;
        world.set(x, y, z, isCrust ? SOIL : STONE);
      }
    }
  }

  // A few low stone shelves just under the rim so the underside has some shape.
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2 + hash2(i, 3, 5) * 0.5;
    const radius = CONFIG.islandRadius - 2 - hash2(i, 9, 2) * 3;
    const x = Math.round(Math.cos(angle) * radius);
    const z = Math.round(Math.sin(angle) * radius);
    const base = world.topY(x, z);
    if (base === null) continue;
    const reach = 1 + Math.floor(hash2(x, z, 21) * 2);
    for (let y = base; y > base - reach; y -= 1) world.set(x, y, z, STONE);
  }
}

// Where the player lands: the middle of the island, on top of the first solid block.
export function findSpawn(world) {
  for (let radius = 0; radius < 6; radius += 1) {
    for (let a = 0; a < 8; a += 1) {
      const angle = (a / 8) * Math.PI * 2;
      const x = Math.round(Math.cos(angle) * radius);
      const z = Math.round(Math.sin(angle) * radius);
      const top = world.topY(x, z);
      if (top !== null) return { x: x + 0.5, y: top + 1.001, z: z + 0.5 };
    }
  }
  return { x: 0.5, y: 4, z: 0.5 };
}

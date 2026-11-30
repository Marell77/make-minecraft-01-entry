// The voxel store: a sparse map from integer grid coordinates to block ids, plus
// the queries the mesher, the player and the crumble clock need.
const OFFSET = 512;
const SPAN = 1024;

export function voxelKey(x, y, z) {
  return ((x + OFFSET) * SPAN + (y + OFFSET)) * SPAN + (z + OFFSET);
}

export class VoxelWorld {
  constructor() {
    this.blocks = new Map();
  }

  get(x, y, z) {
    return this.blocks.get(voxelKey(x, y, z)) ?? 0;
  }

  set(x, y, z, id) {
    const key = voxelKey(x, y, z);
    if (id) this.blocks.set(key, id);
    else this.blocks.delete(key);
  }

  isSolid(x, y, z) {
    return this.blocks.has(voxelKey(x, y, z));
  }

  get size() {
    return this.blocks.size;
  }

  forEach(visit) {
    for (const [key, id] of this.blocks) {
      let rest = key;
      const z = (rest % SPAN) - OFFSET;
      rest = (rest - (z + OFFSET)) / SPAN;
      const y = (rest % SPAN) - OFFSET;
      const x = (rest - (y + OFFSET)) / SPAN - OFFSET;
      visit(x, y, z, id);
    }
  }

  // Height of the highest solid block in a column, or null for empty sky.
  topY(x, z) {
    for (let y = 12; y >= -24; y -= 1) {
      if (this.isSolid(x, y, z)) return y;
    }
    return null;
  }

  removeWhere(predicate) {
    const removed = [];
    for (const [key, id] of this.blocks) {
      let rest = key;
      const z = (rest % SPAN) - OFFSET;
      rest = (rest - (z + OFFSET)) / SPAN;
      const y = (rest % SPAN) - OFFSET;
      const x = (rest - (y + OFFSET)) / SPAN - OFFSET;
      if (predicate(x, y, z, id)) {
        this.blocks.delete(key);
        removed.push({ x, y, z, id });
      }
    }
    return removed;
  }
}

// The three carried block kinds, their counts and which one is selected. Mining
// refills it, building spends it, and the HUD reads it every frame.
import { CARRIED_INFO, SOIL } from './blocks.js';
import { CONFIG } from './config.js';
import { isCrystal } from './blocks.js';

export class Inventory {
  constructor() {
    this.order = CONFIG.inventoryOrder;
    this.counts = { ...CONFIG.startingBlocks };
    this.selected = 0;
  }

  get selectedType() {
    return this.order[this.selected];
  }

  get selectedBlock() {
    return CARRIED_INFO[this.selectedType].block;
  }

  add(type) {
    if (!type || !(type in this.counts)) return false;
    this.counts[type] += 1;
    return true;
  }

  take(type) {
    if (!(type in this.counts) || this.counts[type] <= 0) return false;
    this.counts[type] -= 1;
    return true;
  }

  select(index) {
    if (index < 0 || index >= this.order.length) return;
    this.selected = index;
  }

  cycle(direction) {
    const count = this.order.length;
    this.selected = (this.selected + direction + count) % count;
  }
}

export function carriedTypeFor(id) {
  if (id === SOIL) return 'soil';
  if (isCrystal(id)) return null;
  return Object.keys(CARRIED_INFO).find((key) => CARRIED_INFO[key].block === id) ?? null;
}

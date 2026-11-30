// Reads game state into the DOM HUD: crystal pips, the crumble countdown, the
// remaining ring and the carried block cards.
import { CARRIED_INFO } from './blocks.js';
import { CONFIG } from './config.js';

export class Hud {
  constructor() {
    this.crystalCount = document.getElementById('crystal-count');
    this.pipsRoot = document.getElementById('crystal-pips');
    this.clock = document.getElementById('crumble-time');
    this.clockBlock = document.querySelector('.hud-clock');
    this.ring = document.getElementById('island-size');
    this.broken = document.getElementById('blocks-broken');
    this.inventoryList = document.getElementById('inventory-list');
    this.toastEl = document.getElementById('toast');
    this.toastTimer = 0;

    this.cards = {};
    this.pips = [];
    for (let i = 0; i < CONFIG.crystalsNeeded; i += 1) {
      const pip = document.createElement('span');
      pip.className = 'pip';
      this.pipsRoot.appendChild(pip);
      this.pips.push(pip);
    }

    for (let i = 0; i < CONFIG.inventoryOrder.length; i += 1) {
      const type = CONFIG.inventoryOrder[i];
      const info = CARRIED_INFO[type];
      const item = document.createElement('li');
      item.className = 'inv-item';
      item.innerHTML = `
        <span class="inv-swatch" style="background:${info.swatch}"></span>
        <span class="inv-name">${info.name}</span>
        <span class="inv-count">0</span>
        <span class="inv-key">${i + 1}</span>`;
      this.inventoryList.appendChild(item);
      this.cards[type] = { item, count: item.querySelector('.inv-count') };
    }
  }

  setCrystals(count) {
    this.crystalCount.textContent = String(count);
    for (let i = 0; i < this.pips.length; i += 1) {
      this.pips[i].classList.toggle('lit', i < count);
    }
  }

  setTimer(seconds) {
    const whole = Math.max(0, Math.ceil(seconds));
    this.clock.textContent = `0:${String(whole).padStart(2, '0')}`;
  }

  setCountdown(rawSeconds) {
    const whole = Math.max(0, Math.ceil(rawSeconds));
    const minutes = Math.floor(whole / 60);
    this.clock.textContent = `${minutes}:${String(whole % 60).padStart(2, '0')}`;
  }

  setRing(ring) {
    this.ring.textContent = String(ring);
  }

  setBroken(count) {
    this.broken.textContent = String(count);
  }

  setInventory(inventory) {
    for (const type of CONFIG.inventoryOrder) {
      const card = this.cards[type];
      if (!card) continue;
      card.count.textContent = String(inventory.counts[type]);
      card.item.classList.toggle('active', inventory.selectedType === type);
    }
  }

  setDanger(isDanger) {
    this.clockBlock.classList.toggle('danger', isDanger);
  }

  toast(text, seconds = 2.4) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastTimer = seconds;
  }

  update(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
  }

  reset() {
    this.setCrystals(0);
    this.setTimer(CONFIG.crumbleEvery);
    this.setRing(CONFIG.islandRadius);
    this.setBroken(0);
    this.setDanger(false);
    this.toastEl.classList.remove('show');
    this.toastTimer = 0;
  }
}

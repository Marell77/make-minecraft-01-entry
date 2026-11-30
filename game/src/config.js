// Every number the island, the clock and the player obey lives here, so tuning the
// game is a matter of reading one short file instead of hunting through the modules.
export const CONFIG = {
  seed: 7,
  islandRadius: 18,
  coreRadius: 5,
  crumbleEvery: 30,
  warningSeconds: 6,
  crystalsNeeded: 12,
  crystalTotal: 14,
  player: {
    eyeHeight: 1.62,
    height: 1.8,
    halfWidth: 0.3,
    walkSpeed: 5.1,
    runSpeed: 7.8,
    jumpSpeed: 8.2,
    gravity: 25,
    stepHeight: 1.02,
    fallLimit: -22,
  },
  reach: 6.5,
  startingBlocks: { soil: 6, stone: 4, wood: 2 },
  inventoryOrder: ['soil', 'stone', 'wood'],
};

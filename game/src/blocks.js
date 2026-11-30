// The five block kinds of the island and the colours each face is painted with.
// Colours are chosen for a dusk palette: mossy green tops, lilac stone, plum wood,
// and a sun crystal that stays bright after everything else has gone dim.
export const AIR = 0;
export const SOIL = 1;
export const STONE = 2;
export const WOOD = 3;
export const LEAF = 4;
export const CRYSTAL = 5;

export const BLOCKS = {
  [SOIL]: {
    name: 'Sky Soil',
    carried: 'soil',
    top: 0x86d38c,
    side: 0x8d6047,
    bottom: 0x674434,
    jitter: 0.05,
  },
  [STONE]: {
    name: 'Cloud Stone',
    carried: 'stone',
    top: 0xcbd6ee,
    side: 0xaebcdc,
    bottom: 0x8d9ac0,
    jitter: 0.04,
  },
  [WOOD]: {
    name: 'Dusk Wood',
    carried: 'wood',
    top: 0xc09a7d,
    side: 0x6f4d5c,
    bottom: 0x5a3d4b,
    jitter: 0.05,
  },
  [LEAF]: {
    name: 'Dusk Leaf',
    carried: null,
    top: 0x8667a8,
    side: 0x71558f,
    bottom: 0x5e4678,
    jitter: 0.08,
  },
  [CRYSTAL]: {
    name: 'Sun Crystal',
    carried: null,
    top: 0xffd77e,
    side: 0xffb84f,
    bottom: 0xe89434,
    jitter: 0.03,
  },
};

export const CARRIED_INFO = {
  soil: { name: 'Sky Soil', swatch: '#86d38c', block: SOIL },
  stone: { name: 'Cloud Stone', swatch: '#cbd6ee', block: STONE },
  wood: { name: 'Dusk Wood', swatch: '#8b6274', block: WOOD },
};

export function isCrystal(id) {
  return id === CRYSTAL;
}

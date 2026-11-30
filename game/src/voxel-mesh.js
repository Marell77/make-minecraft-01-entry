// Turns the sparse voxel world into a single triangle mesh, skipping every face
// that touches another block. One mesh keeps the polycount low enough to rebuild
// whenever a block is broken, placed or lost to the rim.
import { BLOCKS, AIR } from './blocks.js';
import { hash2 } from './random.js';

// Corner order is counter-clockwise seen from outside; shade fakes the sun so the
// island does not need shadow maps.
const FACES = [
  { normal: [1, 0, 0], shade: 0.72, kind: 'side', corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { normal: [-1, 0, 0], shade: 0.78, kind: 'side', corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { normal: [0, 1, 0], shade: 1.0, kind: 'top', corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { normal: [0, -1, 0], shade: 0.46, kind: 'bottom', corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { normal: [0, 0, 1], shade: 0.86, kind: 'side', corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { normal: [0, 0, -1], shade: 0.8, kind: 'side', corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

function hexToRgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

export function buildIslandGeometry(world) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  world.forEach((x, y, z, id) => {
    const block = BLOCKS[id];
    if (!block) return;
    const brightness = 1 + (hash2(x, z, 7) - 0.5) * block.jitter * 2;

    for (const face of FACES) {
      const [dx, dy, dz] = face.normal;
      if (world.isSolid(x + dx, y + dy, z + dz)) continue;

      const base = hexToRgb(block[face.kind] ?? block.side);
      const shade = face.shade * brightness;
      const vertexStart = positions.length / 3;

      for (const corner of face.corners) {
        positions.push(x + corner[0], y + corner[1], z + corner[2]);
        normals.push(dx, dy, dz);
        colors.push(
          Math.min(1, (base[0] / 255) * shade),
          Math.min(1, (base[1] / 255) * shade),
          Math.min(1, (base[2] / 255) * shade),
        );
      }

      indices.push(vertexStart, vertexStart + 1, vertexStart + 2, vertexStart, vertexStart + 2, vertexStart + 3);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function createIslandMesh(world) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(buildIslandGeometry(world), material);
  mesh.name = 'island';
  return mesh;
}

export function refreshIslandMesh(mesh, world) {
  const old = mesh.geometry;
  mesh.geometry = buildIslandGeometry(world);
  old.dispose();
}

export { AIR };

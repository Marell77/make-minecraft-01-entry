// Voxel ray traversal (Amanatides-Woo) from the camera along the look direction.
// Returns the first solid block and the face it was entered through, which is all
// the miner and the builder need.
export function raycastVoxel(world, origin, direction, maxDistance) {
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = direction.x > 0 ? 1 : direction.x < 0 ? -1 : 0;
  const stepY = direction.y > 0 ? 1 : direction.y < 0 ? -1 : 0;
  const stepZ = direction.z > 0 ? 1 : direction.z < 0 ? -1 : 0;

  const deltaX = stepX === 0 ? Infinity : Math.abs(1 / direction.x);
  const deltaY = stepY === 0 ? Infinity : Math.abs(1 / direction.y);
  const deltaZ = stepZ === 0 ? Infinity : Math.abs(1 / direction.z);

  let maxX = stepX === 0
    ? Infinity
    : stepX > 0 ? (x + 1 - origin.x) / direction.x : (origin.x - x) / -direction.x;
  let maxY = stepY === 0
    ? Infinity
    : stepY > 0 ? (y + 1 - origin.y) / direction.y : (origin.y - y) / -direction.y;
  let maxZ = stepZ === 0
    ? Infinity
    : stepZ > 0 ? (z + 1 - origin.z) / direction.z : (origin.z - z) / -direction.z;

  let face = null;
  let distance = 0;

  if (world.isSolid(x, y, z)) {
    return { x, y, z, face: { x: 0, y: 1, z: 0 }, distance: 0 };
  }

  while (distance <= maxDistance) {
    if (maxX < maxY && maxX < maxZ) {
      x += stepX;
      distance = maxX;
      maxX += deltaX;
      face = { x: -stepX, y: 0, z: 0 };
    } else if (maxY < maxZ) {
      y += stepY;
      distance = maxY;
      maxY += deltaY;
      face = { x: 0, y: -stepY, z: 0 };
    } else {
      z += stepZ;
      distance = maxZ;
      maxZ += deltaZ;
      face = { x: 0, y: 0, z: -stepZ };
    }

    if (distance > maxDistance) break;
    if (world.isSolid(x, y, z)) {
      return { x, y, z, face, distance };
    }
  }

  return null;
}

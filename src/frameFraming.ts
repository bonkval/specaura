import * as THREE from "three";
/** Fit the complete rotated object, including temples, inside an orthographic view. */
export function fitFrameView(
  object: THREE.Object3D,
  aspect: number,
  padding = 1.18,
) {
  object.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(object);
  if (bounds.isEmpty()) return { left: -105, right: 105, top: 48, bottom: -48 };
  const size = bounds.getSize(new THREE.Vector3()),
    center = bounds.getCenter(new THREE.Vector3());
  const halfHeight =
    Math.max(size.y / 2, size.x / (2 * Math.max(aspect, 0.1))) * padding;
  const halfWidth = halfHeight * aspect;
  return {
    left: center.x - halfWidth,
    right: center.x + halfWidth,
    top: center.y + halfHeight,
    bottom: center.y - halfHeight,
  };
}

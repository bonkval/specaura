import * as THREE from "three";
export type Landmark = { x: number; y: number; z: number };
const average = (a: Landmark, b: Landmark): Landmark => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
  z: (a.z + b.z) / 2,
});
/** Use pupil centres for optical alignment; outer eye corners overestimate width. */
export function estimateFaceFit(
  points: Landmark[],
  width: number,
  height: number,
) {
  const left = points[468] || average(points[33], points[133]),
    right = points[473] || average(points[263], points[362]);
  const l = left.x < right.x ? left : right,
    r = left.x < right.x ? right : left;
  const xAxis = new THREE.Vector3(
    (r.x - l.x) * width,
    -(r.y - l.y) * height,
    -(r.z - l.z) * width,
  );
  const pupilSpan = xAxis.length() / width;
  xAxis.normalize();
  const forehead = points[10],
    chin = points[152];
  const yAxis = new THREE.Vector3(
    (forehead.x - chin.x) * width,
    -(forehead.y - chin.y) * height,
    -(forehead.z - chin.z) * width,
  ).normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  yAxis.crossVectors(zAxis, xAxis).normalize();
  return {
    x: (l.x + r.x) / 2,
    y: (l.y + r.y) / 2,
    scale: pupilSpan,
    rotation: new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis),
    ),
  };
}

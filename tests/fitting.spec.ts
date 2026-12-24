import { test, expect } from "@playwright/test";
import * as THREE from "three";
import { createFrameModel, disposeObject } from "../src/frames3d";
import { FRAME_LENS_CENTRE_DISTANCE } from "../src/frameDesign";
import { estimateFaceFit, type Landmark } from "../src/faceFit";
import { products } from "../src/data";
import { variantFor, designName, catalogSize } from "../src/variants";
import { contour } from "../src/frameGeometry";
function surfaceDistance(mesh: THREE.Mesh, point: THREE.Vector3) {
  const local = mesh.worldToLocal(point.clone()),
    a = mesh.geometry.attributes.position,
    index = mesh.geometry.index;
  let min = Infinity;
  const triangle = new THREE.Triangle(),
    out = new THREE.Vector3();
  for (let i = 0; i < (index?.count || a.count); i += 3) {
    triangle.a.fromBufferAttribute(a, index ? index.getX(i) : i);
    triangle.b.fromBufferAttribute(a, index ? index.getX(i + 1) : i + 1);
    triangle.c.fromBufferAttribute(a, index ? index.getX(i + 2) : i + 2);
    triangle.closestPointToPoint(local, out);
    min = Math.min(min, out.distanceTo(local));
  }
  return min;
}
test("bridge, brow bar and endpieces physically intersect each referenced rim", () => {
  for (const product of [
    ...products.filter((p) => p.id !== 2),
    ...Array.from({ length: 8 }, (_, i) => variantFor(33 + i * 4)),
  ]) {
    const model = createFrameModel(product);
    model.updateMatrixWorld(true);
    for (const join of model.userData.joins as {
      name: string;
      point: THREE.Vector3;
      rim: THREE.Mesh;
    }[]) {
      const connector = model.getObjectByName(
        join.name,
      ) as THREE.Mesh<THREE.TubeGeometry>;
      const gap = surfaceDistance(join.rim, join.point);
      const materials = Array.isArray(join.rim.material)
        ? join.rim.material
        : [join.rim.material];
      const sides = materials.map((m) => m.side);
      materials.forEach((m) => (m.side = THREE.DoubleSide));
      const hits = new THREE.Raycaster(
        join.point,
        new THREE.Vector3(0, 0, 1),
      ).intersectObject(join.rim, false);
      materials.forEach((m, i) => (m.side = sides[i]));
      const inside =
        new Set(hits.map((h) => Math.round(h.distance * 10000))).size % 2 === 1;
      expect(
        inside || gap <= connector.geometry.parameters.radius + 0.02,
        `${product.name} ${join.name} must meet the rim`,
      ).toBe(true);
    }
    disposeObject(model);
  }
});
test("pupil-aligned sizing is smaller than the former outer-eye sizing", () => {
  const points: Landmark[] = Array.from({ length: 478 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
  }));
  points[10] = { x: 0.5, y: 0.2, z: 0 };
  points[152] = { x: 0.5, y: 0.8, z: 0 };
  points[468] = { x: 0.4, y: 0.45, z: 0 };
  points[473] = { x: 0.6, y: 0.45, z: 0 };
  points[33] = { x: 0.35, y: 0.45, z: 0 };
  points[133] = { x: 0.45, y: 0.45, z: 0 };
  points[263] = { x: 0.65, y: 0.45, z: 0 };
  points[362] = { x: 0.55, y: 0.45, z: 0 };
  const pose = estimateFaceFit(points, 960, 720);
  expect(pose.scale).toBeCloseTo(0.2);
  expect(pose.x).toBeCloseTo(0.5);
  expect(pose.y).toBeCloseTo(0.45);
  const normalizedLensOffset =
    ((FRAME_LENS_CENTRE_DISTANCE / 2) * pose.scale) /
    FRAME_LENS_CENTRE_DISTANCE;
  expect(pose.x - normalizedLensOffset).toBeCloseTo(points[468].x);
  expect(pose.x + normalizedLensOffset).toBeCloseTo(points[473].x);
  const oldWidth = (points[263].x - points[33].x) * 1.85;
  const newWidth = (140 * pose.scale) / FRAME_LENS_CENTRE_DISTANCE;
  expect(newWidth / oldWidth).toBeLessThan(0.8);
  const withoutIrises = estimateFaceFit(points.slice(0, 468), 960, 720);
  expect(withoutIrises.scale).toBeCloseTo(pose.scale);
});

test("color IDs resolve to distinct designs with matching lens profiles", () => {
  const families = new Map<string, Set<string>>();
  const shapes = new Set<string>();
  const outlines = new Set<string>();
  for (let id = 1; id <= catalogSize; id++) {
    const p = variantFor(id);
    expect(p.id).toBe(id);
    const family = designName(p);
    if (!families.has(family)) {
      families.set(family, new Set());
      shapes.add(p.shape);
      outlines.add(JSON.stringify(contour(p.shape).getSpacedPoints(40)));
    }
    const colors = families.get(family)!;
    expect(colors.has(p.color)).toBeFalsy();
    colors.add(p.color);
  }
  expect(families.size).toBe(12);
  expect(outlines.size).toBe(12);
  expect(shapes.size).toBe(12);
  for (const colors of families.values())
    expect(colors.size).toBeGreaterThanOrEqual(4);
  expect(() => variantFor(0)).toThrow();
  expect(() => variantFor(catalogSize + 1)).toThrow();
});

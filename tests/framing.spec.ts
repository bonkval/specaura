import { test, expect } from "@playwright/test";
import * as THREE from "three";
import { createFrameModel, disposeObject } from "../src/frames3d";
import { fitFrameView } from "../src/frameFraming";
import { products } from "../src/data";
test("complete aviator stays inside the view at all supported pitch angles and aspect ratios", () => {
  const model = createFrameModel(products[3]);
  model.position.z = 38;
  const pivot = new THREE.Group();
  pivot.add(model);
  for (const aspect of [0.9, 1.4, 2.35, 749 / 265, 4])
    for (const tilt of [-0.5, 0.16, 0.65])
      for (const yaw of [-1.5, -0.44, 0, 1.5]) {
        pivot.rotation.set(tilt, yaw, -0.035);
        const view = fitFrameView(pivot, aspect);
        const box = new THREE.Box3().setFromObject(pivot);
        expect(box.min.x).toBeGreaterThan(view.left);
        expect(box.max.x).toBeLessThan(view.right);
        expect(box.min.y).toBeGreaterThan(view.bottom);
        expect(box.max.y).toBeLessThan(view.top);
        const margin = (view.top - view.bottom) * 0.05;
        expect(box.min.y - view.bottom).toBeGreaterThan(margin);
        expect(view.top - box.max.y).toBeGreaterThan(margin);
      }
  disposeObject(model);
});

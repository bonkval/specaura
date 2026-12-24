import * as THREE from "three";
import { createFrameModel, createStudio, disposeObject } from "./frames3d";
import type { Product } from "./data";
import { fitFrameView } from "./frameFraming";
let studio: ReturnType<typeof createStudio> | undefined;
const cache = new Map<string, string>();
export function framePreview(product: Product, flat: boolean, blue = false) {
  const key = product.id + ":" + flat + ":" + blue;
  if (cache.has(key)) return cache.get(key)!;
  if (!studio) {
    const canvas = document.createElement("canvas");
    studio = createStudio(canvas);
    studio.renderer.setPixelRatio(1);
    studio.renderer.setSize(640, 280, false);
  }
  const model = createFrameModel(product, false, blue);
  const pivot = new THREE.Group();
  model.position.z = 38;
  pivot.add(model);
  pivot.rotation.set(
    flat ? 0.08 : 0.16,
    flat ? -0.12 : -0.44,
    flat ? 0 : -0.035,
  );
  studio.scene.add(pivot);
  const halfW = flat ? 87 : 105;
  const camera = new THREE.OrthographicCamera(
    -halfW,
    halfW,
    halfW / (640 / 280),
    -halfW / (640 / 280),
    0.1,
    1000,
  );
  camera.position.z = 350;
  Object.assign(camera, fitFrameView(pivot, 640 / 280));
  camera.updateProjectionMatrix();
  studio.renderer.render(studio.scene, camera);
  const url = studio.renderer.domElement.toDataURL("image/png");
  studio.scene.remove(pivot);
  disposeObject(model);
  cache.set(key, url);
  return url;
}

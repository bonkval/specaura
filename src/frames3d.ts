import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Product } from "./data";

export type FramePose = {
  x: number;
  y: number;
  scale: number;
  rotation: THREE.Quaternion;
  visible: boolean;
};
export function disposeObject(object: THREE.Object3D) {
  object.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) m.map?.dispose();
        m.dispose();
      });
    }
  });
}
export { createFrameModel } from "./frameDesign";

export function createStudio(canvas: HTMLCanvasElement, overlay = false) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: !overlay,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, overlay ? 1.5 : 2));
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8b78, 2.3));
  const key = new THREE.DirectionalLight(0xffffff, 4);
  key.position.set(-50, 100, 180);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe8f0ff, 2);
  fill.position.set(100, 20, -100);
  scene.add(fill);
  return {
    renderer,
    scene,
    dispose: () => {
      environment.dispose();
      renderer.dispose();
      if (!canvas.isConnected) renderer.forceContextLoss();
    },
  };
}

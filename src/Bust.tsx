import { useEffect, useRef, useState } from "react";
import FrameDrawing from "./FrameDrawing";
import * as T from "three";
import { createStudio, createFrameModel, disposeObject } from "./frames3d";
import type { Product } from "./data";
type Model = "Mia" | "Nico";

// Profiles are [height, half-width, front, back] in the same space as the frame.
function sculpture(model: Model) {
  const head = new T.Group(),
    broad = model === "Nico";
  const stone = new T.MeshStandardMaterial({
    color: broad ? 0xa48673 : 0xe2d4bf,
    roughness: 0.79,
  });
  function build(profile: number[][], face = false) {
    const sides = 160,
      rows = face ? 184 : 64,
      positions: number[] = [],
      triangles: number[] = [];
    const sample = (j: number) =>
      new T.SplineCurve(
        profile.map((p) => new T.Vector2(p[0], p[j])),
      ).getPoints(rows);
    const width = sample(1),
      front = sample(2),
      back = sample(3);
    for (let r = 0; r <= rows; r++) {
      const { x: y, y: w } = width[r];
      const z0 = (front[r].y + back[r].y) / 2,
        depth = front[r].y - z0;
      for (let i = 0; i < sides; i++) {
        const a = (2 * Math.PI * i) / sides,
          c = Math.cos(a);
        const x = Math.sin(a) * w * (face && broad ? 1.035 : 1);
        let z = z0 + depth * c;
        if (face && c > 0) {
          const d = Math.abs(x);
          const g = (cx: number, cy: number, sx: number, sy: number) =>
            Math.exp(-(((d - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
          // Cheek planes, orbital hollows, brow, eyelid folds.
          z +=
            c *
            (5 * g(37, -19, 18, 14) -
              7 * g(30, 1, 21, 12) +
              4 * g(28, 15, 20, 8) +
              3 * g(29, -1, 13, 5) -
              1.7 * g(30, -2 + 0.008 * (d - 29) ** 2, 13, 1.3) +
              // Bridge, nose tip, alae and nostrils.
              14 * g(0, -8, 8, 25) +
              18 * g(0, -25, 10, 10) +
              8 * g(11, -29, 5, 5) -
              4 * g(8, -31, 3, 2) +
              // Philtrum, lips and chin.
              3 * g(0, -43, 22, 15) -
              1.6 * g(0, -37, 3, 6) +
              3 * g(5, -46, 12, 3.5) +
              3.5 * g(0, -52, 14, 4) -
              2.8 * g(0, -49 + 0.006 * d * d, 17, 1.2) +
              4 * g(0, -68, 19, 10));
        }
        positions.push(x, y, z);
        if (r < rows) {
          const k = r * sides + i,
            l = r * sides + ((i + 1) % sides);
          triangles.push(k, l, k + sides, l, l + sides, k + sides);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(positions, 3),
    );
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, stone);
    mesh.receiveShadow = true;
    head.add(mesh);
  }
  build(
    [
      [-86, 0, 37, 37],
      [-82, 19, 49, 19],
      [-74, 34, 55, -5],
      [-56, broad ? 52 : 46, 57, -42],
      [-34, 57, 59, -75],
      [-10, 65, 61, -88],
      [14, 65, 61, -93],
      [44, 65, 59, -88],
      [72, 59, 49, -73],
      [92, 42, 32, -55],
      [103, 21, 12, -33],
      [106, 0, -10, -10],
    ],
    true,
  );
  build([
    [-255, 210, 90, -125],
    [-204, 193, 84, -114],
    [-164, 148, 67, -99],
    [-140, 84, 47, -88],
    [-124, 53, 34, -73],
    [-105, 42, 24, -65],
    [-77, 40, 19, -64],
    [-39, 45, 20, -70],
  ]);
  for (const side of [-1, 1]) {
    const ear = new T.Mesh(new T.SphereGeometry(1, 36, 28), stone);
    ear.position.set(side * 64, -12, -21);
    ear.scale.set(9, 24, 13);
    ear.rotation.x = -0.21;
    ear.rotation.z = -side * 0.16;
    ear.receiveShadow = true;
    head.add(ear);
  }
  return head;
}

export default function Bust({
  model,
  angle,
  product,
  blue = false,
  portrait = false,
}: {
  model: Model;
  angle: number;
  product: Product;
  blue?: boolean;
  portrait?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rig = useRef<{ root: T.Group; draw: () => void } | undefined>(
    undefined,
  );
  const [failed, fail] = useState(false);
  useEffect(() => {
    const node = canvas.current;
    if (!node || failed) return;
    let studio: ReturnType<typeof createStudio>;
    try {
      studio = createStudio(node, true);
    } catch {
      fail(true);
      return;
    }
    const lost = () => fail(true);
    node.addEventListener("webglcontextlost", lost);
    const { renderer, scene } = studio;
    renderer.toneMappingExposure = 0.82;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    scene.environmentIntensity = 0.26;
    const keys = scene.children.filter((l) => l instanceof T.DirectionalLight);
    const key = keys[0] as T.DirectionalLight;
    key.position.set(-108, 150, 300);
    key.intensity = 4.2;
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -150,
      right: 150,
      top: 170,
      bottom: -170,
      near: 30,
      far: 650,
    });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = 0.4;
    key.shadow.radius = 5;
    key.shadow.intensity = 0.55;
    (keys[1] as T.DirectionalLight).intensity = 0.38;
    const rim = new T.DirectionalLight(0xfff6df, 4);
    rim.position.set(120, 80, -140);
    scene.add(rim);
    const camera = new T.OrthographicCamera(-180, 180, 160, -160, 1, 1000);
    const root = new T.Group();
    root.rotation.y = angle;
    scene.add(root);
    const draw = () => {
      renderer.render(scene, camera);
      node.dataset.ready = "true";
    };
    rig.current = { root, draw };
    const resize = () => {
      const w = node.clientWidth,
        h = node.clientHeight;
      if (!w || !h) return;
      const size = Math.max(portrait ? 330 : 316, (205 * h) / w);
      camera.position.set(0, portrait ? -35 : -26, 500);
      camera.left = (-size * w) / h / 2;
      camera.right = -camera.left;
      camera.top = size / 2;
      camera.bottom = -size / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      draw();
    };
    const obs = new ResizeObserver(resize);
    obs.observe(node);
    resize();
    return () => {
      node.removeEventListener("webglcontextlost", lost);
      rig.current = undefined;
      obs.disconnect();
      key.shadow.dispose();
      studio.dispose();
    };
  }, [portrait, failed]);
  useEffect(() => {
    const scene = rig.current;
    if (!scene) return;
    const head = sculpture(model);
    scene.root.add(head);
    scene.draw();
    return () => {
      scene.root.remove(head);
      disposeObject(head);
    };
  }, [model, portrait, failed]);
  useEffect(() => {
    const scene = rig.current;
    if (!scene) return;
    const specs = createFrameModel(product, true, blue);
    specs.position.z = 73;
    specs.traverse((o) => {
      if (o instanceof T.Mesh && !o.name.startsWith("lens-"))
        o.castShadow = true;
    });
    scene.root.add(specs);
    scene.draw();
    return () => {
      scene.root.remove(specs);
      disposeObject(specs);
    };
  }, [product.id, blue, portrait, failed]);
  useEffect(() => {
    const scene = rig.current;
    if (!scene) return;
    const start = performance.now(),
      from = scene.root.rotation.y;
    const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    function turn(t: number) {
      const progress = instant
        ? 1
        : Math.min(1, Math.max(0, (t - start) / 340));
      scene!.root.rotation.y = angle + (from - angle) * (1 - progress) ** 3;
      scene!.draw();
      if (progress < 1) id = requestAnimationFrame(turn);
    }
    turn(start);
    return () => cancelAnimationFrame(id);
  }, [angle, failed]);
  return failed ? (
    <FrameDrawing item={product} blue={blue} />
  ) : (
    <canvas
      className="bust"
      ref={canvas}
      role="img"
      aria-label={model + " wearing " + product.name + " in the fitting studio"}
    />
  );
}

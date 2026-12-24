import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { makeCharacter, type Style } from "./characterModel";
import { createStudio, disposeObject } from "./frames3d";
import type { Product } from "./data";

export default function Character({
  style,
  product,
  playing = true,
  portrait = false,
  angle = 0,
}: {
  style: Style;
  product: Product;
  playing?: boolean;
  portrait?: boolean;
  angle?: number;
}) {
  const targetAngle = useRef(angle);
  targetAngle.current = angle;
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useRef(playing);
  motion.current = playing;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let studio: ReturnType<typeof createStudio>;
    try {
      studio = createStudio(node, true);
    } catch {
      setFailed(true);
      return;
    }
    const { renderer, scene } = studio;
    renderer.toneMappingExposure = 0.86;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    scene.environmentIntensity = 0.62;
    const key = scene.children.find((o) => o instanceof THREE.DirectionalLight);
    if (key instanceof THREE.DirectionalLight) {
      key.position.set(-130, 160, 180);
      key.intensity = 3.2;
    }
    const rim = new THREE.DirectionalLight(0xffdfaa, 3.8);
    rim.position.set(-50, 90, -110);
    scene.add(rim);
    const camera = new THREE.OrthographicCamera(-140, 140, 160, -160, 1, 1300);
    camera.position.set(0, -12, 610);
    const { root, head, eyeGroups, pupils } = makeCharacter(style, product);
    root.rotation.y = portrait ? -0.16 : targetAngle.current;
    scene.add(root);
    function render() {
      renderer.render(scene, camera);
    }
    function resize() {
      if (!node?.clientWidth || !node.clientHeight) return;
      const { clientWidth: w, clientHeight: h } = node;
      const aspect = w / h;
      const height = Math.max(
        portrait ? 374 : 318,
        (portrait ? 218 : 245) / aspect,
      );
      const top = portrait ? 180 : 162;
      camera.position.y = top - height / 2;
      Object.assign(camera, {
        left: (-height * aspect) / 2,
        right: (height * aspect) / 2,
        top: height / 2,
        bottom: -height / 2,
      });
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      render();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    const target = new THREE.Vector2();
    const gaze = new THREE.Vector2();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function move(e: PointerEvent) {
      const rect = node!.getBoundingClientRect();
      target.set(
        THREE.MathUtils.clamp(
          ((e.clientX - rect.x) / rect.width) * 2 - 1,
          -1,
          1,
        ),
        THREE.MathUtils.clamp(
          1 - ((e.clientY - rect.y) / rect.height) * 2,
          -1,
          1,
        ),
      );
    }
    function reset() {
      target.set(0, 0);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("blur", reset);
    let raf = 0,
      last = 0,
      blink = 1;
    function tick(time: number) {
      raf = requestAnimationFrame(tick);
      if (!motion.current || document.hidden || time - last < 33) return;
      const turn = (portrait ? -0.16 : targetAngle.current) - root.rotation.y;
      if (reduced.matches) {
        if (turn || blink !== 1 || gaze.lengthSq()) {
          root.rotation.y += turn;
          head.rotation.set(0, 0, 0);
          gaze.set(0, 0);
          blink = 1;
          for (const pupil of pupils) pupil.position.set(0, 0, 0);
          for (const eye of eyeGroups) eye.scale.y = 1;
          render();
        }
        return;
      }
      const delta = Math.min(0.1, (time - last) / 1000);
      last = time;
      const phase = time % 5200;
      const openness =
        phase < 190 ? Math.max(0.08, Math.abs(phase - 95) / 95) : 1;
      if (
        !turn &&
        openness === blink &&
        target.distanceToSquared(gaze) < 0.00001
      )
        return;
      root.rotation.y +=
        Math.abs(turn) < 0.001 ? turn : turn * (1 - Math.exp(-11 * delta));
      blink = openness;
      gaze.lerp(target, 1 - Math.exp(-8 * delta));
      for (const pupil of pupils)
        pupil.position.set(gaze.x * 2.6, gaze.y * 1.9, 0);
      for (const eye of eyeGroups) eye.scale.y = blink;
      head.rotation.y = gaze.x * 0.18;
      head.rotation.x = -gaze.y * 0.1;
      head.rotation.z = portrait ? 0.055 : -gaze.x * 0.035;
      render();
    }
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", reset);
      disposeObject(root);
      studio.dispose();
    };
  }, [style, product.id, portrait]);
  if (failed) return <span>3D preview unavailable</span>;
  return (
    <canvas
      className="opt-character"
      role="img"
      aria-label="Cartoon character with eyes following the cursor and selectable 3D glasses"
      ref={canvas}
    />
  );
}

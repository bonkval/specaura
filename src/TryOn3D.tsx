import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  createFrameModel,
  createStudio,
  disposeObject,
  type FramePose,
} from "./frames3d";
import type { Product } from "./data";
export default function TryOn3D({
  product,
  pose,
  fit = 1,
}: {
  product: Product;
  fit?: number;
  pose: React.RefObject<FramePose>;
}) {
  const fitRef = useRef(fit);
  fitRef.current = fit;
  const canvas = useRef<HTMLCanvasElement>(null),
    host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!canvas.current || !host.current) return;
    let studio: ReturnType<typeof createStudio>;
    try {
      studio = createStudio(canvas.current, true);
    } catch {
      setFailed(true);
      return;
    }
    const model = createFrameModel(product, true);
    studio.scene.add(model);
    const occluder = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      new THREE.MeshBasicMaterial({ colorWrite: false }),
    );
    occluder.scale.set(60, 83, 59);
    occluder.position.set(0, -5, -65);
    model.add(occluder);
    occluder.renderOrder = -1;
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
    camera.position.z = 600;
    let width = 1,
      height = 1,
      raf = 0;
    const resize = () => {
      if (!host.current) return;
      const bounds = host.current.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();
      studio.renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host.current);
    resize();
    function tick() {
      const p = pose.current;
      model.visible = p.visible;
      model.position.set((p.x - 0.5) * width, (0.5 - p.y) * height, 0);
      model.scale.setScalar(
        (p.scale * width * fitRef.current) / model.userData.lensCentreDistance,
      );
      model.quaternion.copy(p.rotation);
      studio.renderer.render(studio.scene, camera);
      raf = requestAnimationFrame(tick);
    }
    tick();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      disposeObject(model);
      studio.dispose();
    };
  }, [product.id, pose]);
  return (
    <div className="tryon-webgl" ref={host}>
      {failed ? <span>3D preview unavailable</span> : <canvas ref={canvas} />}
    </div>
  );
}

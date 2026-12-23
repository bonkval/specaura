import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createFrameModel, createStudio, disposeObject } from "./frames3d";
import { framePreview } from "./framePreview";
import { fitFrameView } from "./frameFraming";
import type { Product } from "./data";
export default function Frame({
  product,
  flat = false,
  interactive = false,
}: {
  product: Product;
  flat?: boolean;
  interactive?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    host = useRef<HTMLDivElement>(null),
    studioRef = useRef<ReturnType<typeof createStudio> | null>(null),
    pivotRef = useRef<THREE.Group | null>(null),
    renderRef = useRef(() => {});
  const [failed, setFailed] = useState(false),
    [image, setImage] = useState("");
  useEffect(() => {
    if (interactive) return;
    try {
      setImage(framePreview(product, flat));
    } catch {
      setFailed(true);
    }
  }, [product.id, flat, interactive]);
  useEffect(() => {
    if (!interactive || !canvas.current || !host.current) return;
    let studio: ReturnType<typeof createStudio>;
    try {
      studio = createStudio(canvas.current);
    } catch {
      setFailed(true);
      return;
    }
    studioRef.current = studio;
    const pivot = new THREE.Group();
    pivot.rotation.set(0.16, -0.44, -0.035);
    pivotRef.current = pivot;
    studio.scene.add(pivot);
    const camera = new THREE.OrthographicCamera(-105, 105, 48, -48, 0.1, 1000);
    camera.position.z = 350;
    let aspect = 1;
    const render = () => {
      if (pivot.children.length) {
        Object.assign(camera, fitFrameView(pivot, aspect));
        camera.updateProjectionMatrix();
      }
      studio.renderer.render(studio.scene, camera);
    };
    renderRef.current = render;
    const resize = () => {
      if (!host.current) return;
      const { width, height } = host.current.getBoundingClientRect();
      if (!width || !height) return;
      aspect = width / height;
      studio.renderer.setSize(width, height, false);
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host.current);
    resize();
    let dragging = false,
      lastX = 0,
      lastY = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.current?.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      pivot.rotation.y += (e.clientX - lastX) * 0.012;
      pivot.rotation.x = THREE.MathUtils.clamp(
        pivot.rotation.x + (e.clientY - lastY) * 0.008,
        -0.5,
        0.65,
      );
      lastX = e.clientX;
      lastY = e.clientY;
      render();
    };
    const up = () => {
      dragging = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        pivot.rotation.y += e.key === "ArrowLeft" ? -0.15 : 0.15;
        render();
      }
    };
    const el = canvas.current;
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", key);
    return () => {
      observer.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", key);
      studioRef.current = null;
      pivotRef.current = null;
      studio.dispose();
    };
  }, [interactive]);
  useEffect(() => {
    const pivot = pivotRef.current;
    if (!interactive || !pivot) return;
    const model = createFrameModel(product);
    model.position.z = 38;
    pivot.add(model);
    renderRef.current();
    return () => {
      pivot.remove(model);
      disposeObject(model);
    };
  }, [product.id, interactive]);
  return (
    <div
      ref={host}
      className={"frame frame-3d " + (flat ? "flat" : "")}
      role="img"
      aria-label={`${product.color} ${product.shape} 3D glasses`}
    >
      {failed ? (
        <span>3D preview unavailable</span>
      ) : interactive ? (
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label={`Rotate ${product.name}`}
          style={{ cursor: "grab" }}
        />
      ) : image ? (
        <img src={image} alt="" />
      ) : null}
    </div>
  );
}

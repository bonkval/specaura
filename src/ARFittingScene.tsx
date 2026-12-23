import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import * as THREE from "three";
import { createFrameModel, createStudio, disposeObject } from "./frames3d";
import { FRAME_LENS_CENTRE_DISTANCE } from "./frameDesign";
import { products, type Product } from "./data";
// Eye anchors belong to the fictional illustration, never to a saved camera image.
export const ILLUSTRATION_EYES = {
  left: { x: 0.407652, y: 0.364951 },
  right: { x: 0.589764, y: 0.364966 },
};
export default function ARFittingScene({
  product,
  onProductChange,
}: {
  product: Product;
  onProductChange: (product: Product) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    host = useRef<HTMLDivElement>(null),
    characterRef = useRef<THREE.Group | null>(null),
    renderRef = useRef(() => {}),
    motion = useRef(true),
    pointer = useRef<{ x: number; y: number } | null>(null);
  const [playing, setPlaying] = useState(
      () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [failed, setFailed] = useState(false);
  motion.current = playing;
  useEffect(() => {
    if (!canvas.current || !host.current) return;
    let studio: ReturnType<typeof createStudio>;
    try {
      studio = createStudio(canvas.current);
    } catch {
      setFailed(true);
      return;
    }
    const character = new THREE.Group();
    characterRef.current = character;
    studio.scene.add(character);
    let disposed = false,
      raf = 0,
      last = 0;
    const gaze = { value: new THREE.Vector2() };
    const camera = new THREE.OrthographicCamera(-100, 100, 82, -82, 0.1, 1000);
    camera.position.z = 350;
    const render = () => studio.renderer.render(studio.scene, camera);
    renderRef.current = render;
    const texture = new THREE.TextureLoader().load(
      "/images/ar-character-cutout.png",
      (image) => {
        if (disposed) {
          image.dispose();
          return;
        }
        image.colorSpace = THREE.SRGBColorSpace;
        const material = new THREE.MeshBasicMaterial({
          map: image,
          toneMapped: false,
          transparent: true,
          depthWrite: false,
        });
        // Deform only the eye interiors. Head, eyelids and glasses stay fixed.
        material.onBeforeCompile = (shader) => {
          shader.uniforms.eyeGaze = gaze;
          shader.fragmentShader =
            "uniform vec2 eyeGaze;\n" + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            `#ifdef USE_MAP
              vec2 eyeUv = vMapUv;
              float maskLeft = 1.0 - smoothstep(0.52, 1.0, length((eyeUv - vec2(${ILLUSTRATION_EYES.left.x}, ${1 - ILLUSTRATION_EYES.left.y})) / vec2(0.047, 0.019)));
              float maskRight = 1.0 - smoothstep(0.52, 1.0, length((eyeUv - vec2(${ILLUSTRATION_EYES.right.x}, ${1 - ILLUSTRATION_EYES.right.y})) / vec2(0.047, 0.019)));
              eyeUv -= eyeGaze * vec2(0.009, 0.0045) * max(maskLeft, maskRight);
              diffuseColor *= texture2D(map, eyeUv);
            #endif`,
          );
        };
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(112, 140),
          material,
        );
        plane.renderOrder = -1;
        character.add(plane);
        render();
      },
      undefined,
      () => setFailed(true),
    );
    const teal = new THREE.MeshBasicMaterial({
      color: "#087b71",
      transparent: true,
      opacity: 0.65,
    });
    const leftX = (ILLUSTRATION_EYES.left.x - 0.5) * 112,
      rightX = (ILLUSTRATION_EYES.right.x - 0.5) * 112,
      eyeY = (0.5 - ILLUSTRATION_EYES.left.y) * 140;
    for (const x of [leftX, rightX]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.25, 0.1, 8, 40),
        teal,
      );
      ring.position.set(x, eyeY, 6);
      character.add(ring);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), teal);
      dot.position.set(x, eyeY, 6.1);
      character.add(dot);
    }
    const mid = (leftX + rightX) / 2,
      halfWidth = (rightX - leftX) * 1.12;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const x = mid + sx * halfWidth,
          y = eyeY + sy * 10.5;
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(x - sx * 3, y, 6),
            new THREE.Vector3(x, y, 6),
            new THREE.Vector3(x, y - sy * 3, 6),
          ]),
          new THREE.LineBasicMaterial({
            color: "#087b71",
            transparent: true,
            opacity: 0.45,
          }),
        );
        character.add(line);
      }
    const resize = () => {
      if (!host.current) return;
      const { width, height } = host.current.getBoundingClientRect();
      if (!width || !height) return;
      const halfWidth = (82 * width) / height;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.updateProjectionMatrix();
      studio.renderer.setSize(width, height, false);
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host.current);
    resize();
    function tick(time: number) {
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      const p = motion.current ? pointer.current : null;
      const targetX = p?.x ?? 0,
        targetY = -(p?.y ?? 0);
      const blend = 1 - Math.exp(-18 * dt);
      const previousX = gaze.value.x,
        previousY = gaze.value.y;
      gaze.value.x += (targetX - gaze.value.x) * blend;
      gaze.value.y += (targetY - gaze.value.y) * blend;
      if (
        Math.abs(previousX - gaze.value.x) +
          Math.abs(previousY - gaze.value.y) >
        0.000001
      )
        render();
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      characterRef.current = null;
      texture.dispose();
      disposeObject(character);
      character.traverse((o) => {
        if (o instanceof THREE.Line) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      studio.dispose();
    };
  }, []);
  useEffect(() => {
    const character = characterRef.current;
    if (!character) return;
    const glasses = createFrameModel(product, true);
    const span = (ILLUSTRATION_EYES.right.x - ILLUSTRATION_EYES.left.x) * 112;
    glasses.scale.setScalar(span / FRAME_LENS_CENTRE_DISTANCE);
    glasses.position.set(
      ((ILLUSTRATION_EYES.left.x + ILLUSTRATION_EYES.right.x) / 2 - 0.5) * 112,
      (0.5 - (ILLUSTRATION_EYES.left.y + ILLUSTRATION_EYES.right.y) / 2) * 140,
      3.7,
    );
    character.add(glasses);
    renderRef.current();
    return () => {
      character.remove(glasses);
      disposeObject(glasses);
    };
  }, [product.id]);
  return (
    <div
      className="ar-illustration"
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return;
        const bounds = e.currentTarget.getBoundingClientRect();
        pointer.current = {
          x: THREE.MathUtils.clamp(
            ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
            -1,
            1,
          ),
          y: THREE.MathUtils.clamp(
            ((e.clientY - bounds.top) / bounds.height) * 2 - 1,
            -1,
            1,
          ),
        };
      }}
      onPointerLeave={() => (pointer.current = null)}
    >
      <div className="ar-avatar-stage" ref={host}>
        {failed ? (
          <div className="ar-fallback">AR fitting illustration unavailable</div>
        ) : (
          <canvas
            ref={canvas}
            role="img"
            aria-label="Cartoon character with eyes following the cursor and selectable 3D glasses"
          />
        )}
      </div>
      <span className="ar-session-label">
        <i /> AR fitting
      </span>
      <div className="ar-illustration-footer">
        <div className="ar-style-picker" aria-label="Illustration frames">
          {products.map((p) => (
            <button
              key={p.id}
              aria-label={`Preview ${p.name} on avatar`}
              aria-pressed={p.id === product.id}
              onClick={() => onProductChange(p)}
            >
              <span style={{ background: p.hex }} />
            </button>
          ))}
        </div>
        <button
          className="ar-motion-toggle"
          aria-label={playing ? "Pause eye tracking" : "Resume eye tracking"}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import {
  Camera as CameraIcon,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { products, type Product } from "./data";
import { designName } from "./variants";
import Frame from "./Frame";
import { useDialog } from "./useDialog";
import * as THREE from "three";
import TryOn3D from "./TryOn3D";
import type { FramePose } from "./frames3d";
import WindowControls from "./WindowControls";
import { estimateFaceFit } from "./faceFit";
import { createActor } from "xstate";
import { guide, sample } from "../capture/guide";
export default function Camera({
  guided = false,
  suggest,
  close,
  initialProduct,
  previewDesigns,
}: {
  guided?: boolean;
  suggest?: (label: string) => void;
  close: () => void;
  initialProduct?: Product;
  previewDesigns?: Product[];
}) {
  const [minimized, setMinimized] = useState(false),
    [zoomed, setZoomed] = useState(false);
  useDialog(!minimized);
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    generation = useRef(0),
    tracker = useRef<FaceLandmarker | null>(null),
    raf = useRef(0);
  const pose = useRef<FramePose>({
    x: 0.5,
    y: 0.5,
    scale: 0.5,
    rotation: new THREE.Quaternion(),
    visible: false,
  });
  const [status, setStatus] = useState("Camera is off"),
    [active, setActive] = useState(false),
    [loading, setLoading] = useState(false),
    [product, setProduct] = useState(initialProduct || products[0]),
    [fit, setFit] = useState(1);
  const [flow] = useState(() => createActor(guide));
  const [step, setStep] = useState("front");
  const previews = previewDesigns ?? products;
  const [first, setFirst] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const pageSize = 4;
  function browse(step: number) {
    const next = (first + step * pageSize + previews.length) % previews.length;
    setFirst(next);
    if (strip.current) strip.current.scrollLeft = 0;
  }
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    if (!guided) return;
    const subscription = flow.subscribe((state) =>
      setStep(String(state.value)),
    );
    flow.start();
    let timer: number;
    function reset() {
      clearTimeout(timer);
      timer = window.setTimeout(close, 120000);
    }
    function hidden() {
      if (document.hidden) close();
    }
    reset();
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", close);
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    return () => {
      subscription.unsubscribe();
      flow.stop();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", close);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
    };
  }, []);
  function stop() {
    flow.send({ type: "STOP" });
    setLabel(null);
    generation.current++;
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    tracker.current?.close();
    tracker.current = null;
    if (video.current) video.current.srcObject = null;
    pose.current.visible = false;
    setActive(false);
    setLoading(false);
    setStatus("Camera is off");
  }
  useEffect(
    () => () => {
      generation.current++;
      cancelAnimationFrame(raf.current);
      stream.current?.getTracks().forEach((t) => t.stop());
      tracker.current?.close();
      pose.current.visible = false;
    },
    [],
  );
  async function start() {
    flow.send({ type: "RETRY" });
    const token = ++generation.current;
    setLoading(true);
    setStatus("Starting camera…");
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          "Camera access is unavailable. Use localhost or a secure connection.",
        );
      const media = await navigator.mediaDevices.getUserMedia({
        video: { width: 960, height: 720, facingMode: { ideal: "user" } },
        audio: false,
      });
      if (token !== generation.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      if (!video.current) return;
      video.current.srcObject = media;
      await video.current.play();
      if (token !== generation.current) return;
      if (video.current.parentElement)
        video.current.parentElement.style.aspectRatio = String(
          video.current.videoWidth / video.current.videoHeight,
        );
      media.getVideoTracks().forEach(
        (track) =>
          (track.onended = () => {
            stop();
            setStatus("Camera disconnected. Reconnect it and try again.");
          }),
      );
      const { FilesetResolver, FaceLandmarker } =
        await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks("/wasm");
      const face = await FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: "/models/face_landmarker.task" },
        runningMode: "VIDEO",
        numFaces: 1,
      });
      if (token !== generation.current) {
        face.close();
        return;
      }
      tracker.current = face;
      setActive(true);
      setLoading(false);
      let last = 0;
      let tracked = false;
      const tick = (time: number) => {
        if (token !== generation.current) return;
        const v = video.current;
        if (v && v.readyState >= 2 && time - last > 65) {
          last = time;
          try {
            const points = face.detectForVideo(v, time).faceLandmarks[0];
            if (points) {
              const { x, y, scale, rotation } = estimateFaceFit(
                points,
                v.videoWidth,
                v.videoHeight,
              );
              const p = pose.current,
                a = tracked ? 0.38 : 1;
              p.x += (x - p.x) * a;
              p.y += (y - p.y) * a;
              p.scale += (scale - p.scale) * a;
              p.rotation.slerp(rotation, a);
              p.visible = true;
              tracked = true;
              if (guided) {
                const turn =
                  Math.abs(points[1].x - (points[33].x + points[263].x) / 2) /
                  Math.max(0.01, Math.abs(points[33].x - points[263].x));
                if (turn < 0.12) flow.send({ type: "FRONT" });
                if (turn > 0.24) flow.send({ type: "SIDE" });
                const stage = flow.getSnapshot().value;
                const tone = sample(v, points[50].x, points[50].y);
                setLabel(tone);
                setStatus(
                  stage === "side"
                    ? "Turn slightly to the side"
                    : stage === "done" || stage === "manual"
                      ? tone
                        ? "Tracking active"
                        : "Adjust lighting for color suggestions"
                      : "Face the camera",
                );
              } else setStatus("Tracking active");
            } else {
              pose.current.visible = false;
              tracked = false;
              setLabel(null);
              flow.send({ type: "LOST" });
              setStatus("Face not found. Face the camera in even lighting.");
            }
          } catch {
            pose.current.visible = false;
            setLabel(null);
            setStatus("Tracking paused. Stop and restart the camera.");
          }
        }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    } catch (error) {
      if (token !== generation.current) return;
      stop();
      setStatus(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Camera permission denied. Allow access in browser settings or continue shopping."
          : error instanceof Error
            ? error.message
            : "Camera unavailable. Continue shopping or try again.",
      );
    }
  }
  if (minimized)
    return (
      <div className="camera-restore">
        <button onClick={() => setMinimized(false)}>
          <CameraIcon size={18} /> Fitting room
        </button>
        <button aria-label="Close try-on" onClick={close}>
          <X size={14} />
        </button>
      </div>
    );
  return (
    <div className="modal-backdrop">
      <section
        className={
          "camera-window photobooth-window " + (zoomed ? "camera-zoomed" : "")
        }
        role="dialog"
        aria-modal="true"
        aria-label="Virtual try-on"
      >
        {guided ? (
          <header className="guide-bar">
            <b>Virtual fitting room</b>
            <span>On-device preview</span>
          </header>
        ) : (
          <header className="window-bar">
            <WindowControls
              name="try-on"
              onClose={close}
              onMinimize={() => {
                stop();
                setMinimized(true);
              }}
              onZoom={() => setZoomed(!zoomed)}
              zoomed={zoomed}
            />
            <b>Fitting room</b>
            <span className="camera-toolbar-end">
              <CameraIcon size={15} />
            </span>
          </header>
        )}
        <div className="camera-preview" aria-busy={loading}>
          <div className="mirrored">
            <video ref={video} muted playsInline />
            {active && <TryOn3D product={product} pose={pose} fit={fit} />}
          </div>
          {!active && (
            <div className="camera-intro">
              <CameraIcon size={40} />
              <h2>{guided ? designName(product) : "Virtual try-on"}</h2>
              {guided && (
                <p>
                  <i
                    className="live-tint"
                    style={{ backgroundColor: product.hex }}
                  />{" "}
                  {product.color} · Face the camera in even light.
                </p>
              )}
            </div>
          )}
          {guided && active && (
            <>
              <div className="angle-progress" aria-label="Angle guide">
                {step === "manual" ? (
                  "Manual preview"
                ) : (
                  <>
                    <span data-complete={step === "side" || step === "done"}>
                      {step === "side" || step === "done" ? (
                        <Check size={15} />
                      ) : (
                        "1"
                      )}{" "}
                      Front
                    </span>
                    <span data-complete={step === "done"}>
                      {step === "done" ? <Check size={15} /> : "2"} Side
                    </span>
                  </>
                )}
              </div>
              <div className="camera-status">
                <span role="status">{status} </span>

                <button onClick={() => flow.send({ type: "RETRY" })}>
                  Retry
                </button>
                {step !== "manual" && step !== "done" && (
                  <button onClick={() => flow.send({ type: "SKIP" })}>
                    Skip angles
                  </button>
                )}
                {label && (
                  <button onClick={() => suggest?.(label)}>Use {label}</button>
                )}
              </div>
            </>
          )}
          {!(guided && active) && (
            <span className="camera-status" role="status">
              {status}
            </span>
          )}
        </div>
        {guided && (
          <div className="camera-designs">
            <small>Preview only · Your quote stays the same</small>
            <div>
              <button onClick={() => browse(-1)} aria-label="Previous designs">
                <ChevronLeft size={16} />
              </button>
              <span aria-live="polite">
                {first + 1}–{Math.min(first + pageSize, previews.length)} /{" "}
                {previews.length}
              </span>
              <button onClick={() => browse(1)} aria-label="More designs">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
        <div ref={strip} className="frame-strip photobooth-filmstrip">
          {(guided ? previews.slice(first, first + pageSize) : previews)
            .filter((p) => p.stock > 0)
            .map((p) => (
              <button
                aria-pressed={p.id === product.id}
                className={p.id === product.id ? "selected" : ""}
                key={p.id}
                onClick={() => setProduct(p)}
                aria-label={`Try ${p.name}`}
              >
                <Frame product={p} flat />
                <span>{guided ? designName(p) : p.name}</span>
              </button>
            ))}
        </div>
        <div className="photobooth-controls">
          <button className="photobooth-done" onClick={close}>
            Done
          </button>
          <button
            className={
              "shutter-control " + (active || loading ? "is-recording" : "")
            }
            aria-label={active || loading ? "Stop Camera" : "Start Camera"}
            onClick={active || loading ? stop : start}
          >
            <span className="shutter-ring">
              <span />
            </span>
            <span className="shutter-caption">
              {loading ? "Starting…" : active ? "Stop Camera" : "Start Camera"}
            </span>
          </button>
          <div className="camera-fit">
            <span>{guided ? designName(product) : product.name}</span>
            <div>
              <button
                aria-label="Decrease frame size"
                disabled={fit <= 0.85}
                onClick={() => setFit((v) => Math.max(0.85, v - 0.025))}
              >
                −
              </button>
              <button
                className="fit-value"
                aria-label="Reset frame size"
                onClick={() => setFit(1)}
              >
                {Math.round(fit * 100)}%
              </button>
              <button
                aria-label="Increase frame size"
                disabled={fit >= 1.1}
                onClick={() => setFit((v) => Math.min(1.1, v + 0.025))}
              >
                +
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

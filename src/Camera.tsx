import { useEffect, useRef, useState } from "react";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { Camera as CameraIcon, X } from "lucide-react";
import { products, type Product } from "./data";
import Frame from "./Frame";
import { useDialog } from "./useDialog";
import * as THREE from "three";
import TryOn3D from "./TryOn3D";
import type { FramePose } from "./frames3d";
import WindowControls from "./WindowControls";
import { estimateFaceFit } from "./faceFit";
export default function Camera({
  close,
  initialProduct,
}: {
  close: () => void;
  initialProduct?: Product;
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
  function stop() {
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
              setStatus("Tracking active");
            } else {
              pose.current.visible = false;
              tracked = false;
              setStatus("Face not found. Face the camera in even lighting.");
            }
          } catch {
            pose.current.visible = false;
            setStatus("Tracking paused. Stop and restart the camera.");
          }
        }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    } catch (error) {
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
        <div className="camera-preview">
          <div className="mirrored">
            <video ref={video} muted playsInline />
            {active && <TryOn3D product={product} pose={pose} fit={fit} />}
          </div>
          {!active && (
            <div className="camera-intro">
              <CameraIcon size={40} />
              <h2>Virtual try-on</h2>
            </div>
          )}
          <span className="camera-status" role="status">
            {status}
          </span>
        </div>
        <div className="frame-strip photobooth-filmstrip">
          {products
            .filter((p) => p.stock > 0)
            .map((p) => (
              <button
                className={p.id === product.id ? "selected" : ""}
                key={p.id}
                onClick={() => setProduct(p)}
                aria-label={`Try ${p.name}`}
              >
                <Frame product={p} flat />
                <span>{p.name}</span>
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
            <span>{product.name}</span>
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

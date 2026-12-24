import { createMachine } from "xstate";
export const guide = createMachine({
  initial: "front",
  on: { RETRY: ".front", SKIP: ".manual", STOP: ".off" },
  states: {
    front: { on: { FRONT: "side", LOST: "recover" } },
    side: { on: { SIDE: "done", LOST: "recover" } },
    recover: { on: { FRONT: "side" } },
    done: { on: { LOST: "recover" } },
    manual: {},
    off: {},
  },
});
export function sample(video: HTMLVideoElement, x: number, y: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 8;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(
    video,
    x * video.videoWidth - 8,
    y * video.videoHeight - 8,
    16,
    16,
    0,
    0,
    8,
    8,
  );
  const bytes = ctx.getImageData(0, 0, 8, 8).data;
  ctx.clearRect(0, 0, 8, 8);
  const values = [];
  const linear = (v: number) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const lab = (v: number) =>
    v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 4) {
    const [r, g, b] = [0, 1, 2].map((j) => linear(bytes[i + j] / 255));
    const Y = lab(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const Z = lab((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    values.push(116 * Y - 16);
    sum += 200 * (Y - Z);
  }
  bytes.fill(0);
  const light = values.reduce((a, b) => a + b) / 64;
  const deviation = Math.sqrt(
    values.reduce((a, b) => a + (b - light) ** 2, 0) / 64,
  );
  if (light < 25 + deviation || light > 90 - deviation) return null;
  return sum / 64 > 12 ? "warm" : sum / 64 < 3 ? "cool" : "neutral";
}

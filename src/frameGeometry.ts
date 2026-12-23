import * as THREE from "three";
export function contour(shape: string, inner = false, metal = false) {
  const path = new THREE.Shape();
  const k = inner ? (metal ? 0.96 : 0.88) : 1;
  if (shape === "Cat-eye") {
    path.moveTo(-31 * k, 21 * k);
    path.bezierCurveTo(-10 * k, 25 * k, 18 * k, 18 * k, 27 * k, 9 * k);
    path.bezierCurveTo(29 * k, -7 * k, 15 * k, -23 * k, -3 * k, -23 * k);
    path.bezierCurveTo(-22 * k, -24 * k, -28 * k, -3 * k, -31 * k, 21 * k);
    path.closePath();
    return path;
  }
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 96; i++) {
    const t = (i / 96) * Math.PI * 2;
    let x: number, y: number;
    if (shape === "Round") {
      x = 27 * Math.cos(t);
      y = 25 * Math.sin(t);
    } else if (shape === "Square") {
      x = 29 * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.38);
      y = 22 * Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.48);
    } else if (shape === "Cat-eye") {
      x = 29 * Math.cos(t);
      y =
        22 * Math.sin(t) +
        Math.max(0, -Math.cos(t)) * Math.max(0, Math.sin(t)) * 12;
    } else {
      const lower = Math.sin(t) < 0 ? 1.2 : 1;
      x = 28 * Math.cos(t) * (1 - 0.13 * Math.max(0, -Math.sin(t)));
      y = 22 * Math.sin(t) * lower + 3 * Math.cos(t);
    }
    pts.push(new THREE.Vector2(x * k, y * k));
  }
  path.setFromPoints(pts);
  path.closePath();
  return path;
}
export function tube(
  points: THREE.Vector3[],
  radius: number,
  material: THREE.Material,
) {
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      48,
      radius,
      10,
      false,
    ),
    material,
  );
  for (const point of [points[0], points[points.length - 1]]) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 8),
      material,
    );
    cap.position.copy(point);
    mesh.add(cap);
  }
  return mesh;
}
export function acetateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#341d12";
  ctx.fillRect(0, 0, 256, 256);
  let seed = 21;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 145; i++) {
    const x = rand() * 256,
      y = rand() * 256,
      r = 4 + rand() * 17;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(187,112,35,${0.25 + rand() * 0.55})`);
    g.addColorStop(0.6, "rgba(130,65,16,.45)");
    g.addColorStop(1, "rgba(60,25,5,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.018, 0.018);
  return texture;
}

import * as THREE from "three";
export function contour(shape: string, inner = false, metal = false) {
  const path = new THREE.Shape();
  const k = inner ? (metal ? 0.96 : 0.88) : 1;
  // Profiles are drawn from the wearer's right (screen left). Asymmetric
  // profiles are reflected for the opposite lens, including the mounting points.
  const move = (x: number, y: number) => path.moveTo(x * k, y * k);
  const curve = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x: number,
    y: number,
  ) => path.bezierCurveTo(x1 * k, y1 * k, x2 * k, y2 * k, x * k, y * k);
  if (shape === "Hexagon") {
    const corners = [
      [-29, 10],
      [-5, 25],
      [23, 18],
      [29, -7],
      [6, -25],
      [-23, -17],
    ];
    const turns = corners.map(([x, y]) => new THREE.Vector2(x * k, y * k));
    for (let i = 0; i < turns.length; i++) {
      const vertex = turns[i],
        before = vertex.clone().lerp(turns[(i + 5) % 6], 0.18),
        after = vertex.clone().lerp(turns[(i + 1) % 6], 0.18);
      if (!i) path.moveTo(before.x, before.y);
      else path.lineTo(before.x, before.y);
      path.quadraticCurveTo(vertex.x, vertex.y, after.x, after.y);
    }
    path.closePath();
    return path;
  }
  if (shape === "Browline") {
    move(-29, 14);
    curve(-21, 23, 13, 24, 27, 13);
    curve(30, 4, 24, -21, 2, -22);
    curve(-21, -23, -29, -6, -29, 14);
    path.closePath();
    return path;
  }
  if (shape === "Wayfarer") {
    move(-32, 18);
    curve(-27, 23, 20, 21, 27, 15);
    curve(31, 9, 25, -14, 18, -18);
    curve(11, -23, -12, -23, -19, -17);
    curve(-24, -12, -31, 7, -32, 18);
    path.closePath();
    return path;
  }
  if (shape === "Butterfly") {
    move(-32, 23);
    curve(-26, 32, 18, 19, 26, 6);
    curve(31, -3, 25, -22, 10, -25);
    curve(-5, -28, -22, -23, -27, -10);
    curve(-30, -2, -33, 14, -32, 20);
    path.closePath();
    return path;
  }
  if (shape === "Cushion") {
    move(-29, 9);
    curve(-29, 24, -13, 27, 6, 25);
    curve(24, 23, 30, 18, 28, 3);
    curve(26, -17, 21, -25, 4, -25);
    curve(-19, -26, -29, -17, -29, 9);
    path.closePath();
    return path;
  }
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
    } else if (shape === "Oval") {
      x = 29 * Math.cos(t);
      y = 17 * Math.sin(t);
    } else if (shape === "Rectangle" || shape === "Rimless") {
      const power = shape === "Rectangle" ? 0.33 : 0.58;
      x = 30 * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), power);
      y =
        (shape === "Rectangle" ? 14 : 17) *
        Math.sign(Math.sin(t)) *
        Math.pow(Math.abs(Math.sin(t)), power + 0.04);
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

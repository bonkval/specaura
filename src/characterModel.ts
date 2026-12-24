import * as THREE from "three";
import { createFrameModel } from "./frames3d";
import type { Product } from "./data";

export type Style = "bun" | "curls";
export function makeCharacter(style: Style, product: Product) {
  const root = new THREE.Group();
  const head = new THREE.Group();
  root.add(head);
  const curly = style === "curls";
  const skin = curly ? "#935034" : "#dc885e";
  const lip = curly ? "#531e1b" : "#8b332b";
  const hair = curly ? "#211722" : "#37202a";
  const strands = curly ? "#30202b" : "#4b2930";
  const shirt = curly ? "#c55834" : "#087771";
  const eyeGroups: THREE.Group[] = [];
  const pupils: THREE.Group[] = [];
  function clay(color: string, roughness = 0.67) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      envMapIntensity: 0.24,
    });
  }
  function oval(
    parent: THREE.Group,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 40, 32),
      clay(color),
    );
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.rotation.z = angle;
    parent.add(mesh);
    return mesh;
  }
  function line(
    parent: THREE.Group,
    color: string,
    path: number[][],
    radius: number,
  ) {
    const curve = new THREE.CatmullRomCurve3(
      path.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    );
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, radius, 12, false),
      clay(color),
    );
    parent.add(mesh);
    for (const p of [curve.getPoint(0), curve.getPoint(1)])
      oval(parent, color, p.x, p.y, p.z, radius, radius, radius);
    return mesh;
  }
  // Sweater, rolled neckline and shoulders
  oval(root, skin, 0, -86, -6, 26, 44, 25);
  oval(root, shirt, 0, -174, -16, 108, 79, 64);
  for (const side of [-1, 1]) {
    oval(root, shirt, side * 82, -181, -18, 37, 72, 44, side * 0.35);
  }
  oval(root, curly ? "#e67d50" : "#119087", 0, -103, -6, 43, 15, 42);
  oval(root, shirt, 0, -98, -6, 40, 14, 38);
  oval(root, "#ffe5c4", 0, -95, -6, 34, 12, 33);
  oval(root, skin, 0, -94, -6, 27, 12, 26);
  // Slightly flattened face, with full cheeks and a tapered chin.
  const face = oval(head, skin, 0, 8, 0, 69, 83, 63);
  const positions = face.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i),
      z = positions.getZ(i);
    const cheeks = Math.exp(-((y + 0.36) ** 2) / 0.09);
    positions.setXYZ(
      i,
      x * (1 + 0.065 * cheeks),
      y,
      z > 0 ? z * (1 + 0.12 * x * x + 0.05 * cheeks) : z,
    );
  }
  positions.needsUpdate = true;
  face.geometry.computeVertexNormals();
  oval(head, hair, 0, 38, -20, 76, 76, 64);
  if (curly) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 8; i++) {
        const t = (i - 3.5) * 0.36 + row * 0.09;
        const size = 17 + 3 * Math.cos(i * 7 + row);
        oval(
          head,
          i % 3 ? hair : strands,
          65 * Math.sin(t),
          52 + 20 * row + 9 * Math.cos(t) + 6 * Math.sin(4 * i),
          48 * Math.cos(t) - 22 * row,
          size,
          size * 1.15,
          size,
        );
      }
    }
  } else {
    oval(head, hair, 17, 112, -32, 40, 35, 39, -0.24);
    oval(head, strands, 28, 111, -15, 30, 31, 26, 0.15);
    oval(head, "#0e958d", 16, 92, -28, 36, 11, 38, -0.06);
    oval(head, hair, -25, 68, 29, 52, 31, 35, 0.45);
    oval(head, hair, 44, 63, 23, 36, 24, 38, -0.72);
    for (let i = 0; i < 3; i++) {
      oval(
        head,
        i === 1 ? strands : hair,
        -17 - i * 6,
        72 - i * 5,
        48 - i * 2,
        41,
        14,
        15,
        0.47,
      );
    }
    for (const side of [-1, 1]) {
      oval(head, hair, side * 64, 24, -8, 11, 39, 32, side * 0.13);
    }
  }
  for (const side of [-1, 1]) {
    oval(head, skin, side * 70, -11, -1, 13, 19, 13, -side * 0.24);
    oval(
      head,
      curly ? "#703721" : "#b45c43",
      side * 74,
      -10,
      9,
      6,
      10,
      3,
      -side * 0.24,
    );
    if (!curly) {
      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(8, 1.7, 12, 36),
        new THREE.MeshStandardMaterial({
          color: "#ffbb47",
          metalness: 0.67,
          roughness: 0.25,
        }),
      );
      hoop.position.set(side * 73, -30, 8);
      hoop.rotation.y = side * 0.48;
      head.add(hoop);
    }
    const eye = new THREE.Group();
    eye.position.set(side * 29, 1, 56);
    eye.rotation.y = side * 0.32;
    head.add(eye);
    eyeGroups.push(eye);
    oval(eye, "#fff7e6", 0, 0, 0, 14, 16, 7);
    const pupil = new THREE.Group();
    eye.add(pupil);
    pupils.push(pupil);
    oval(pupil, "#422222", -side * 1, 0, 5, 10.7, 13.4, 4);
    oval(pupil, "#160f1a", -side * 1, 1, 7, 8, 10, 3);
    oval(pupil, "#ffffff", -side - 3, 6, 9.5, 2.8, 3.2, 1.3);
    oval(pupil, "#ffeedc", -side + 4, -3, 9.5, 1.2, 1.2, 0.6);
    line(
      head,
      hair,
      [
        [side * 18, 29, 59],
        [side * 29, 33, 55],
        [side * 42, 30, 47],
      ],
      curly ? 3.8 : 2.9,
    );
    if (!curly)
      line(
        eye,
        hair,
        [
          [side * 11, 8, 4],
          [side * 16, 12, 3],
        ],
        1.2,
      );
    for (const [x, y] of [
      [36, -25],
      [42, -23],
      [40, -29],
    ]) {
      const depth = 65 * Math.sqrt(1 - ((y - 8) / 83) ** 2 - (x / 72) ** 2);
      oval(
        head,
        curly ? "#693728" : "#a94f34",
        side * x,
        y,
        depth + 1,
        1.3,
        1.2,
        1.4,
      );
    }
  }
  oval(head, skin, 0, -10, 62, 8, 10, 9);
  oval(head, curly ? "#985035" : "#dc8058", 0, -14, 64, 10, 7, 9);
  line(
    head,
    lip,
    [
      [-15, -32, 54],
      [-8, -36, 55],
      [0, -37, 55],
      [8, -36, 55],
      [15, -31, 54],
    ],
    1.65,
  );
  const glasses = createFrameModel(product, true);
  glasses.position.set(0, 0, 74);
  head.add(glasses);
  return { root, head, pupils, eyeGroups };
}

import * as THREE from "three";
import type { Product } from "./data";
import { contour, tube, acetateTexture } from "./frameGeometry";
export const FRAME_LENS_CENTRE_DISTANCE = 70;
type Join = { name: string; point: THREE.Vector3; rim: THREE.Mesh };
function ribbon(
  points: THREE.Vector3[],
  thickness: number,
  height: number,
  material: THREE.Material,
) {
  const curve = new THREE.CatmullRomCurve3(points),
    frames = curve.computeFrenetFrames(48, false),
    positions: number[] = [],
    indices: number[] = [];
  const sides = 16;
  for (let i = 0; i <= 48; i++) {
    const t = i / 48,
      p = curve.getPoint(t),
      taper = 1 - t * 0.42;
    for (let j = 0; j < sides; j++) {
      const angle = (j / sides) * Math.PI * 2,
        c = Math.cos(angle),
        s = Math.sin(angle);
      const u =
          Math.sign(c) * Math.pow(Math.abs(c), 0.45) * thickness * 0.5 * taper,
        v = Math.sign(s) * Math.pow(Math.abs(s), 0.45) * height * 0.5 * taper;
      const vertex = p
        .clone()
        .addScaledVector(frames.normals[i], u)
        .addScaledVector(frames.binormals[i], v);
      positions.push(vertex.x, vertex.y, vertex.z);
      if (i < 48) {
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides),
          d = (i + 1) * sides + j,
          e = (i + 1) * sides + ((j + 1) % sides);
        indices.push(a, d, b, b, d, e);
      }
    }
  }
  for (let j = 1; j < sides - 1; j++) {
    indices.push(0, j + 1, j);
    const end = 48 * sides;
    indices.push(end, end + j, end + j + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}
/** The connection points are sampled from the actual rim, never guessed offsets. */
export function createFrameModel(product: Product, tryOn = false) {
  const group = new THREE.Group();
  const metal = product.id === 1 || product.id === 4,
    mirrored = product.shape === "Cat-eye" || product.shape === "Aviator";
  const body = new THREE.MeshPhysicalMaterial({
    color: product.id === 3 ? "#171b23" : product.hex,
    metalness: metal ? 0.94 : 0.02,
    roughness: metal ? 0.18 : 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.15,
  });
  if (product.id === 2) {
    body.color.set("#fff");
    body.map = acetateTexture();
  }
  const edge = new THREE.MeshPhysicalMaterial({
    color:
      product.id === 2 ? "#60391f" : product.id === 3 ? "#1e2430" : product.hex,
    metalness: metal ? 0.9 : 0.02,
    roughness: 0.23,
    clearcoat: 1,
  });
  const hardware = new THREE.MeshStandardMaterial({
    color:
      product.id === 1 ? "#c9ac70" : product.id === 4 ? "#b7c0c8" : "#c6b99a",
    metalness: 0.96,
    roughness: 0.18,
  });
  const lens = new THREE.MeshPhysicalMaterial({
    color: "#dce7ed",
    roughness: 0.04,
    transparent: true,
    opacity: tryOn ? 0.07 : 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
    clearcoat: 1,
    envMapIntensity: 0.35,
  });
  const joins: Join[] = [];
  const rims = new Map<number, THREE.Mesh>();
  function point(side: number, hintX: number, hintY: number) {
    const points = contour(product.shape).getSpacedPoints(360);
    let best = new THREE.Vector3(),
      distance = Infinity;
    for (const p of points) {
      const x =
          (side === 1 && mirrored ? -p.x : p.x) * (metal ? 0.98 : 0.94) +
          side * 35,
        y = p.y * (metal ? 0.98 : 0.94);
      const d = Math.hypot(x - hintX, y - hintY);
      if (d < distance) {
        distance = d;
        best.set(x, y, metal ? -0.9 : 0.05);
      }
    }
    return best;
  }
  function connector(
    name: string,
    points: THREE.Vector3[],
    radius: number,
    material: THREE.Material = body,
    connectedRims: number[] = [],
  ) {
    const mesh = tube(points, radius, material);
    mesh.name = name;
    group.add(mesh);
    for (let i = 0; i < connectedRims.length; i++) {
      const endpoint = i === 0 ? points[0] : points[points.length - 1];
      joins.push({
        name,
        point: endpoint.clone(),
        rim: rims.get(connectedRims[i])!,
      });
    }
    return mesh;
  }
  for (const side of [-1, 1]) {
    const outline = contour(product.shape),
      hole = contour(product.shape, true, metal);
    outline.holes.push(new THREE.Path(hole.getPoints().reverse()));
    const rim = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, {
        depth: metal ? 1.8 : 4.5,
        bevelEnabled: true,
        bevelSegments: 5,
        steps: 1,
        bevelSize: metal ? 0.28 : 0.62,
        bevelThickness: metal ? 0.3 : 0.65,
        curveSegments: 48,
      }),
      [body, edge],
    );
    rim.name = `rim-${side}`;
    rim.position.set(side * 35, 0, -2);
    if (side === 1 && mirrored) rim.scale.x = -1;
    group.add(rim);
    rims.set(side, rim);
    const glass = new THREE.Mesh(
      new THREE.ShapeGeometry(contour(product.shape, true, metal), 48),
      lens,
    );
    glass.name = `lens-${side}`;
    glass.position.set(side * 35, 0, -0.07);
    if (side === 1 && mirrored) glass.scale.x = -1;
    group.add(glass);
  }
  const leftBridge = point(-1, -9, 7),
    rightBridge = point(1, 9, 7);
  connector(
    "bridge",
    [
      leftBridge,
      new THREE.Vector3(leftBridge.x * 0.55, metal ? 10 : 11, 1),
      new THREE.Vector3(0, metal ? 11 : 12, 2),
      new THREE.Vector3(rightBridge.x * 0.55, metal ? 10 : 11, 1),
      rightBridge,
    ],
    metal ? 1.25 : 2.6,
    body,
    [-1, 1],
  );
  if (product.shape === "Aviator") {
    const l = point(-1, -16, 20),
      r = point(1, 16, 20);
    connector(
      "brow-bar",
      [l, new THREE.Vector3(0, Math.max(l.y, r.y) + 1, 0), r],
      1,
      hardware,
      [-1, 1],
    );
  }
  for (const side of [-1, 1]) {
    const hingeStart = point(side, side * 66, 9),
      hingeEnd = hingeStart.clone().add(new THREE.Vector3(side * 7, 0, -3));
    connector(
      `endpiece-${side}`,
      [
        hingeStart,
        hingeStart.clone().add(new THREE.Vector3(side * 3, 0, -0.5)),
        hingeEnd,
      ],
      metal ? 1.4 : 2.6,
      body,
      [side],
    );
    const hinge = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, metal ? 3 : 4.8, 5),
      hardware,
    );
    hinge.name = `hinge-${side}`;
    hinge.position.copy(hingeEnd).add(new THREE.Vector3(0, 0, -1));
    group.add(hinge);
    const armPoints = [
      hingeEnd.clone(),
      hingeEnd.clone().add(new THREE.Vector3(side * 0.8, -0.3, -15)),
      new THREE.Vector3(side * 70, hingeEnd.y - 0.7, -67),
      new THREE.Vector3(side * 67, 4, -103),
      new THREE.Vector3(side * 63, -8, -120),
    ];
    const arm = metal
      ? tube(armPoints, 1.05, body)
      : ribbon(
          armPoints,
          product.id === 3 ? 4.2 : 3.4,
          product.id === 3 ? 5.5 : 4.4,
          body,
        );
    arm.name = `temple-${side}`;
    group.add(arm);
    const tipMaterial = new THREE.MeshPhysicalMaterial({
      color:
        product.id === 1
          ? "#514131"
          : product.id === 4
            ? "#363e46"
            : product.hex,
      roughness: 0.25,
      clearcoat: 0.8,
    });
    const tip = tube(
      [
        new THREE.Vector3(side * 67.2, 4.5, -102),
        new THREE.Vector3(side * 65.5, -1, -113),
        new THREE.Vector3(side * 62, -11, -123),
      ],
      metal ? 1.85 : 2.35,
      tipMaterial,
    );
    tip.name = `tip-${side}`;
    group.add(tip);
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.78, 0.35, 20),
      hardware,
    );
    screw.rotation.z = Math.PI / 2;
    screw.position.copy(hingeEnd).add(new THREE.Vector3(side * 1.9, 0, -1));
    group.add(screw);
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 1, 0.2),
      new THREE.MeshStandardMaterial({
        color: "#4b4b4b",
        metalness: 0.8,
        roughness: 0.3,
      }),
    );
    slit.position.copy(screw.position).add(new THREE.Vector3(side * 0.2, 0, 0));
    group.add(slit);
    if (!metal) {
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 1.6, 9),
        hardware,
      );
      plaque.position.set(
        hingeEnd.x + side * 1.7,
        hingeEnd.y - 0.4,
        hingeEnd.z - 13,
      );
      group.add(plaque);
      const rivet = point(side, side * 61, 12);
      for (const dy of [-1.25, 1.25]) {
        const pin = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 16, 10),
          hardware,
        );
        pin.scale.set(1, 0.65, 0.4);
        pin.position.copy(rivet).add(new THREE.Vector3(0, dy, 3.4));
        group.add(pin);
      }
    } else {
      const pad = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 16),
        new THREE.MeshPhysicalMaterial({
          color: "#e8d8c4",
          roughness: 0.16,
          transparent: true,
          opacity: 0.55,
          clearcoat: 1,
        }),
      );
      pad.scale.set(2, 3.7, 1.15);
      pad.position.set(side * 10.5, -5, -7);
      group.add(pad);
      const armAnchor = point(side, side * 10, -3);
      connector(
        `nose-pad-arm-${side}`,
        [armAnchor, new THREE.Vector3(side * 9, -4, -4), pad.position.clone()],
        0.5,
        hardware,
        [side],
      );
    }
  }
  group.userData.joins = joins;
  group.userData.lensCentreDistance = FRAME_LENS_CENTRE_DISTANCE;
  return group;
}

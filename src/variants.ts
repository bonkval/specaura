import { products, type Product } from "./data";

// Older orders and saved passports refer to these exact 32 identifiers.
const original = products.slice(0, 4);
const finishes: Record<string, string> = {
  Forest: "#245344",
  Wine: "#742338",
  Amber: "#b56f26",
  Slate: "#566473",
  Ocean: "#17466c",
  Rose: "#bb7977",
  Espresso: "#563427",
  Ink: "#181c23",
  Olive: "#687446",
  Honey: "#b97b33",
  Smoke: "#67656a",
  Plum: "#623850",
  Gold: "#b18944",
  Silver: "#8a959e",
  Copper: "#ae654b",
  Pearl: "#bcaea4",
  Jade: "#337369",
};
const classic = [
  "Forest",
  "Wine",
  "Amber",
  "Slate",
  "Ocean",
  "Rose",
  "Espresso",
];
type Design = {
  name: string;
  shape: string;
  material: string;
  price: number;
  size: [number, number, number];
  progressive: boolean;
  colors: [string, string, string, string];
};
// SKU order is persistent. Each group of four is one physical design.
const additions: Design[] = [
  {
    name: "The Editor",
    shape: "Browline",
    material: "Acetate & steel",
    price: 3490,
    size: [51, 19, 145],
    progressive: true,
    colors: ["Ink", "Espresso", "Forest", "Wine"],
  },
  {
    name: "The Prism",
    shape: "Hexagon",
    material: "Titanium",
    price: 3790,
    size: [50, 18, 140],
    progressive: true,
    colors: ["Rose", "Gold", "Slate", "Silver"],
  },
  {
    name: "The Willow",
    shape: "Oval",
    material: "Polished acetate",
    price: 2390,
    size: [50, 17, 140],
    progressive: false,
    colors: ["Olive", "Plum", "Honey", "Ink"],
  },
  {
    name: "The Coast",
    shape: "Wayfarer",
    material: "Satin acetate",
    price: 2990,
    size: [54, 18, 145],
    progressive: true,
    colors: ["Espresso", "Ink", "Ocean", "Amber"],
  },
  {
    name: "The Air",
    shape: "Rimless",
    material: "Titanium",
    price: 3890,
    size: [52, 17, 140],
    progressive: false,
    colors: ["Slate", "Silver", "Gold", "Copper"],
  },
  {
    name: "The Linear",
    shape: "Rectangle",
    material: "Slim acetate",
    price: 2190,
    size: [54, 16, 145],
    progressive: false,
    colors: ["Ocean", "Smoke", "Ink", "Wine"],
  },
  {
    name: "The Poem",
    shape: "Cushion",
    material: "Italian acetate",
    price: 3190,
    size: [52, 18, 140],
    progressive: true,
    colors: ["Smoke", "Jade", "Rose", "Espresso"],
  },
  {
    name: "The Bloom",
    shape: "Butterfly",
    material: "Sculpted acetate",
    price: 3590,
    size: [55, 16, 145],
    progressive: true,
    colors: ["Plum", "Honey", "Forest", "Ink"],
  },
];
export const catalogSize = 32 + additions.length * 4;
export function designName(p: Product) {
  return p.name.endsWith(" " + p.color)
    ? p.name.slice(0, -p.color.length - 1)
    : p.name;
}
export function variantFor(id: number): Product {
  if (!Number.isInteger(id) || id < 1 || id > catalogSize)
    throw Error("Unknown frame");
  if (id <= 32) {
    const base = original[(id - 1) % 4];
    const color = classic[Math.floor((id - 1) / 4) - 1];
    return {
      ...base,
      id,
      ...(color
        ? { name: base.name + " " + color, color, hex: finishes[color] }
        : {}),
    };
  }
  const design = additions[Math.floor((id - 33) / 4)];
  const offset = (id - 33) % 4;
  const color = design.colors[offset];
  const [lensWidthMm, bridgeMm, templeMm] = design.size;
  return {
    id,
    name: design.name + (offset ? " " + color : ""),
    shape: design.shape,
    color,
    hex: finishes[color],
    material: design.material,
    price: design.price,
    stock: 5,
    progressive: design.progressive,
    lensWidthMm,
    bridgeMm,
    templeMm,
  };
}

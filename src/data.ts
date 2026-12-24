export type Product = {
  id: number;
  name: string;
  shape: string;
  color: string;
  hex: string;
  price: number;
  stock: number;
  lensWidthMm?: number;
  bridgeMm?: number;
  templeMm?: number;
  progressive?: boolean;
  material: string;
};
export const products: Product[] = [
  {
    id: 1,
    name: "The Everyday",
    shape: "Round",
    color: "Champagne",
    hex: "#a78959",
    price: 2490,
    stock: 8,
    material: "Lightweight titanium",
  },
  {
    id: 2,
    name: "The Muse",
    shape: "Cat-eye",
    color: "Tortoiseshell",
    hex: "#74472f",
    price: 2890,
    stock: 5,
    material: "Polished acetate",
  },
  {
    id: 3,
    name: "The Architect",
    shape: "Square",
    color: "Midnight",
    hex: "#30343c",
    price: 3290,
    stock: 6,
    material: "Italian acetate",
  },
  {
    id: 4,
    name: "The Weekender",
    shape: "Aviator",
    color: "Silver",
    hex: "#8b969e",
    price: 2690,
    stock: 4,
    material: "Brushed stainless steel",
  },
];
export const money = (n: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(n);
export type Order = {
  id: string;
  productId: number;
  rx: boolean;
  lens: string;
  total: number;
  paid: number;
  patient: string;
  clinical: boolean;
  prep: boolean;
  quality: boolean;
  checks: boolean[];
  verified: boolean;
  released: boolean;
  code: string;
  timeline: string[];
  services: { type: string; notes: string; status: string }[];
};
export const seedOrder: Order = {
  id: "GO-1042",
  productId: 2,
  rx: true,
  lens: "Everyday clear",
  total: 4090,
  paid: 4090,
  patient: "Isabel Santos",
  clinical: true,
  prep: true,
  quality: true,
  checks: [true, true, true],
  verified: false,
  released: false,
  code: "482619",
  timeline: [
    "Preorder created · prescription v1",
    "Demo payment settled · PAY-1042",
    "Clinical review approved · prescription v1",
    "Preparation complete · work order v1",
    "Quality approved · prescription v1 / work order v1",
  ],
  services: [],
};
export function readStore<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem("specaura.v1." + key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

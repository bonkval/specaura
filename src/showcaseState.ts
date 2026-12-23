import { readStore, type Order, products } from "./data";
export const phases = [
  "Browse",
  "Try-on",
  "Compare",
  "Preorder",
  "Clinical",
  "Preparation",
  "Pickup",
  "After-care",
  "Security",
];
export const titles = [
  "Browse & preferences.",
  "Virtual try-on.",
  "Compare & quotes.",
  "Preorder & payment.",
  "Clinical review.",
  "Preparation & quality.",
  "Settlement & pickup.",
  "After-sales care.",
  "Prescription changes.",
];
export const subtitles = [
  "Shape, color, and fit. Start with what you like.",
  "An optional fitting room. Your camera, your choice.",
  "Compare selected frames and choose a quotation.",
  "Reserve your frame with a deposit.",
  "Confirm the lens choice before preparation.",
  "Prepare the order. Then approve the quality check.",
  "Settle the balance and verify collection.",
  "Keep adjustments and repairs linked to the original order.",
  "See how a prescription correction affects release.",
];
export type ShowcaseState = {
  selected: number[];
  focus: number;
  rx: boolean;
  quote: number;
  order: Order | null;
  services: { type: string; notes: string; status: string }[];
};
export const initialState: ShowcaseState = {
  selected: [1, 2, 3],
  focus: 1,
  rx: true,
  quote: 0,
  order: null,
  services: [],
};
export function loadShowcase() {
  const saved = readStore<ShowcaseState>("showcase", initialState);
  const ids = products.map((p) => p.id);
  return {
    ...saved,
    selected: saved.selected.filter((id) => ids.includes(id)),
    focus: ids.includes(saved.focus) ? saved.focus : 1,
  };
}
export function exampleOrder(phase = 0): Order {
  return {
    id: "GO-2048",
    productId: 1,
    rx: true,
    lens: "Everyday clear",
    total: 3690,
    paid: 1845,
    patient: "Alex Reyes",
    clinical: phase >= 5,
    prep: phase >= 6,
    quality: phase >= 6,
    checks: [false, false, false],
    verified: false,
    released: false,
    code: "482619",
    timeline: ["Demo preorder created", "Demo deposit paid · ₱1,845"],
    services: [],
  };
}
export const lensOptions = [
  { name: "Everyday clear", cost: 1200 },
  { name: "Blue-light filter", cost: 2200 },
  { name: "Photochromic", cost: 3500 },
];
export function chosenProducts(ids: number[]) {
  return products.filter((p) => ids.includes(p.id));
}

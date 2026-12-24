import { designName } from "./variants";
import type { Product } from "./data";
import "./finishes.css";

// Group on model identity, never on price or color. Keep the exact item ID
// for inventory, lens compatibility, saved comparisons and order requests.
export function groupDesigns(products: Product[]) {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const name = designName(product);
    const variants = groups.get(name) ?? [];
    variants.push(product);
    groups.set(name, variants);
  }
  return groups;
}

export function Finishes({
  item,
  items,
  onChoose,
}: {
  item: Product;
  items: Product[];
  onChoose: (item: Product) => void;
}) {
  if (items.length < 2) return null;
  return (
    <div
      className="finishes"
      role="group"
      aria-label={designName(item) + " colors"}
    >
      {items.map((p) => {
        const label = p.color + (p.stock ? "" : " · Sold out");
        return (
          <button
            key={p.id}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={p.id === item.id}
            disabled={!p.stock}
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key))
                return;
              e.preventDefault();
              const list = Array.from(
                e.currentTarget.parentElement!.querySelectorAll(
                  "button:not(:disabled)",
                ),
              ) as HTMLButtonElement[];
              const offset = e.key === "ArrowLeft" ? -1 : 1;
              const index =
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? list.length - 1
                    : (list.indexOf(e.currentTarget) + list.length + offset) %
                      list.length;
              list[index]?.focus();
              list[index]?.click();
            }}
            onClick={() => onChoose(p)}
          >
            <span
              style={{ backgroundColor: p.hex }}
              data-tortoise={p.color === "Tortoiseshell"}
            />
          </button>
        );
      })}
    </div>
  );
}

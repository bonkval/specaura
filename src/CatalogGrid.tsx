import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { money, type Product } from "./data";
import { designName } from "./variants";
import Frame from "./Frame";
import { Finishes } from "./Finishes";
type Props = {
  available: Product[];
  frame: Product;
  groups: Map<string, Product[]>;
  blue: boolean;
  choose: (id: number) => void;
  colorFor: (product: Product) => void;
  selectFor: (product: Product) => ReactNode;
};
export default function CatalogGrid({
  available,
  frame,
  groups,
  blue,
  choose,
  colorFor,
  selectFor,
}: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const signature = available.map(designName).join("|");
  // Scroll just this track. Focusing a swatch must not move the whole page.
  function scrollTo(index: number, instant = false) {
    const node = rail.current,
      card = node?.children.item(index);
    if (!node || !card || node.clientWidth >= node.scrollWidth) return;
    node.scrollTo({
      left:
        card.getBoundingClientRect().left -
        node.children[0].getBoundingClientRect().left,
      behavior:
        instant || matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
    });
  }
  useLayoutEffect(() => {
    const index = Math.max(
      0,
      available.findIndex((item) => item.id === frame.id),
    );
    function align() {
      scrollTo(index, true);
      setPosition(index);
    }
    align();
    window.addEventListener("resize", align);
    return () => window.removeEventListener("resize", align);
  }, [signature, frame.id]);
  function onScroll() {
    const node = rail.current;
    if (
      !node ||
      node.children.length < 2 ||
      node.clientWidth >= node.scrollWidth
    )
      return;
    const stride =
      node.children[1].getBoundingClientRect().left -
      node.children[0].getBoundingClientRect().left;
    if (stride > 0)
      setPosition(
        Math.min(
          available.length - 1,
          Math.max(0, Math.round(node.scrollLeft / stride)),
        ),
      );
  }
  return (
    <>
      <div className="designs" ref={rail} onScroll={onScroll}>
        {available.map((p) => (
          <article
            key={designName(p)}
            className="surface design"
            data-current={frame.id === p.id}
          >
            <button
              className="take"
              aria-pressed={frame.id === p.id}
              onClick={() => choose(p.id)}
            >
              <div className="photo">
                <Frame product={p} blue={frame.id === p.id && blue} />
                {p.stock <= 2 && <small>Only {p.stock} left</small>}
              </div>
              <div className="pair">
                <h3>{designName(p)}</h3>
                <b>{money(p.price)}</b>
              </div>
              <small>
                {p.color} · {p.shape}
              </small>
            </button>
            <footer className="pair">
              <Finishes
                item={p}
                items={groups.get(designName(p))!}
                onChoose={colorFor}
              />
              {selectFor(p)}
            </footer>
          </article>
        ))}
      </div>

      {available.length > 1 && (
        <div className="rail-controls" role="group" aria-label="Browse designs">
          <button
            aria-label="Previous design"
            disabled={!position}
            onClick={() => scrollTo(position - 1)}
          >
            <ChevronLeft size={17} />
          </button>
          <small aria-live="polite">
            {position + 1} of {available.length}
          </small>
          <button
            aria-label="Next design"
            disabled={position >= available.length - 1}
            onClick={() => scrollTo(position + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </>
  );
}

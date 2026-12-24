import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { money, type Product } from "./data";

const lines: Record<string, string> = {
  "cat-eye": "M2 5q10 5 20 0-2 14-10 14T2 5Z",
  aviator: "M3 13Q4 4 11 5q10 3 10 11-1 6-11 3-8-1-7-6Z",
  wayfarer: "M2 6q10-2 20 0l-3 11q-7 3-14 0Z",
  browline: "M3 7q9-5 18 0v5q-1 7-9 7t-9-7ZM2 9q10-5 20 0",
  rectangle: "M3 6h18v12H3z",
  rimless: "M3 7v5q0 6 6 6h6q6 0 6-6V7M2 9h2m16 0h2",
  butterfly: "M2 5q10 4 20 0l-2 10q-8 9-16 0Z",
  cushion: "M8 5h8q6 0 5 7t-9 7-9-7 5-7Z",
  hexagon: "M2 12l5-7h10l5 7-5 7H7Z",
  oval: "M4 12a8 10 0 1 0 16 0 8 10 0 1 0-16 0",
  square: "M4 4h16v16H4z",
  heart: "M3 10C0 1 10 1 12 6c2-5 12-5 9 4l-9 11Z",
  material: "m2 8 10-5 10 5-10 5Zm0 4 10 5 10-5M2 16l10 5 10-5",
  clear: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m4 0q0-4 4-5",
  blue: "M2 7q5-6 10 0t10 0M2 12q5-6 10 0t10 0M2 17q5-6 10 0t10 0",
  sun: "M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  progressive:
    "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M4 16q8-8 16 0M6 19q6-6 12 0",
  low: "M5 8v8m7-9v10m7-11v12",
  high: "M5 10v4m7-8v12m7-16v20",
  review: "M3 12q9-14 18 0-9 14-18 0ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  quote: "M5 3h14v18l-4-2-3 2-3-2-4 2Zm4 5h6m-6 4h5",
  reserved: "M6 3h12v18l-6-5-6 5Z",
  prepared: "M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4m-9 4v10M8 5l9 4",
  quality: "m12 2 9 4q0 12-9 16Q3 18 3 6Zm-4 9 3 3 5-5",
  pickup: "M5 8h14l2 13H3Zm4 2V6a3 3 0 1 1 6 0v4",
  check: "m4 12 5 5L20 6",
};
export function Glyph({ name, size = 21 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        className={name === "check" ? "draw" : ""}
        d={lines[name.toLowerCase()] ?? lines.clear}
      />
    </svg>
  );
}
export function Ambient() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const query = matchMedia(
      "(hover:hover) and (prefers-reduced-motion:no-preference)",
    );
    function move(e: PointerEvent) {
      if (query.matches && ref.current)
        ref.current.style.translate =
          (e.clientX / innerWidth - 0.5) * 28 +
          "px " +
          (e.clientY / innerHeight - 0.5) * 18 +
          "px";
    }
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return <div className="ambient" aria-hidden ref={ref} />;
}
export function Total({ value }: { value: number }) {
  const [price, setPrice] = useState(value);
  useEffect(() => {
    if (price === value) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPrice(value);
      return;
    }
    const start = performance.now();
    let id = 0;
    function draw(t: number) {
      const k = Math.min(1, Math.max(0, (t - start) / 240));
      setPrice(Math.round(value + (price - value) * (1 - k) ** 3));
      if (k < 1) id = requestAnimationFrame(draw);
    }
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return (
    <strong>
      <span aria-hidden>{money(price)}</span>
      <span className="opt-sr">{money(value)}</span>
    </strong>
  );
}
export function Color({ item }: { item: Product }) {
  return (
    <span className="tint">
      <i style={{ backgroundColor: item.hex }} />
      {item.color}
    </span>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="blank surface">
      <svg
        width="100"
        height="64"
        viewBox="0 0 100 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden
      >
        <path d="M9 30q17-8 35 0-1 20-17 20T9 30ZM56 30q17-8 35 0-1 20-17 20T56 30ZM44 32q6-6 12 0M8 31l13-17q4-4 10-1m61 18L79 14q-4-4-10-1M50 4v12m-6-6h12" />
      </svg>
      {children}
    </div>
  );
}
export function Drawer({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      className="side-sheet"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (
          e.target === e.currentTarget &&
          e.clientX < e.currentTarget.getBoundingClientRect().left
        )
          close();
      }}
    >
      <header className="pair">
        <h2>{title}</h2>
        <button onClick={close} aria-label="Close drawer">
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

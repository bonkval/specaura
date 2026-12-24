import { useState } from "react";
import { Play, Pause } from "lucide-react";
import { products, type Product } from "./data";
import Character from "./Character";
export default function ARFittingScene({
  product,
  onProductChange,
}: {
  product: Product;
  onProductChange: (p: Product) => void;
}) {
  const [playing, setPlaying] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return (
    <div className="ar-illustration">
      <div className="ar-avatar-stage">
        <Character style="bun" product={product} playing={playing} />
      </div>
      <span className="ar-session-label">
        <i />
        AR fitting
      </span>
      <div className="ar-illustration-footer">
        <div className="ar-style-picker" aria-label="Illustration frames">
          {products.map((p) => (
            <button
              key={p.id}
              aria-label={`Preview ${p.name} on avatar`}
              aria-pressed={p.id === product.id}
              onClick={() => onProductChange(p)}
            >
              <span style={{ background: p.hex }} />
            </button>
          ))}
        </div>
        <button
          className="ar-motion-toggle"
          aria-label={playing ? "Pause eye tracking" : "Resume eye tracking"}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
        </button>
      </div>
    </div>
  );
}

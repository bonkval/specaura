import { Minus, Maximize2, Minimize2, X } from "lucide-react";
export default function WindowControls({
  onClose,
  onMinimize,
  onZoom,
  zoomed = false,
  name,
}: {
  onClose: () => void;
  onMinimize: () => void;
  onZoom: () => void;
  zoomed?: boolean;
  name: string;
}) {
  return (
    <div className="traffic-lights" aria-label="Window controls">
      <button
        className="traffic close"
        aria-label={`Close ${name}`}
        onClick={onClose}
      >
        <X size={8} />
      </button>
      <button
        className="traffic minimize"
        aria-label={`Minimize ${name}`}
        onClick={onMinimize}
      >
        <Minus size={8} />
      </button>
      <button
        className="traffic zoom"
        aria-label={`${zoomed ? "Restore" : "Maximize"} ${name}`}
        onClick={onZoom}
      >
        {zoomed ? <Minimize2 size={8} /> : <Maximize2 size={8} />}
      </button>
    </div>
  );
}

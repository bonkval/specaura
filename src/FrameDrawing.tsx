import { useId } from "react";
import { contour } from "./frameGeometry";
import { FRAME_LENS_CENTRE_DISTANCE } from "./frameDesign";
import type { Product } from "./data";

// A front elevation from the same profile as the 3D rims. No canvas required.
export default function FrameDrawing({
  item,
  blue = false,
}: {
  item: Product;
  blue?: boolean;
}) {
  const id = useId();
  const path = contour(item.shape).getPoints(16);
  const outline = path
    .map(({ x, y }) => x.toFixed(2) + "," + (-y).toFixed(2))
    .join(" ");
  const metal = ["Round", "Hexagon", "Aviator", "Browline"].includes(
    item.shape,
  );
  const rimless = item.shape === "Rimless";
  const h = FRAME_LENS_CENTRE_DISTANCE / 2;
  const side = path.filter((p) => p.y > 2 && p.y < 12);
  const inner = side.reduce((a, b) => (b.x > a.x ? b : a));
  const outer = side.reduce((a, b) => (b.x < a.x ? b : a));
  const bridge = h - inner.x,
    hinge = h - outer.x;
  return (
    <svg
      className="technical-frame"
      viewBox="-84 -36 168 72"
      width="100%"
      height="100%"
      role="img"
      aria-label={item.shape + " in " + item.color + " · Front view"}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={id + "glass"} x1="0" y1="0" x2="1" y2=".65">
          <stop stopColor={blue ? "#759ddd" : "#bed3db"} stopOpacity=".53" />
          <stop offset=".52" stopColor="#fff" stopOpacity=".37" />
          <stop
            offset="1"
            stopColor={blue ? "#8badf8" : "#ccdde0"}
            stopOpacity=".32"
          />
        </linearGradient>
        <linearGradient id={id + "rim"} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={item.hex} />
          <stop offset=".4" stopColor={item.hex} stopOpacity=".76" />
          <stop offset="1" stopColor={item.hex} />
        </linearGradient>
      </defs>
      {[-1, 1].map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"}>
          <path
            d={"M" + -hinge + " " + -outer.y + " Q-67 -16 -30 -6 L-19 6"}
            fill="none"
            stroke={item.hex}
            opacity=".42"
            style={{ strokeWidth: metal ? 1 : 2.4 }}
          />
          <polygon
            transform={"translate(" + -h + " 0)"}
            points={outline}
            fill={"url(#" + id + "glass)"}
            stroke={rimless ? "#87979d" : "url(#" + id + "rim)"}
            style={{ strokeWidth: rimless ? 0.6 : metal ? 1.45 : 3.2 }}
          />
          {item.shape === "Browline" && (
            <path
              d="M-64 -14Q-43 -28 -8 -13"
              fill="none"
              stroke={item.hex}
              style={{ strokeWidth: 4 }}
            />
          )}
          <rect
            x={-hinge - 4}
            y={-outer.y - 1.7}
            width="6"
            height="3.4"
            rx="1.3"
            fill={item.hex}
          />
          <circle
            cx={-hinge - 2}
            cy={-outer.y}
            r=".72"
            fill="white"
            opacity=".85"
          />
        </g>
      ))}
      <path
        d={`M${-bridge} ${-inner.y} Q0 ${-inner.y - 7} ${bridge} ${-inner.y}`}
        fill="none"
        stroke={item.hex}
        style={{ strokeWidth: metal || rimless ? 1.7 : 3.1 }}
      />
      {item.shape === "Aviator" && (
        <path d="M-18 -19H18" stroke={item.hex} style={{ strokeWidth: 1.4 }} />
      )}
    </svg>
  );
}

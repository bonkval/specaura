import { useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { money, type Product } from "./data";
import { Color, Drawer, Empty } from "./StudioUI";
import { Finishes } from "./Finishes";
import { designName } from "./variants";
import Frame from "./Frame";
type Props = {
  selected: Product[];
  frame: Product;
  groups: Map<string, Product[]>;
  choose: (id: number) => void;
  toggle: (id: number) => void;
  passportLink: ReactNode;
  quotation: ReactNode;
};
export default function Comparison({
  selected,
  frame,
  groups,
  choose,
  toggle,
  passportLink,
  quotation,
}: Props) {
  const [differences, diff] = useState(false);
  const [picker, open] = useState(false);
  const [colors, setColors] = useState<Record<string, number>>({});
  const ids = selected.map((p) => p.id);
  const close = () => open(false);
  const rows: [string, (p: Product) => string][] = [
    ["Shape", (p) => p.shape],
    ["Material", (p) => p.material],
    ["Bridge / temple", (p) => p.bridgeMm + " / " + p.templeMm + " mm"],
    [
      "Lens compatibility",
      (p) => (p.progressive ? "Single vision & progressive" : "Single vision"),
    ],
    ["Price", (p) => money(p.price)],
  ];
  const visible = rows.filter(
    ([, value]) =>
      !differences ||
      selected.length < 2 ||
      new Set(selected.map(value)).size > 1,
  );
  const add = (
    <button onClick={() => open(true)}>
      <Plus size={17} />
      Add frame
    </button>
  );
  return (
    <>
      <header className="opt-heading">
        <h1>Compare frames</h1>
        {passportLink}
      </header>
      {!selected.length ? (
        <Empty>
          <h2>Choose frames to compare</h2>
          <p>Compare up to four designs or finishes.</p>
          {add}
        </Empty>
      ) : (
        <div className="collection">
          <section className="surface comparison">
            <div className="pair">
              <label>
                <input
                  type="checkbox"
                  checked={differences}
                  disabled={selected.length < 2}
                  onChange={(e) => diff(e.target.checked)}
                />
                Show differences only
              </label>
              {selected.length < 4 && add}
            </div>
            <div className="compare-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Quote for</th>
                    {selected.map((p) => (
                      <th key={p.id} scope="col">
                        <button
                          className="compare-item"
                          aria-pressed={frame.id === p.id}
                          onClick={() => choose(p.id)}
                        >
                          <Frame product={p} flat />
                          {designName(p)}
                          <Color item={p} />
                        </button>
                        <button
                          className="quiet"
                          aria-label={"Remove " + designName(p) + " " + p.color}
                          onClick={() => toggle(p.id)}
                        >
                          <X size={15} />
                          Remove
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map(([title, value]) => (
                    <tr key={title}>
                      <th scope="row">{title}</th>
                      {selected.map((p) => (
                        <td key={p.id}>{value(p)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!visible.length && (
              <p>These frames share the same specifications.</p>
            )}
          </section>
          {quotation}
        </div>
      )}
      {picker && (
        <Drawer title="Add frame" close={close}>
          <div className="picker">
            {[...groups.entries()].map(([name, items]) => {
              const available = items.filter(
                (p) => p.stock && !ids.includes(p.id),
              );
              const p =
                available.find((p) => p.id === colors[name]) ?? available[0];
              return (
                p && (
                  <section key={name}>
                    <button
                      className="pair"
                      onClick={() => {
                        toggle(p.id);
                        choose(p.id);
                        close();
                      }}
                    >
                      <Frame product={p} flat />
                      <span>
                        {name}
                        <small>
                          {p.color} · {money(p.price)}
                        </small>
                      </span>
                      <Plus size={18} />
                    </button>
                    <Finishes
                      item={p}
                      items={available}
                      onChoose={(item) =>
                        setColors((old) => ({ ...old, [name]: item.id }))
                      }
                    />
                  </section>
                )
              );
            })}
          </div>
        </Drawer>
      )}
    </>
  );
}

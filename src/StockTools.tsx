import { useState } from "react";
import { products, money } from "./data";
import { groupDesigns } from "./Finishes";
import { designName } from "./variants";
import Frame from "./Frame";
import "./stock.css";

export function Receiving({
  onSubmit,
  busy,
}: {
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  busy: boolean;
}) {
  const [id, choose] = useState(products[0].id);
  const [quantity, setQuantity] = useState("");
  const groups = groupDesigns(products);
  const frame = products.find((p) => p.id === id) ?? products[0];
  const name = designName(frame);
  const finishes = groups.get(name)!;
  const units = Number(quantity);
  const valid = Number.isSafeInteger(units) && units > 0;
  return (
    <div className="receiving">
      <form onSubmit={onSubmit} onReset={() => setQuantity("")}>
        <h2>Receive stock</h2>
        <label>
          Frame design
          <select
            value={name}
            disabled={busy}
            onChange={(e) => choose(groups.get(e.target.value)![0].id)}
          >
            {[...groups].map(([title, models]) => (
              <option key={title} value={title}>
                {title} · {models[0].shape}
              </option>
            ))}
          </select>
        </label>
        <label>
          Color
          <select
            name="frame"
            value={frame.id}
            disabled={busy}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {finishes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.color} · #{p.id}
              </option>
            ))}
          </select>
        </label>
        <label>
          Supplier
          <input
            required
            disabled={busy}
            name="supplier"
            pattern=".*\S.*"
            maxLength={80}
          />
        </label>
        <label>
          Units received
          <input
            type="number"
            disabled={busy}
            required
            min={1}
            step={1}
            name="quantity"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <button className="opt-action" disabled={busy}>
          {busy ? "Recording…" : "Add to stock"}
        </button>
      </form>
      <section className="stock-overview" aria-label="Inventory preview">
        <div className="plinth">
          <Frame product={frame} />
        </div>
        <div className="line-item">
          <h3>{name}</h3>
          <small>#{frame.id}</small>
        </div>
        <p>
          {frame.color} · {frame.material}
        </p>
        <div className="stock-numbers" aria-live="polite">
          <div>
            <small>In stock</small>
            <strong>{frame.stock}</strong>
          </div>
          <div>
            <small>After receipt</small>
            <strong>{valid ? frame.stock + units : "—"}</strong>
          </div>
        </div>
        <div className="stock-colors">
          {finishes.map((p) => (
            <button
              key={p.id}
              aria-pressed={p.id === frame.id}
              onClick={() => choose(p.id)}
              disabled={busy}
            >
              <i style={{ backgroundColor: p.hex }} />
              {p.color}
              <b>{p.stock}</b>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export type Row = { frame: number; _count: number; _sum: { paid: number } };
export function Report({
  rows,
  download,
}: {
  rows: Row[];
  download: () => void;
}) {
  const totals = new Map<
    string,
    { count: number; paid: number; items: Row[] }
  >();
  let paid = 0,
    count = 0;
  for (const row of rows) {
    const p = products.find((item) => item.id === row.frame);
    const name = p ? designName(p) : "Frame #" + row.frame;
    const data = totals.get(name) ?? { count: 0, paid: 0, items: [] };
    data.count += row._count;
    data.paid += row._sum.paid ?? 0;
    data.items.push(row);
    totals.set(name, data);
    count += row._count;
    paid += row._sum.paid ?? 0;
  }
  return (
    <section className="sales-report">
      <div className="line-item">
        <h2>Order totals</h2>
        <button onClick={download} disabled={!rows.length}>
          Download CSV
        </button>
      </div>
      <p>
        All recorded orders, including unaccepted quotes. Payment totals show
        recorded amounts only.
      </p>
      <div className="stock-numbers">
        <div>
          <small>Orders</small>
          <strong>{count}</strong>
        </div>
        <div>
          <small>Payments</small>
          <strong>{money(paid)}</strong>
        </div>
      </div>
      {!rows.length ? (
        <p>No orders yet.</p>
      ) : (
        <>
          <h3>Orders by frame design</h3>
          <p>
            Expand a design for its color breakdown. The CSV lists each frame ID
            separately.
          </p>
          {[...totals.entries()]
            .sort(([, a], [, b]) => b.count - a.count)
            .map(([name, data]) => (
              <details key={name}>
                <summary>
                  <span>{name}</span>
                  <b>
                    {data.count} / {count}
                  </b>
                  <strong>{money(data.paid)}</strong>
                </summary>
                <div className="order-share">
                  <span style={{ width: (100 * data.count) / count + "%" }} />
                </div>
                <dl>
                  {data.items.map((row) => {
                    const p = products.find((item) => item.id === row.frame);
                    return (
                      <div key={row.frame}>
                        <dt>
                          {p?.color} #{row.frame} · {row._count}{" "}
                          {row._count === 1 ? "order" : "orders"}
                        </dt>
                        <dd>{money(row._sum.paid ?? 0)}</dd>
                      </div>
                    );
                  })}
                </dl>
              </details>
            ))}
        </>
      )}
    </section>
  );
}

import { useState } from "react";
import { Check, Package, ClipboardCheck, UserRound, Clock } from "lucide-react";
import { products, money, type Order } from "./data";
import Frame from "./Frame";
export {default as ClinicStaff} from './ClinicStaff'
export default function Staff({
  orders,
  setOrders,
  deposit,
  setDeposit,
}: {
  orders: Order[];
  setOrders: (o: Order[]) => void;
  deposit: number;
  setDeposit: (n: number) => void;
}) {
  const [selected, setSelected] = useState(orders[0]?.id),
    [code, setCode] = useState(""),
    [notice, setNotice] = useState(""),
    [type, setType] = useState("Adjustment"),
    [notes, setNotes] = useState(""),
    [serviceStatus, setServiceStatus] = useState("Open");
  const order = orders.find((o) => o.id === selected) || orders[0];
  function update(patch: Partial<Order>, event: string) {
    if (!order) return;
    setOrders(
      orders.map((o) =>
        o.id === order.id
          ? { ...o, ...patch, timeline: [...o.timeline, event] }
          : o,
      ),
    );
    setNotice(event);
  }
  if (!order)
    return (
      <div className="panel empty">
        <h2>No orders yet</h2>
        <p>Create a preorder in the storefront to begin.</p>
      </div>
    );
  const p = products.find((p) => p.id === order.productId)!;
  const ready =
    (!order.rx || order.clinical) &&
    order.prep &&
    order.quality &&
    order.paid >= order.total &&
    order.verified;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">G. Optical workspace</span>
          <h1>A little care. At every step.</h1>
          <p>Manage preparation, collection, and everything after.</p>
        </div>
        <label className="deposit">
          Demo deposit{" "}
          <select
            value={deposit}
            onChange={(e) => setDeposit(Number(e.target.value))}
          >
            <option value={50}>50%</option>
            <option value={100}>100%</option>
            <option value={25}>25%</option>
          </select>
          <small>Prototype assumption · new orders only</small>
        </label>
      </div>
      <div className="staff-layout">
        <aside className="panel order-list">
          <h3>
            Orders <span className="badge">{orders.length}</span>
          </h3>
          {orders.map((o) => (
            <button
              key={o.id}
              className={order.id === o.id ? "selected" : ""}
              onClick={() => {
                setSelected(o.id);
                setCode("");
                setNotice("");
              }}
            >
              <span className="row">
                <b>{o.id}</b>
                <small>
                  {o.released
                    ? "Released"
                    : o.quality
                      ? "For pickup"
                      : "In progress"}
                </small>
              </span>
              <span>{o.patient}</span>
              <small>
                {money(o.total)} · {o.rx ? "Prescription" : "Frame only"}
              </small>
            </button>
          ))}
        </aside>
        <main className="staff-detail">
          <section className="panel order-header">
            <div>
              <span className="badge">
                {order.released ? "Released" : "Stock reserved · 1 frame"}
              </span>
              <h2>{order.id}</h2>
              <p>{order.patient} · Fictional patient</p>
            </div>
            <Frame product={p} />
            <div>
              <h3>{p.name}</h3>
              <p>
                {p.color} / {p.shape}
              </p>
              <b>{money(order.total)}</b>
            </div>
          </section>
          <div className="two-columns">
            <section className="panel">
              <h3>
                <UserRound size={18} /> Clinical review
              </h3>
              {order.rx ? (
                <>
                  <p>
                    Prescription v1 · {order.patient}
                    <br />
                    Right −1.50 D / Left −1.25 D<br />
                    {order.lens}
                  </p>
                  <span
                    className={"badge " + (order.clinical ? "green" : "amber")}
                  >
                    {order.clinical
                      ? "Approved · prescription v1"
                      : "Awaiting optometrist"}
                  </span>
                  <button
                    disabled={order.clinical}
                    onClick={() =>
                      update(
                        { clinical: true },
                        "Clinical approval · prescription v1",
                      )
                    }
                  >
                    Simulate clinical approval
                  </button>
                </>
              ) : (
                <p className="notice">Not required — frame-only purchase</p>
              )}
            </section>
            <section className="panel">
              <h3>
                <Package size={18} /> Preparation
              </h3>
              <p>
                Work order v1
                <br />
                {order.rx
                  ? "References approved prescription v1"
                  : "Frame inspection and fitting preparation"}
              </p>
              <progress
                max={3}
                value={order.prep ? 3 : order.clinical || !order.rx ? 1 : 0}
              />
              <button
                disabled={order.prep || (order.rx && !order.clinical)}
                onClick={() =>
                  update(
                    { prep: true },
                    `Preparation complete · work order v1${order.rx ? " / prescription v1" : ""}`,
                  )
                }
              >
                {order.prep ? "Preparation complete" : "Complete preparation"}
              </button>
            </section>
            <section className="panel">
              <h3>
                <ClipboardCheck size={18} /> Quality check
              </h3>
              {(order.rx
                ? [
                    "Lens power matches prescription v1",
                    "Fit and finish inspected",
                    "Work order v1 matches order",
                  ]
                : [
                    "Correct frame and color",
                    "Hinges, finish, and fit inspected",
                    "Frame packaging complete",
                  ]
              ).map((label, i) => (
                <label className="check" key={label}>
                  <input
                    type="checkbox"
                    checked={order.checks[i]}
                    disabled={!order.prep || order.quality}
                    onChange={(e) => {
                      const checks = [...order.checks];
                      checks[i] = e.target.checked;
                      update({ checks }, `Quality checklist updated: ${label}`);
                    }}
                  />
                  {label}
                </label>
              ))}
              <button
                disabled={
                  !order.prep || !order.checks.every(Boolean) || order.quality
                }
                onClick={() =>
                  update(
                    { quality: true },
                    `Quality approved · work order v1${order.rx ? " / prescription v1" : ""}`,
                  )
                }
              >
                {order.quality ? "Quality approved" : "Approve quality check"}
              </button>
            </section>
            <section className="panel">
              <h3>Settlement & pickup</h3>
              <p>
                Paid {money(order.paid)} · Balance{" "}
                <b>{money(order.total - order.paid)}</b>
                <br />
                Payment record PAY-{order.id.slice(3)} · simulated
              </p>
              <button
                disabled={order.paid >= order.total}
                onClick={() =>
                  update({ paid: order.total }, "Demo balance settled")
                }
              >
                Simulate settlement
              </button>
              <label>
                Collection code <small>Demo code: {order.code}</small>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Enter six-digit code"
                  disabled={order.released}
                />
              </label>
              <button
                disabled={order.verified}
                onClick={() => {
                  if (code === order.code)
                    update(
                      { verified: true },
                      "Collection credentials verified",
                    );
                  else
                    setNotice(
                      "Incorrect collection code. Use the displayed demo code.",
                    );
                }}
              >
                {order.verified ? "Credentials verified" : "Verify code"}
              </button>
              <p className="muted">
                {ready
                  ? "All requirements current. Ready for release."
                  : `Outstanding: ${[order.rx && !order.clinical && "clinical approval", !order.prep && "preparation", !order.quality && "quality", order.paid < order.total && "balance", !order.verified && "collection credentials"].filter(Boolean).join(", ")}.`}
              </p>
              <button
                className="primary"
                disabled={!ready || order.released}
                onClick={() =>
                  update({ released: true }, "Glasses released to customer")
                }
              >
                {order.released ? (
                  <>
                    <Check size={16} /> Released
                  </>
                ) : (
                  "Complete pickup"
                )}
              </button>
            </section>
          </div>
          <section className="panel">
            <h3>After-sales care</h3>
            <p className="muted">
              Add a linked service record after pickup. The original order
              history is preserved.
            </p>
            <div className="service-form">
              <select
                aria-label="Service type"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {["Adjustment", "Repair", "Approved return"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <input
                aria-label="Service notes"
                value={notes}
                placeholder="Service notes"
                onChange={(e) => setNotes(e.target.value)}
              />
              <select
                aria-label="Service status"
                value={serviceStatus}
                onChange={(e) => setServiceStatus(e.target.value)}
              >
                <option>Open</option>
                <option>Completed</option>
              </select>
              <button
                disabled={!order.released || !notes.trim()}
                onClick={() => {
                  update(
                    {
                      services: [
                        ...order.services,
                        { type, notes: notes.trim(), status: serviceStatus },
                      ],
                    },
                    `${type} service recorded · ${serviceStatus}`,
                  );
                  setNotes("");
                }}
              >
                Add service
              </button>
            </div>
            {order.services.map((s, i) => (
              <div className="service-record" key={i}>
                <b>{s.type}</b>
                <span>{s.notes}</span>
                <span className="badge">{s.status}</span>
              </div>
            ))}
          </section>
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
        </main>
        <aside className="panel history">
          <h3>
            <Clock size={17} /> Activity
          </h3>
          <ol className="timeline">
            {order.timeline.map((t, i) => (
              <li key={i}>
                <small>Event {i + 1}</small>
                {t}
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </>
  );
}

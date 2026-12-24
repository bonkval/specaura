import { Journey, CollectionPass, OrderHistory } from "./OrderJourney";
import { useEffect, useState, useRef } from "react";
import type { Account } from "./Clinic";
import { command } from "./api";
import { products, money } from "./data";
import { designName } from "./variants";
import { Color, Empty } from "./StudioUI";
import Frame from "./Frame";
import { needsAction, orderStatus } from "./orderStatus";
import LiveSecurity from "./Security";
export type Sale = {
  id: string;
  frame: number;
  version: number;
  rx: number;
  clinical: boolean;
  paymentReview: boolean;
  material: number;
  allocated: boolean;
  accepted: boolean;
  quality: boolean;
  work: boolean;
  paid: number;
  total: number;
  released: boolean;
};
export type History = {
  subject: string;
  kind: string;
  version: number;
  at: string;
  data: {
    accepted?: boolean;
    quotation?: number;
    preliminary?: boolean;
    rx?: number;
    quotes?: { frame: number; lens: number }[];
    lens?: number;
    material?: string;
    text?: string;
    sphere?: number[];
    amount?: number;
  };
};
export default function ClinicStaff({
  account,
  phase,
  notify,
}: {
  account: Account;
  phase: number;
  notify: (s: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [patient, setPatient] = useState(account.patients[0]?.id);
  const [sales, setSales] = useState<Sale[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [id, setId] = useState(sessionStorage.getItem("order") || "");
  const [busy, setBusy] = useState(false);
  const [pass, setPass] = useState<{
    id: string;
    version: number;
    code: string;
    expires: number;
  }>();
  const [filter, setFilter] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const sale = sales.find((s) => s.id === id) ?? sales[0];
  const code =
    pass &&
    pass.id === sale?.id &&
    pass.version === sale.version &&
    !sale.released
      ? pass.code
      : "";
  const role = account.role;
  const latest = useRef(0);
  async function load() {
    const request = ++latest.current;
    if (!patient) {
      setLoading(false);
      return;
    }
    const data = await command("read", { patient });
    if (request !== latest.current) return;
    const priority = new Map<string, number>();
    for (const record of data.history) priority.set(record.subject, record.id);
    const ordered: Sale[] = data.sales.sort(
      (a: Sale, b: Sale) =>
        Number(needsAction(b, role)) - Number(needsAction(a, role)) ||
        (priority.get(b.id) ?? 0) - (priority.get(a.id) ?? 0),
    );
    setSales(ordered);
    setId((old) =>
      ordered.some((s) => s.id === old) ? old : ordered[0]?.id || "",
    );
    setHistory(data.history);
    setLoading(false);
  }
  useEffect(() => {
    setSales([]);
    setHistory([]);
    setPass(undefined);
    const timer = window.setTimeout(
      () => load().catch(() => setError("Unable to open patient record.")),
      0,
    );
    return () => {
      latest.current++;
      window.clearTimeout(timer);
    };
  }, [patient]);
  const records = history.filter((r) => r.subject === sale?.id);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState(account.patients);
  const [editor, setEditor] = useState("");
  const expires = code ? pass?.expires : undefined;
  useEffect(() => {
    if (pass && !code) setPass(undefined);
  }, [pass, code]);
  useEffect(() => {
    setEditor("");
  }, [sale?.id, sale?.version, phase]);
  useEffect(() => {
    if (!expires) return;
    const timer = window.setTimeout(
      () => {
        setPass(undefined);
        notify("Your collection code expired. Request another at pickup.");
      },
      Math.max(0, expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [expires]);
  async function reload() {
    const token = ++latest.current;
    setRefreshing(true);
    setError("");
    try {
      const current = await command("me");
      if (token !== latest.current) return;
      setPatients(current.patients);
      if (!current.patients.some((p: { id: string }) => p.id === patient)) {
        setEditor("");
        setHistory([]);
        setPass(undefined);
        setSearch("");
        setPatient(current.patients[0]?.id);
        setSales([]);
        return;
      }
      await load();
    } catch {
      setError("Could not refresh orders. Please try again.");
    } finally {
      setRefreshing(false);
    }
  }
  async function run(action: string, details: object = {}) {
    if (!sale || busy || refreshing) return;
    setBusy(true);
    setError("");
    try {
      const result = await command(action, {
        patient,
        id: sale.id,
        version: sale.version,
        ...details,
      });
      setSales((rows) =>
        rows.map((row) => (row.id === result.sale.id ? result.sale : row)),
      );
      setId(result.sale.id);
      setPass(
        result.code
          ? {
              id: result.sale.id,
              version: result.sale.version,
              code: result.code,
              expires: Date.parse(result.validUntil),
            }
          : undefined,
      );
      setEditor("");
      setFilter(false);
      setSearch("");
      notify("Order updated.");
      await reload();
    } catch {
      await reload();
      setError(
        action === "release"
          ? "Release blocked. Confirm payment and reviews, then request a fresh collection code."
          : "Update declined. Review the refreshed order and check your entries.",
      );
    } finally {
      setBusy(false);
    }
  }
  const customer = role === "customer";
  const titles: Record<string, string> = {
    clinical: "Prescription review",
    inventory: "Preparation",
    quality: "Quality checks",
    cashier: "Payments",
    service: "After-care",
    release: "Pickup",
  };
  const title = customer
    ? "My orders"
    : phase === 8
      ? "Approval checks"
      : phase === 7 && role === "clinical"
        ? "Certificates"
        : titles[role];
  const controls = (
    <div className="opt-heading">
      <h1>{title}</h1>
      <div className="opt-row">
        {!customer && (
          <label>
            Patient
            <select
              aria-label="Patient"
              disabled={busy || refreshing}
              value={patient || ""}
              onChange={(e) => {
                if (patient === e.target.value) return;
                latest.current++;
                setSales([]);
                setHistory([]);
                setPass(undefined);
                setEditor("");
                setError("");
                setLoading(true);
                setSearch("");
                setPatient(e.target.value);
              }}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.pending} waiting · {p.count} orders
                </option>
              ))}
            </select>
          </label>
        )}
        <button disabled={busy || refreshing} onClick={reload}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>
    </div>
  );
  if (!sale)
    return (
      <>
        {controls}
        <Empty>
          <p>
            {error ||
              (loading
                ? "Loading records…"
                : customer
                  ? "Choose a frame in Browse or Compare to create your first quote."
                  : "No orders for this patient.")}
          </p>
          {customer && !loading && <a href="#browse">Browse frames</a>}
        </Empty>
      </>
    );
  const actionable = (s: Sale) =>
    customer
      ? (s.clinical && !s.accepted) ||
        [
          "Ready for pickup",
          "Awaiting deposit",
          "Balance due",
          "Clinical review required",
        ].includes(orderStatus(s))
      : phase === 7 && role === "clinical"
        ? s.clinical && !!s.rx
        : needsAction(s, role);
  const nextCount = sales.filter(actionable).length;
  const matches = sales.filter(
    (s) =>
      (!filter || (customer && !nextCount) || actionable(s)) &&
      [s.id, products.find((p) => p.id === s.frame)?.name, orderStatus(s)]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase().replace(/^#/, "")),
  );
  const product = products.find((p) => p.id === sale.frame);
  const due = sale.total - sale.paid;
  const deposit = Math.max(0, Math.ceil(sale.total / 2) - sale.paid);
  const ready =
    sale.accepted &&
    !sale.paymentReview &&
    sale.allocated &&
    sale.clinical &&
    sale.work &&
    sale.quality &&
    !due &&
    !sale.released;
  const status = orderStatus(sale);
  const quote = records.filter((r) => r.kind === "quotation").at(-1);
  const prescription = records.filter((r) => r.kind === "prescription").at(-1);
  const material = records.filter((r) => r.kind === "material").at(-1);
  const actions: Record<string, string> = {};
  if (!sale.released) {
    if (customer && sale.clinical && !sale.accepted)
      actions.accept = "Accept quote";
    if (customer && ready)
      actions.issue = code ? "Replace collection code" : "Get collection code";
    if (
      role === "cashier" &&
      sale.clinical &&
      sale.accepted &&
      sale.paymentReview
    )
      actions.reconcile = "Review payment";
    if (
      role === "cashier" &&
      sale.clinical &&
      sale.accepted &&
      due &&
      !sale.paymentReview
    ) {
      actions.cash = "Record cash";
      actions.intent = "Link sandbox intent";
    }
    if (role === "clinical" && phase !== 7) {
      if (sale.rx && !sale.clinical) actions.approve = "Approve prescription";
      if (sale.rx && sale.clinical) actions.correct = "Correct prescription";
      if (sale.rx && sale.clinical) actions.material = "Update material";
    }
    if (
      role === "inventory" &&
      sale.accepted &&
      !sale.paymentReview &&
      sale.clinical &&
      sale.allocated &&
      !sale.work
    )
      actions.prepare = "Prepare";
    if (
      role === "quality" &&
      sale.accepted &&
      !sale.paymentReview &&
      sale.clinical &&
      sale.work &&
      !sale.quality
    )
      actions.quality = "Approve quality";
    if (role === "release" && ready) actions.release = "Release";
  }
  if (role === "clinical" && phase === 7 && sale.rx && sale.clinical)
    actions.certificate = "Record certificate";
  if (role === "service" && sale.released) actions.service = "Record service";
  const showSphere =
    editor === "correct" || (editor === "approve" && !prescription);
  const payment = editor === "cash" || editor === "intent";
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: Record<string, unknown> = {};
    if (showSphere)
      data.sphere = [Number(form.get("right")), Number(form.get("left"))];
    if (editor === "quality")
      data.checks = form.getAll("check").map((v) => v === "on");
    if (editor === "reconcile") data.amount = sale?.paid;
    if (payment) data.amount = Number(form.get("amount"));
    if (editor === "cash") data.key = crypto.randomUUID();
    if (form.has("text")) data.text = String(form.get("text")).trim();
    if (editor === "release") data.code = String(form.get("code")).trim();
    run(editor, data);
  }
  const panel = (
    <>
      {error && (
        <p role="alert" className="opt-error">
          {error}
        </p>
      )}
      {phase === 8 && material && (
        <p>
          Material · {material.data.material} · Quotation v{quote?.version}
        </p>
      )}
      {editor && actions[editor] ? (
        <form className="opt-editor" key={editor + sale.id} onSubmit={submit}>
          <h3>{actions[editor]}</h3>
          {showSphere && (
            <div className="opt-row">
              {["right", "left"].map((side) => (
                <label key={side}>
                  {side === "right" ? "Right" : "Left"} sphere (D)
                  <input
                    required
                    name={side}
                    type="number"
                    min="-30"
                    max="30"
                    step="0.01"
                  />
                </label>
              ))}
            </div>
          )}
          {editor === "reconcile" && (
            <>
              <p>
                Review the updated quotation and the payments below. Confirm
                only if the entire amount still applies. If the amount differs,
                leave this order on hold for the clinic to review.
              </p>
              <dl>
                {records
                  .filter((r) => r.kind === "ledger")
                  .map((r) => (
                    <div key={r.version}>
                      <dt>{new Date(r.at).toLocaleString()}</dt>
                      <dd>{money(r.data.amount ?? 0)}</dd>
                    </div>
                  ))}
              </dl>
              <label>
                <input type="checkbox" required />
                Apply the existing {money(sale.paid)} to quotation v
                {quote?.version}. No new payment will be recorded.
              </label>
            </>
          )}
          {editor === "material" && (
            <p>
              Updating the material creates a new quotation for the customer to
              accept. Existing payments must be reviewed and any current
              collection code will expire.
            </p>
          )}
          {editor === "correct" && (
            <p>
              The updated prescription will need clinical review, preparation
              and quality checks. The previous collection code will expire.
            </p>
          )}
          {payment && (
            <label>
              Amount in pesos
              <input
                required
                name="amount"
                type="number"
                min="1"
                max={due}
                step="1"
                defaultValue={deposit || due}
              />
            </label>
          )}
          {editor === "intent" && (
            <label>
              Payment intent ID
              <input required name="text" pattern="pi_[a-zA-Z0-9]+" />
            </label>
          )}
          {["certificate", "material", "service"].includes(editor) && (
            <label>
              {editor === "certificate"
                ? "Approved certificate text"
                : editor === "service"
                  ? "Repair or adjustment details"
                  : "New material"}
              <textarea name="text" maxLength={200} required />
            </label>
          )}
          {editor === "release" && (
            <label>
              Collection code
              <input
                name="code"
                type="password"
                autoComplete="off"
                required
                minLength={64}
                maxLength={64}
              />
            </label>
          )}
          {editor === "quality" &&
            [
              "Frame and finish inspected",
              "Lenses checked against work order",
              "Fit and alignment checked",
            ].map((text) => (
              <label key={text}>
                <input name="check" type="checkbox" required />
                {text}
              </label>
            ))}
          {editor === "prepare" && (
            <label>
              <input type="checkbox" required />
              Preparation complete for this order
            </label>
          )}
          {editor === "approve" && (
            <label>
              <input type="checkbox" required />I reviewed this prescription
            </label>
          )}
          <div className="opt-row">
            <button className="opt-action" disabled={busy || refreshing}>
              Confirm
            </button>
            <button
              type="button"
              disabled={busy || refreshing}
              onClick={() => setEditor("")}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="opt-row">
          {Object.entries(actions).map(([action, title], index) => (
            <button
              key={action}
              className={index ? "" : "opt-action"}
              disabled={busy || refreshing}
              onClick={() =>
                ["accept", "issue"].includes(action)
                  ? run(action)
                  : setEditor(action)
              }
            >
              {title}
            </button>
          ))}
        </div>
      )}
      {code && expires && (
        <CollectionPass
          key={expires}
          code={code}
          expires={expires}
          notify={notify}
        />
      )}
    </>
  );
  return (
    <>
      {controls}
      <div className="opt-orders">
        <div className="order-list">
          <label>
            Orders ({matches.length})
            <input
              type="search"
              placeholder="Order ID, frame or status"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="queue-options">
            <button
              aria-pressed={!filter || (customer && !nextCount)}
              onClick={() => setFilter(false)}
            >
              All orders
            </button>
            {(!customer || nextCount > 0) && (
              <button aria-pressed={filter} onClick={() => setFilter(true)}>
                {customer
                  ? "My next steps"
                  : role === "service"
                    ? "Released"
                    : "Needs attention"}{" "}
                ({nextCount})
              </button>
            )}
          </div>
          <aside>
            {matches.map((s) => {
              const item = products.find((p) => p.id === s.frame);
              return (
                <button
                  aria-pressed={s.id === sale.id}
                  key={s.id}
                  disabled={busy || refreshing}
                  onClick={() => {
                    if (s.id === sale.id) return;
                    setPass(undefined);

                    setEditor("");
                    setError("");
                    setId(s.id);
                    sessionStorage.setItem("order", s.id);
                  }}
                >
                  <span>
                    {item && designName(item)}
                    {item && <Color item={item} />}
                    <small>
                      {orderStatus(s)} · #{s.id.slice(0, 8)}
                      {!customer && " · v" + s.version}
                    </small>
                  </span>
                  {!customer && <b>{money(s.total)}</b>}
                </button>
              );
            })}
          </aside>
        </div>
        {!matches.some((row) => row.id === sale.id) ? (
          <section className="opt-card">
            <h2>{matches.length ? "Choose an order" : "No matching orders"}</h2>
            <p>
              {matches.length
                ? "Select a result to view its details."
                : "Try another search or clear your filters."}
            </p>
            <button
              onClick={() => {
                setSearch("");
                setFilter(false);
              }}
            >
              Clear filters
            </button>
          </section>
        ) : phase === 8 ? (
          <section className="opt-card">
            <LiveSecurity sale={sale} records={records}>
              {panel}
            </LiveSecurity>
          </section>
        ) : (
          <section className="opt-card order-detail">
            <div key={sale.id} className="opt-summary">
              {product && <Frame product={product} flat />}
              <div>
                <h2>{product && designName(product)}</h2>
                {product && <Color item={product} />}
                <p className="reference">
                  #{sale.id.slice(0, 8)} ·{" "}
                  {sale.rx ? "Prescription" : "Frame only"}
                  {!customer && " · v" + sale.version}
                </p>
              </div>
              {!customer && (
                <div className="order-due">
                  <small>Balance</small>
                  <strong>{money(due)}</strong>
                </div>
              )}
            </div>
            {customer ? (
              <Journey sale={sale} records={records}>
                {panel}
              </Journey>
            ) : (
              <h3>{status}</h3>
            )}
            {prescription?.data.sphere && (
              <p>
                Right and left sphere (D) ·{" "}
                {prescription.data.sphere?.join(" / ")}
              </p>
            )}
            {material && (
              <p>
                Material · {material.data.material}
                {!customer && " · Quotation v" + quote?.version}
              </p>
            )}
            <dl className="bill">
              {(!customer || !!sale.rx) && (
                <div>
                  <dt>Frame</dt>
                  <dd>
                    {money(
                      quote?.data.quotes?.[quote.data.lens ?? 0].frame ??
                        sale.total,
                    )}
                  </dd>
                </div>
              )}
              {!!sale.rx && (
                <div>
                  <dt>
                    {
                      ["Everyday clear", "Blue-light filter", "Progressive"][
                        quote?.data.lens ?? 0
                      ]
                    }
                  </dt>
                  <dd>
                    {money(
                      quote?.data.quotes?.[quote.data.lens ?? 0].lens ?? 0,
                    )}
                  </dd>
                </div>
              )}
              <div>
                <dt>{sale.clinical ? "Subtotal" : "Preliminary estimate"}</dt>
                <dd>{money(sale.total)}</dd>
              </div>
              <div>
                <dt>Paid</dt>
                <dd>{money(sale.paid)}</dd>
              </div>
              <div>
                <dt>Balance due</dt>
                <dd>{money(due)}</dd>
              </div>
            </dl>
            {!customer &&
              sale.accepted &&
              !sale.paymentReview &&
              deposit > 0 && (
                <p>Pay {money(deposit)} at the clinic to reserve this frame.</p>
              )}
            {!customer && panel}
            <OrderHistory key={sale.id} records={records} open={phase === 7} />
          </section>
        )}
      </div>
    </>
  );
}

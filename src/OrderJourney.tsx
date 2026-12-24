import { useEffect, useState } from "react";
import { Glyph } from "./StudioUI";
import { Clock3, Copy, LockKeyhole } from "lucide-react";
import type { History, Sale } from "./ClinicStaff";
import { money } from "./data";
import { orderStatus } from "./orderStatus";
import "./journey.css";

function instruction(s: Sale) {
  if (s.released)
    return "Collected. Find service visits in your order history.";
  if (!s.clinical)
    return s.accepted
      ? "Review needed again. Your recorded payments remain on file."
      : "Bring your prescription to G. Optical for review.";
  if (!s.accepted)
    return s.material > 1
      ? "Lens material changed. Review the revised quote."
      : "Check the breakdown before accepting your quote.";
  if (s.paymentReview) return "The cashier is checking your previous payments.";
  if (!s.allocated)
    return "Pay the deposit at G. Optical to reserve your frame.";
  if (!s.work) return "The clinic is preparing your glasses.";
  if (!s.quality) return "The clinic will check your glasses before pickup.";
  if (s.paid < s.total)
    return "Settle your balance at G. Optical before pickup.";
  return "Request a single-use collection code at the counter.";
}
export function Journey({
  sale: s,
  records,
  children,
}: {
  sale: Sale;
  records: History[];
  children: React.ReactNode;
}) {
  const stages: [string, boolean, string?][] = [
    ["Review", !s.rx || s.clinical, "prescription"],
    ["Quote", s.accepted],
    ["Reserved", s.allocated],
    ["Prepared", s.work, "work"],
    ["Quality", s.quality, "quality"],
    ["Pickup", s.released],
  ];
  const status = orderStatus(s);
  const deposit = Math.max(0, Math.ceil(s.total / 2) - s.paid);
  const payment =
    status === "Awaiting deposit"
      ? deposit
      : status === "Balance due"
        ? s.total - s.paid
        : 0;
  const first = stages.findIndex(([, done]) => !done);
  return (
    <section className="journey" aria-label="Order progress">
      <div className="next-action">
        <small>
          {s.released
            ? "Completed"
            : !s.clinical ||
                payment ||
                !s.accepted ||
                status === "Ready for pickup"
              ? "Next action"
              : "Clinic update"}
        </small>
        <h3>{status}</h3>
        <p>{instruction(s)}</p>
        {(!s.clinical || payment > 0) && (
          <details key={s.id + status}>
            <summary>
              {payment ? "Payment instructions" : "Prescription instructions"}
            </summary>
            <p>
              {payment
                ? "Pay " + money(payment) + " at the cashier."
                : "Give your current prescription to the clinician."}
            </p>
            <p>Show order reference #{s.id.slice(0, 8)} at the counter.</p>
          </details>
        )}
        {children}
      </div>
      <ol>
        {stages.map(([label, done, kind], index) => {
          const repeat =
            !done &&
            kind &&
            records.some((r) => r.kind === kind) &&
            (kind !== "prescription" || s.rx > 1);
          return (
            <li
              key={label}
              aria-label={
                label +
                (done ? " complete" : repeat ? " repeat required" : " pending")
              }
              data-state={done ? "done" : repeat ? "repeat" : "wait"}
              aria-current={first === index ? "step" : undefined}
            >
              <span>
                <Glyph name={label} size={17} />
              </span>
              <b>{label}</b>
              <small className="opt-sr">
                {done ? "Complete" : repeat ? "Repeat required" : "Pending"}
              </small>
              {repeat && <em>Recheck</em>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
export function CollectionPass({
  code,
  expires,
  notify,
}: {
  code: string;
  expires: number;
  notify: (text: string) => void;
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((expires - now) / 1000));
  if (!seconds) return null;
  return (
    <section className="pickup-pass">
      <div className="line-item">
        <b>
          <LockKeyhole size={16} /> Collection code
        </b>
        <span role="timer">
          <Clock3 size={15} />
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </span>
      </div>
      <textarea
        readOnly
        rows={2}
        value={code}
        aria-label="Collection code"
        onFocus={(e) => e.currentTarget.select()}
      />
      <div className="line-item">
        <small>Replacing this code cancels the previous one.</small>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              notify("Copied.");
            } catch {
              notify("Select the code to copy it.");
            }
          }}
        >
          <Copy size={15} />
          Copy code
        </button>
      </div>
    </section>
  );
}
export function OrderHistory({
  records,
  open,
}: {
  records: History[];
  open: boolean;
}) {
  const names: Record<string, string> = {
    quotation: "Quotation",
    quality: "Quality approved",
    work: "Preparation completed",
    prescription: "Prescription",
    material: "Material updated",
    service: "After-care",
    release: "Collected",
    certificate: "Certificate",
    acceptance: "Quote accepted",
    reconciliation: "Payment reviewed",
    ledger: "Payment recorded",
    allocation: "Frame reserved",
  };
  const entries: { key: string; title: string; note?: string; at: string }[] =
    [];
  let accepted = false;
  for (const r of records) {
    const key = r.kind + r.version;
    const at = r.at;
    if (r.kind === "order") {
      const data = r.data;
      if (
        data.accepted &&
        !accepted &&
        !records.some(
          (event) => event.kind === "acceptance" && event.version === r.version,
        )
      )
        entries.push({ key: key + "accept", title: "Quote accepted", at });
      accepted = !!data.accepted;
      continue;
    }

    const option = r.data.quotes?.[r.data.lens ?? 0];
    const note =
      r.kind === "acceptance"
        ? "Quotation v" + r.data.quotation
        : option
          ? (r.data.preliminary ? "Estimate" : "Final quote") +
            " · " +
            money(option.frame + option.lens)
          : r.data.text ||
            r.data.material ||
            r.data.sphere?.join(" / ") ||
            (r.data.amount ? money(r.data.amount) : undefined);
    entries.push({
      key,
      title: (names[r.kind] ?? r.kind) + " · v" + r.version,
      at,
      note,
    });
  }
  return (
    <details className="order-history" open={open}>
      <summary>Order history</summary>
      <ol>
        {entries.reverse().map((entry) => (
          <li key={entry.key}>
            <div>
              <strong>{entry.title}</strong>
              {entry.note && <p>{entry.note}</p>}
            </div>
            <time dateTime={entry.at}>
              {new Date(entry.at).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </li>
        ))}
      </ol>
    </details>
  );
}

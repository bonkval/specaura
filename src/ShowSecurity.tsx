import { money } from "./data";
import { Clock3 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Check,
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { orderStatus } from "./orderStatus";
import type { Sale, History } from "./ClinicStaff";
export function LiveSecurity({
  sale,
  records,
  children,
}: {
  sale: Sale;
  records: History[];
  children: React.ReactNode;
}) {
  const [history, setHistory] = useState(false);

  const last = (kind: string) => records.filter((r) => r.kind === kind).at(-1);
  const stage = (kind: string, valid: boolean) => {
    const record = last(kind);
    const state = valid ? "Current" : record ? "Review again" : "Pending";
    return state + (record?.data.rx ? " · Rx v" + record.data.rx : "");
  };
  const checks: [string, boolean, string][] = [
    [
      "Prescription",
      sale.clinical,
      sale.rx
        ? "v" + sale.rx + (sale.clinical ? " · Approved" : " · Review needed")
        : "Frame only",
    ],
    [
      "Quotation",
      sale.accepted,
      sale.accepted
        ? "Accepted"
        : sale.clinical
          ? "Awaiting acceptance"
          : "Estimate",
    ],
    [
      "Payment",
      sale.paid === sale.total && !sale.paymentReview,
      sale.paymentReview
        ? money(sale.paid) + " · Review needed"
        : money(sale.paid) + " of " + money(sale.total),
    ],
    [
      "Stock",
      sale.allocated,
      sale.allocated ? "Allocated" : "Awaiting deposit",
    ],
    ["Preparation", sale.work, stage("work", sale.work)],
    ["Quality", sale.quality, stage("quality", sale.quality)],
  ];
  const missing = checks.filter(([, ok]) => !ok);
  return (
    <div className="checks">
      <div className="line-item">
        <div>
          <small>
            Order #{sale.id.slice(0, 8)} · v{sale.version}
          </small>
          <h2>{orderStatus(sale)}</h2>
        </div>
        <div className="order-due">
          <small>Balance</small>
          <strong>{money(sale.total - sale.paid)}</strong>
        </div>
      </div>
      <div className="check-grid">
        {checks.map(([name, valid, note]) => (
          <div key={name} data-current={valid}>
            {valid ? <Check size={18} /> : <Clock3 size={17} />}
            <div>
              <b>{name}</b>
              <small>{note}</small>
            </div>
          </div>
        ))}
      </div>
      <div className="check-note">
        {sale.released || !missing.length ? (
          <ShieldCheck size={20} />
        ) : (
          <LockKeyhole size={19} />
        )}
        {sale.released
          ? "Collection completed."
          : missing.length
            ? "Release blocked. Outstanding checks include " +
              missing.map(([name]) => name.toLowerCase()).join(", ") +
              "."
            : "Ready for pickup. Verify the customer’s single-use collection code at release."}
      </div>
      {children}
      <button aria-expanded={history} onClick={() => setHistory(!history)}>
        History
      </button>
      {history && (
        <ol className="check-log">
          {records
            .filter((r) => r.kind !== "order")
            .slice()
            .reverse()
            .map((r) => (
              <li key={r.kind + r.version}>
                <b>
                  {r.kind} v{r.version}
                </b>
                <small>{new Date(r.at).toLocaleString()}</small>
              </li>
            ))}
        </ol>
      )}
    </div>
  );
}
const steps = [
  "Ready for pickup",
  "Prescription corrected",
  "Release blocked",
  "Clinical review renewed",
  "Preparation renewed",
  "Quality renewed",
  "Credentials verified",
  "Released",
];
const copy = [
  "All reviews reference prescription v1. Payment is settled.",
  "Right sphere: −1.50 D → −1.75 D. Prescription v1 is preserved.",
  "Preparation and quality referenced v1. Renew both for prescription v2.",
  "Prescription v2 is approved. Preparation and quality still need review.",
  "Work order v2 now references prescription v2. Quality is still pending.",
  "Quality now confirms prescription v2 and work order v2.",
  "Current reviews, settled payment, and collection code 482619 are verified.",
  "The order is released with the correction and renewed reviews in its history.",
];
export default function ShowSecurity() {
  const [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false),
    [blocked, setBlocked] = useState(false),
    [history, setHistory] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        setStep((s) => {
          if (s >= 5) {
            setPlaying(false);
            return 6;
          }
          return s + 1;
        }),
      2400,
    );
    return () => clearInterval(timer);
  }, [playing]);
  function next() {
    setStep((s) => Math.min(s + 1, 6));
    setBlocked(false);
  }
  return (
    <div className="security-stage">
      <div className="security-stage-top">
        <span className="quiet-label">
          <ShieldCheck size={16} /> Approval checks
        </span>
        <button className="text-button" onClick={() => setHistory(!history)}>
          {history ? "Hide history" : "History"}
        </button>
      </div>
      <div className="security-focus">
        <span
          className={"round-symbol " + (step > 0 && step < 6 ? "warning" : "")}
        >
          {step === 7 ? (
            <Check size={29} />
          ) : step > 0 && step < 6 ? (
            <LockKeyhole size={29} />
          ) : (
            <ShieldCheck size={29} />
          )}
        </span>
        <h2>{steps[step]}</h2>
        <p>
          {blocked
            ? step >= 5
              ? "Release blocked: collection credentials are unverified."
              : "Release blocked: prescription changed."
            : copy[step]}
        </p>
      </div>
      <div className="evidence-row">
        {[
          {
            name: "Prescription",
            version: step ? "v2 · −1.75 D" : "v1 · −1.50 D",
            valid: step === 0 || step >= 3,
          },
          {
            name: "Preparation",
            version: step >= 4 ? "Work order v2" : "Work order v1",
            valid: step === 0 || step >= 4,
          },
          {
            name: "Quality",
            version: step >= 5 ? "Rx v2 / Work v2" : "Rx v1 / Work v1",
            valid: step === 0 || step >= 5,
          },
          { name: "Payment", version: "₱4,090 settled", valid: true },
        ].map((e) => (
          <div className="evidence" key={e.name}>
            <span className={"evidence-dot " + (!e.valid ? "outdated" : "")}>
              {e.valid ? <Check size={13} /> : <span />}
            </span>
            <b>{e.name}</b>
            <span>{e.version}</span>
            <small>{e.valid ? "Current" : "Needs review"}</small>
          </div>
        ))}
      </div>
      {history && (
        <div className="security-history">
          <div>
            <b>Prescription v1</b>
            <span>Right −1.50 D · Left −1.25 D</span>
            <small>{step ? "Preserved" : "Approved"}</small>
          </div>
          {step > 0 && (
            <div>
              <b>Prescription v2</b>
              <span>Right −1.75 D · Left −1.25 D</span>
              <small>{step >= 3 ? "Approved" : "Pending review"}</small>
            </div>
          )}
          <ol>
            {steps.slice(0, step + 1).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      )}
      <div className="security-controls">
        <div>
          <button
            aria-label={playing ? "Pause" : "Play"}
            className="icon-button"
            onClick={() => {
              setBlocked(false);
              setPlaying(!playing);
            }}
            disabled={step >= 6}
          >
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button
            aria-label="Reset security demo"
            className="icon-button"
            onClick={() => {
              setStep(0);
              setPlaying(false);
              setBlocked(false);
            }}
          >
            <RotateCcw size={16} />
          </button>
          <span>{step + 1} / 8</span>
        </div>
        <div>
          {step > 0 && step < 6 && (
            <button
              className="secondary"
              onClick={() => {
                setStep((s) => Math.max(2, s));
                setBlocked(true);
              }}
            >
              Release
            </button>
          )}
          {step < 6 ? (
            <button className="primary" onClick={next}>
              {
                [
                  "Edit prescription",
                  "Check approvals",
                  "Approve prescription",
                  "Prepare",
                  "Approve quality",
                  "Verify collection",
                ][step]
              }
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              className="primary"
              disabled={step === 7}
              onClick={() => {
                setStep(7);
                setPlaying(false);
              }}
            >
              {step === 7 ? "Released" : "Release"}
              <Check size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  Check,
  LockKeyhole,
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
export const securitySteps = [
  "Ready for pickup",
  "Prescription changed",
  "Approvals need review",
  "Release blocked",
  "Clinical review renewed",
  "Preparation renewed",
  "Quality check renewed",
  "Credentials verified",
  "Pickup complete",
];
export const canRelease = (step: number) => step >= 7;
import { LiveSecurity } from "./ShowSecurity";
export default function Security(
  props: Partial<React.ComponentProps<typeof LiveSecurity>>,
) {
  if (props.sale && props.records)
    return (
      <LiveSecurity sale={props.sale} records={props.records}>
        {props.children}
      </LiveSecurity>
    );
  return <SecurityDemo />;
}
function SecurityDemo() {
  const [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        setStep((s) => {
          if (s >= 7) {
            setPlaying(false);
            return 7;
          }
          return s + 1;
        }),
      2600,
    );
    return () => clearInterval(timer);
  }, [playing]);
  const next = () => {
    setStep((s) => Math.min(s + 1, 7));
    setMessage("");
  };
  const descriptions = [
    "All evidence is current: prescription v1, work order v1, quality check v1, and settled payment.",
    "Dr. Mira Cruz corrects right-eye sphere from −1.50 D to −1.75 D. Prescription v1 stays in history; v2 becomes current.",
    "Preparation and quality approvals reference prescription v1. Those dependencies now need review. Payment remains settled.",
    "Release blocked: prescription changed. Preparation and quality checks must be renewed for prescription v2.",
    "The optometrist approves prescription v2. Preparation and quality are still outstanding.",
    "Work order v2 is prepared against prescription v2. A new quality check is still required.",
    "A new quality check confirms prescription v2 and work order v2. Verify the collection credentials next.",
    "Settlement, current approvals, and demo collection code 482619 have been verified. Release is now available.",
    "Glasses released. The correction and every renewed review remain in the visible activity history.",
  ];
  return (
    <div className="security-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={16} /> Simulated security workflow
          </span>
          <h1>Every approval has a context.</h1>
          <p>
            Follow what happens when a prescription changes after an order is
            ready.
          </p>
        </div>
        <span className="badge">Interactive demonstration</span>
      </div>
      <div className="security-layout">
        <aside className="panel steps">
          {securitySteps.map((s, i) => (
            <button
              key={s}
              className={step === i ? "current" : ""}
              disabled={i === 8 && step < 8}
              onClick={() => {
                setStep(i);
                setPlaying(false);
                setMessage("");
              }}
            >
              <span>{i < step ? <Check size={15} /> : i + 1}</span>
              {s}
            </button>
          ))}
        </aside>
        <section className="panel security-main">
          <div className="row">
            <span className="badge">GO-1042 · Isabel Santos</span>
            <span
              className={"badge " + (step >= 1 && step < 7 ? "amber" : "green")}
            >
              {step === 8
                ? "Released"
                : step >= 1 && step < 7
                  ? "Release on hold"
                  : "Evidence current"}
            </span>
          </div>
          <div className="security-symbol">
            <LockKeyhole size={34} />
          </div>
          <h2>{securitySteps[step]}</h2>
          <p className="description">{descriptions[step]}</p>
          <div className="dependency-list">
            {[
              [
                "Prescription",
                step >= 1 ? "v2 · −1.75 D" : "v1 · −1.50 D",
                step === 0 || step >= 4,
              ],
              [
                "Work order",
                step >= 5 ? "v2 → prescription v2" : "v1 → prescription v1",
                step === 0 || step >= 5,
              ],
              [
                "Quality check",
                step >= 6
                  ? "v2 → work order v2 / prescription v2"
                  : "v1 → work order v1 / prescription v1",
                step === 0 || step >= 6,
              ],
              ["Payment", "PAY-1042 · ₱4,090 settled", true],
              ["Collection credentials", "Code 482619", step >= 7],
            ].map(([name, version, valid]) => (
              <div key={String(name)}>
                <div>
                  <b>{name}</b>
                  <small>{version}</small>
                </div>
                <span className={"badge " + (valid ? "green" : "amber")}>
                  {valid ? "Current" : "Needs review"}
                </span>
              </div>
            ))}
          </div>
          <button
            className={canRelease(step) ? "primary" : "blocked-button"}
            disabled={step === 8}
            onClick={() => {
              if (canRelease(step)) {
                setStep(8);
                setPlaying(false);
                setMessage("Pickup completed successfully.");
              } else {
                setMessage(
                  step === 0
                    ? "Initial readiness confirmed. Continue to the prescription correction to explore invalidation."
                    : "Release blocked: prescription changed. Preparation and quality checks must be renewed for prescription v2.",
                );
                if (step > 0 && step < 4) setStep(3);
              }
            }}
          >
            {step === 8
              ? "Released"
              : canRelease(step)
                ? "Release glasses"
                : "Attempt pickup"}
          </button>
          {message && (
            <p role="status" className="notice">
              {message}
            </p>
          )}
          <div className="player">
            <button onClick={() => setPlaying(!playing)} disabled={step >= 7}>
              {playing ? <Pause size={16} /> : <Play size={16} />}{" "}
              {playing ? "Pause" : "Play"}
            </button>
            <button onClick={next} disabled={step >= 7}>
              Next Step <ChevronRight size={16} />
            </button>
            <button
              onClick={() => {
                setStep(0);
                setPlaying(false);
                setMessage("");
              }}
            >
              <RotateCcw size={16} /> Reset
            </button>
            <span>{Math.min(step + 1, 9)} of 9</span>
          </div>
        </section>
        <aside className="panel history">
          <h3>Visible history</h3>
          <p className="muted">Fictional clinical data</p>
          <div className="rx-history">
            <b>Prescription v1</b>
            <p>
              Right sphere −1.50 D<br />
              Left sphere −1.25 D
            </p>
            <span className="badge">
              {step >= 1 ? "Preserved · superseded" : "Approved"}
            </span>
          </div>
          {step >= 1 && (
            <div className="rx-history">
              <b>Prescription v2</b>
              <p>
                Right sphere −1.75 D<br />
                Left sphere −1.25 D
              </p>
              <span className="badge">
                {step >= 4 ? "Approved" : "Awaiting review"}
              </span>
            </div>
          )}
          <h3>Activity timeline</h3>
          <ol className="timeline">
            {securitySteps.slice(0, step + 1).map((s, i) => (
              <li key={s}>
                <small>Event {i + 1}</small>
                {s}
              </li>
            ))}
          </ol>
        </aside>
      </div>
      <p className="footnote">
        Scripted prototype only. This demonstrates dependency-aware checks; it
        does not implement production security, OPA enforcement, or tamper-proof
        logging. Steps can be revisited to explore a snapshot.
      </p>
    </div>
  );
}

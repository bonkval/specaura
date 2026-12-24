import { useEffect, useState } from "react";
import { Receiving, Report, type Row } from "./StockTools";
import { command } from "./api";
import { refreshCatalog } from "./Clinic";
type Assignment = { id: string; tasks: string[]; version: number };
type Alert = { id: number; event: string; reason: string };
export default function Operations({
  page,
  notify,
}: {
  page: string;
  notify: (text: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [patients, setPatients] = useState<Assignment[]>([]);
  const [staff, setStaff] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [matrix, setMatrix] = useState<{
    version: number;
    material: string[];
  }>();
  const [patient, pick] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const current = patients.find((p) => p.id === patient) ?? patients[0];
  async function load() {
    setRefreshing(true);
    setError("");
    try {
      if (page === "Receiving") await refreshCatalog();
      else if (page === "Reports") setRows((await command("export")).rows);
      else if (page === "Alerts") setAlerts((await command("reviews")).reviews);
      else {
        const data = await command("settings");
        setPatients(data.patients);
        setStaff(data.staff.map((s: { id: string }) => s.id));
        setMatrix({ ...data.policy.matrix, version: data.policy.version });
      }
      setLoaded(true);
    } catch {
      setError("Could not load this page. Refresh to try again.");
    } finally {
      setRefreshing(false);
    }
  }
  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      if (page === "Receiving") {
        const response = await command("receive", {
          id: crypto.randomUUID(),
          frame: Number(data.get("frame")),
          quantity: Number(data.get("quantity")),
          supplier: data.get("supplier"),
        });
        notify("Stock received. " + response.stock + " units now available.");
        form.reset();
      } else if (page === "Assignments") {
        await command("assign", {
          patient: current.id,
          staff: data.getAll("staff"),
          version: current.version,
        });
        notify("Assignments updated.");
      } else {
        await command("matrix", {
          version: matrix?.version,
          matrix: {
            rx: ["clinical", "work", "quality"],
            material: ["quality", ...data.getAll("material")],
            name: [],
          },
        });
        notify("Review policy saved.");
      }
      await load();
    } catch {
      setError("Update declined. Refresh to check the latest version.");
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const csv = [
      "Frame ID,Orders,Paid PHP",
      ...rows.map((row) => [row.frame, row._count, row._sum.paid].join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "specaura-totals.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <div className="opt-heading">
        <h1>{page}</h1>
        <button disabled={busy || refreshing} onClick={load}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {error && (
        <p className="opt-error" role="alert">
          {error}
        </p>
      )}
      {!loaded && !error && <p role="status">Loading {page.toLowerCase()}…</p>}
      {loaded && (
        <section className="opt-card opt-ops">
          {page === "Receiving" && (
            <Receiving onSubmit={submit} busy={busy || refreshing} />
          )}
          {page === "Assignments" && current && (
            <form onSubmit={submit} key={current.id + current.version}>
              <h2>Patient access</h2>
              <label>
                Patient
                <select
                  value={current.id}
                  onChange={(e) => pick(e.target.value)}
                >
                  {patients.map((p) => (
                    <option key={p.id}>{p.id}</option>
                  ))}
                </select>
              </label>
              <p>
                Choose staff who can access this patient's orders within their
                assigned role.
              </p>
              {staff.map((id) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    name="staff"
                    value={id}
                    defaultChecked={current.tasks.includes(id)}
                  />
                  {id}
                </label>
              ))}
              <button className="opt-action" disabled={busy}>
                Save assignments
              </button>
            </form>
          )}
          {page === "Policy" && matrix && (
            <form onSubmit={submit} key={matrix.version}>
              <h2>Review requirements · v{matrix.version}</h2>
              <p>
                Prescription changes require clinical review, preparation and
                quality checks. Name changes preserve approvals.
              </p>
              <h3>After a material change</h3>
              <p>
                The customer must accept the updated quote. A cashier must
                review existing payments before work continues.
              </p>
              <label>
                <input type="checkbox" checked disabled />
                Repeat quality checks
              </label>
              {["work", "clinical"].map((k) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    name="material"
                    value={k}
                    defaultChecked={matrix.material.includes(k)}
                  />
                  Repeat {k === "work" ? "preparation" : "clinical review"}
                </label>
              ))}
              <button className="opt-action" disabled={busy}>
                Save policy
              </button>
            </form>
          )}
          {page === "Alerts" && (
            <>
              <h2>Review queue</h2>
              {!alerts.length && <p>No alerts.</p>}
              {alerts.map((a) => (
                <div className="opt-event" key={a.id}>
                  <b>{a.reason}</b>
                  <p>{a.event}</p>
                </div>
              ))}
            </>
          )}
          {page === "Reports" && <Report rows={rows} download={download} />}
        </section>
      )}
    </>
  );
}

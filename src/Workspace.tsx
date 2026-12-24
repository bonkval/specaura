import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { type Account, Brand } from "./Clinic";
import { command, sessionChannel } from "./api";
import Store from "./Store";
import ClinicStaff from "./ClinicStaff";
import { Ambient } from "./StudioUI";
import "./studio.css";
import Operations from "./Operations";

const sections: Record<string, string[]> = {
  customer: ["Browse", "Try-on", "Compare", "My orders"],
  clinical: ["Clinical", "Security", "Certificates"],
  cashier: ["Payments", "Security"],
  inventory: ["Preparation", "Receiving", "Security"],
  release: ["Pickup", "Security"],
  quality: ["Quality", "Security"],
  service: ["After-care"],
  admin: ["Assignments", "Policy", "Alerts"],
  export: ["Reports"],
};
const phases: Record<string, number> = {
  "My orders": 3,
  Clinical: 4,
  Payments: 3,
  Preparation: 5,
  Quality: 5,
  Pickup: 6,
  "After-care": 7,
  Certificates: 7,
  Security: 8,
};
export default function Workspace({
  account,
  signedOut,
}: {
  account: Account;
  signedOut: () => void;
}) {
  const pages = sections[account.role] ?? [];
  const pageFromHash = () =>
    pages.find(
      (p) => p.toLowerCase().replaceAll(" ", "-") === location.hash.slice(1),
    ) ?? pages[0];
  const [page, setPage] = useState(pageFromHash);
  const [notice, setNotice] = useState<{
    message: string;
    undo?: () => void;
  }>();
  function notify(message: string, undo?: () => void) {
    setNotice({ message, undo });
  }
  const nav = useRef<HTMLElement>(null);
  const [exiting, setExiting] = useState(false);
  useLayoutEffect(() => {
    const rail = nav.current!;
    const active = rail.querySelector<HTMLElement>("[aria-current]");
    if (!active) return;
    const move = () => {
      rail.style.setProperty("--marker", active.offsetLeft + "px");
      rail.style.setProperty("--span", active.offsetWidth + "px");
    };
    const observer = new ResizeObserver(move);
    observer.observe(rail);
    observer.observe(active);
    move();
    return () => observer.disconnect();
  }, [page]);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    let pending: number | undefined;
    function sync() {
      const next = pageFromHash();
      window.clearTimeout(pending);
      if (next === page) {
        setExiting(false);
        return;
      }
      const change = () => {
        setExiting(false);
        setPage(next);
        setNotice(undefined);
        window.scrollTo(0, 0);
      };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches)
        return change();
      setExiting(true);
      pending = window.setTimeout(change, 85);
    }
    window.addEventListener("hashchange", sync);
    return () => {
      window.clearTimeout(pending);
      window.removeEventListener("hashchange", sync);
    };
  }, [page]);
  useEffect(() => {
    const timer = setTimeout(() => setNotice(undefined), 4800);
    return () => clearTimeout(timer);
  }, [notice]);
  function go(next: string) {
    // Disable outgoing controls immediately, including between staff tabs that share the same actions.
    if (next !== page) setExiting(true);
    location.hash = next.toLowerCase().replaceAll(" ", "-");
  }
  async function logout() {
    setLeaving(true);
    try {
      await command("logout");
      sessionStorage.removeItem("order");
      sessionChannel.postMessage("changed");
      signedOut();
    } catch {
      notify("Sign out failed. Please retry.");
      setLeaving(false);
    }
  }
  return (
    <div className="opt opt-work">
      <Ambient />
      <header className="opt-bar">
        <Brand />
        <nav ref={nav} aria-label="Workspace">
          {pages.map((p) => (
            <button
              key={p}
              aria-current={page === p ? "page" : undefined}
              onClick={() => go(p)}
            >
              {p}
            </button>
          ))}
        </nav>
        <div className="opt-user">
          <span>{account.id}</span>
          <button onClick={logout} disabled={leaving} aria-label="Sign out">
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </header>
      <main className="opt-body" data-exiting={exiting} inert={exiting}>
        {account.role === "customer" && (
          <Store account={account} page={page} go={go} notify={notify} />
        )}
        {page in phases ? (
          <ClinicStaff account={account} phase={phases[page]} notify={notify} />
        ) : (
          account.role !== "customer" && (
            <Operations key={page} page={page} notify={notify} />
          )
        )}
      </main>
      {notice && (
        <div className="opt-toast" role="status">
          <span>{notice.message}</span>
          <button
            aria-label={notice.undo ? "Undo" : "Dismiss"}
            onClick={() => {
              notice.undo?.();
              setNotice(undefined);
            }}
          >
            {notice.undo ? "Undo" : "Dismiss"}
          </button>
        </div>
      )}
    </div>
  );
}

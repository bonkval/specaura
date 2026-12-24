import { lazy, Suspense, useEffect, useState } from "react";
import { Eye, EyeOff, Glasses, ArrowRight } from "lucide-react";
import { products } from "./data";
import { command, sessionChannel } from "./api";
const Bust = lazy(() => import("./Bust"));
const Workspace = lazy(() => import("./Workspace"));
import "./clinic.css";
import "./collection.css";
import "./fitting.css";
export type Account = {
  id: string;
  role: string;
  expires: string;
  patients: { id: string; count?: number; pending?: number }[];
};

export async function refreshCatalog() {
  const response = await fetch("/api/catalog", { cache: "no-store" });
  if (!response.ok) throw Error();
  const catalog = await response.json();
  if (!catalog.length) throw Error();
  products.splice(0, products.length, ...catalog);
}
export function Brand() {
  return (
    <div className="opt-brand">
      <Glasses size={34} strokeWidth={1.8} />
      Specaura
    </div>
  );
}
export default function Clinic() {
  const [restoring, restore] = useState(true);
  const [user, setUser] = useState<Account>();
  const [mode, setMode] = useState<"customer" | "staff" | "register">(
    "customer",
  );
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const registering = mode === "register";
  const staff = mode === "staff";
  function switchTo(next: typeof mode) {
    setMode(next);
    setError("");
    setVisible(false);
  }
  async function load() {
    const account = await command("me");
    if (account.anonymous) return;
    await refreshCatalog();
    setUser(account);
  }
  useEffect(() => {
    load()
      .catch(() => setError("Couldn’t restore your session. Sign in again."))
      .finally(() => restore(false));
    const reset = () => {
      sessionStorage.removeItem("order");
      location.replace("/");
    };
    sessionChannel.onmessage = reset;
    window.addEventListener("session-expired", reset);
    return () => {
      sessionChannel.onmessage = null;
      window.removeEventListener("session-expired", reset);
    };
  }, []);
  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(
      () => {
        sessionStorage.removeItem("order");
        location.replace("/");
      },
      Math.max(0, Date.parse(user.expires) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [user]);
  const placeholder = (
    <div className="opt opening" role="status">
      <Brand />
      <p>Opening workspace…</p>
      <div />
      <div />
    </div>
  );
  if (restoring) return placeholder;
  if (user)
    return (
      <Suspense fallback={placeholder}>
        <Workspace
          account={user}
          signedOut={() => {
            history.replaceState(null, "", "/");
            switchTo("customer");
            setUser(undefined);
          }}
        />
      </Suspense>
    );
  return (
    <main className="opt opt-login">
      <div className="opt-entry">
        <Brand />
        <form
          key={mode}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const form = new FormData(e.currentTarget);
            if (
              registering &&
              form.get("password") !== form.get("confirmation")
            ) {
              setError("Passwords must match.");
              return;
            }
            form.delete("confirmation");
            if (!registering && !staff) form.set("otp", "");
            setBusy(true);
            setError("");
            const element = e.currentTarget;
            let signedIn = false;
            try {
              await command(
                registering ? "register" : "login",
                Object.fromEntries(form),
              );
              signedIn = true;
              element.reset();
              sessionStorage.removeItem("order");
              sessionChannel.postMessage("changed");
              await load();
            } catch {
              setError(
                signedIn
                  ? "Your account is signed in. Reload to reconnect to the catalog."
                  : registering
                    ? "Choose another username or sign in if you already have an account."
                    : staff
                      ? "Check your staff ID, password and current authenticator code."
                      : "Check your username and password. Staff members should select Staff.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <h1>
            {registering
              ? "Create account"
              : staff
                ? "Staff sign-in"
                : "Welcome back"}
          </h1>
          <p>
            {registering
              ? "Save your favorite frames and track orders with G. Optical."
              : staff
                ? "Open your G. Optical workspace."
                : "Sign in to explore frames, try them on and track your orders."}
          </p>
          {!registering && (
            <div className="opt-tabs">
              {(["customer", "staff"] as const).map((m) => (
                <button
                  type="button"
                  key={m}
                  disabled={busy}
                  aria-pressed={mode === m}
                  onClick={() => switchTo(m)}
                >
                  {m === "staff" ? "Staff" : "Customer"}
                </button>
              ))}
            </div>
          )}
          <label>
            {registering ? "Username" : staff ? "Staff ID" : "Account"}
            <input
              name="id"
              required
              maxLength={48}
              pattern={registering ? "[A-Za-z0-9_]{3,48}" : undefined}
              autoComplete="username"
              placeholder={staff ? "Your staff ID" : "Your username"}
            />
          </label>
          {registering && <small>3–48 letters, numbers or underscores.</small>}
          <div className="opt-password">
            <label>
              Password
              <input
                type={visible ? "text" : "password"}
                name="password"
                required
                minLength={registering ? 12 : undefined}
                maxLength={128}
                autoComplete={registering ? "new-password" : "current-password"}
                placeholder={
                  registering ? "At least 12 characters" : "Your password"
                }
              />
            </label>
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {registering && (
            <label>
              Confirm password
              <input
                required
                type="password"
                autoComplete="new-password"
                name="confirmation"
                placeholder="Repeat your password"
              />
            </label>
          )}
          {staff && (
            <>
              <label>
                Staff verification code
                <input
                  name="otp"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                />
              </label>
              <small>
                Use the current code from your authenticator app. Contact your
                administrator for the setup key.
              </small>
            </>
          )}
          {error && (
            <p className="opt-error" role="alert">
              {error}
            </p>
          )}
          <button className="opt-action" disabled={busy}>
            {busy ? "Please wait…" : registering ? "Create account" : "Sign in"}
            <ArrowRight size={18} />
          </button>
          {!staff && (
            <div className="opt-switch">
              {registering ? "Already registered?" : "New to Specaura?"}{" "}
              <button
                disabled={busy}
                type="button"
                onClick={() => switchTo(registering ? "customer" : "register")}
              >
                {registering ? "Back to sign in" : "Create customer account"}
              </button>
            </div>
          )}
        </form>
        <footer>G. Optical</footer>
      </div>
      <aside>
        <Suspense fallback={null}>
          <Bust
            angle={-0.32}
            model={staff ? "Nico" : "Mia"}
            product={products[3]}
            portrait
          />
        </Suspense>
        <div>
          <strong>The Weekender</strong>
          <span>Silver aviator</span>
        </div>
      </aside>
    </main>
  );
}

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Glasses,
  RotateCcw,
 Plus,
 X,
  SlidersHorizontal,
  Bookmark,
} from "lucide-react";
import { products, money, readStore, type Order } from "./data";
import Frame from "./Frame";
import ShowSecurity from "./ShowSecurity";
import Terms from "./Terms";
import WindowControls from "./WindowControls";
import {
  phases,
  titles,
  subtitles,
  loadShowcase,
  initialState,
  exampleOrder,
  lensOptions,
  chosenProducts,
} from "./showcaseState";
import "./showcase.css";
import "./macos.css";
import "./fullscreen.css";
import "./portrait.css";
import "./study-accent.css";
import "./ar-illustration.css";
import ARFittingScene from "./ARFittingScene";
const Camera = lazy(() => import("./Camera"));
import type { Account } from "./Clinic";
import { ClinicStaff } from "./Staff";
import { command, sessionChannel } from "./api";
import Capture from "./Capture";
export default function Showcase({ account }: { account?: Account }) {
  const [tone, setTone] = useState("");
  const [face, setFace] = useState("");
  const [contrast, setContrast] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (account?.role !== "customer") return;
    let active = true;
    command("passport")
      .then(({ saved }) => {
        if (!active || !saved) return;
        setTone(saved.tone || "");
        setFace(saved.shape || "");
        setContrast(saved.contrast || "");
        setState((s) => ({
          ...s,
          selected: saved.ids.filter((id: number) =>
            products.some((p) => p.id === id),
          ),
        }));
      })
      .catch(() => setNotice("Passport unavailable."));
    return () => {
      active = false;
    };
  }, [account]);
  const [phase, setPhase] = useState(() =>
      Math.max(
        0,
        phases.findIndex((p) => p.toLowerCase() === location.hash.slice(1)),
      ),
    ),
    [state, setState] = useState(() =>
      account ? { ...initialState, selected: [] } : loadShowcase(),
    ),
    [termsAccepted, setTermsAccepted] = useState(
      () => !!account || readStore("termsAccepted", false),
    ),
    [camera, setCamera] = useState(false),
    [filters, setFilters] = useState(false),
    [budget, setBudget] = useState(4000),
    [shape, setShape] = useState("All"),
    [notice, setNotice] = useState(""),
    [code, setCode] = useState(""),
    [serviceType, setServiceType] = useState("Adjustment"),
    [notes, setNotes] = useState(""),
    [showServices, setShowServices] = useState(false);
  const [windowState, setWindowState] = useState<
      "open" | "minimized" | "closed"
    >("open"),
    [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    const sync = () => setZoomed(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const payLock = useRef(false);
  const product = products.find((p) => p.id === state.focus) || products[0];
  const selected = chosenProducts(state.selected);
  const quoteProducts = selected.length
    ? selected
    : account
      ? [product]
      : products.slice(0, 3);
  const quoteProduct = quoteProducts[state.quote % quoteProducts.length];
  const clinicFrame =
    quoteProducts.find((p) => p.id === product.id) || quoteProducts[0];
  const lens = lensOptions[state.quote];
  const quoteTotal = quoteProduct.price + (state.rx ? lens.cost : 0);
  const order = state.order || exampleOrder(phase);
  const orderProduct =
    products.find((p) => p.id === order.productId) || product;
  const approved = !order.rx || order.clinical;
  const ready =
    approved &&
    order.prep &&
    order.quality &&
    order.paid === order.total &&
    order.verified;
  useEffect(() => {
    try {
      if (account) return;
      localStorage.setItem("specaura.v1.showcase", JSON.stringify(state));
    } catch {
      setNotice(
        "Local saving unavailable. Changes will last for this session.",
      );
    }
  }, [state]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setCamera(false);
        setFilters(false);
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        camera ||
        windowState !== "open" ||
        !termsAccepted
      )
        return;
      if (e.key === "ArrowRight") go(Math.min(8, phase + 1));
      if (e.key === "ArrowLeft") go(Math.max(0, phase - 1));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [phase, camera, termsAccepted, windowState]);
  useEffect(() => {
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  function go(i: number) {
    setCamera(false);
    setPhase(i);
    setNotice("");
    history.replaceState(null, "", "#" + phases[i].toLowerCase());
  }
  function update(patch: Partial<Order>, event: string) {
    setState((s) => ({
      ...s,
      order: {
        ...(s.order || exampleOrder(phase)),
        ...patch,
        timeline: [...(s.order || exampleOrder(phase)).timeline, event],
      },
    }));
  }
  function toggle(id: number) {
    setState((s) => ({
      ...s,
      selected: s.selected.includes(id)
        ? s.selected.filter((n) => n !== id)
        : s.selected.length < 4
          ? [...s.selected, id]
          : s.selected,
    }));
    if (!state.selected.includes(id) && state.selected.length >= 4)
      setNotice("Four frames selected. Remove one to add another.");
  }
  function pay() {
    if (payLock.current || state.order) return;
    payLock.current = true;
    const newOrder: Order = {
      ...exampleOrder(phase),
      id: "GO-" + Date.now().toString().slice(-6),
      productId: quoteProduct.id,
      rx: state.rx,
      lens: state.rx ? lens.name : "Frame only",
      total: quoteTotal,
      paid: Math.round(quoteTotal / 2),
      timeline: [
        "Preorder created",
        `Demo payment · ${money(Math.round(quoteTotal / 2))}`,
      ],
    };
    setState((s) => ({ ...s, order: newOrder }));
  }
  const available = products.filter(
    (p) =>
      p.stock > 0 &&
      p.price <= budget &&
      (shape === "All" || p.shape === shape),
  );
  const stripStart = account
    ? Math.max(
        0,
        Math.floor(available.findIndex((p) => p.id === product.id) / 4) * 4,
      )
    : 0;
  const strip = account
    ? available.slice(stripStart, stripStart + 4)
    : available;
 function preferences() {
    return {
      ids: state.selected,
      tone: tone || undefined,
      shape: face || undefined,
      contrast: contrast || undefined,
    };
  }
  function cycle(delta: number) {
    const list = available.length ? available : products.filter((p) => p.stock);
    const index = list.findIndex((p) => p.id === product.id);
    setState((s) => ({
      ...s,
      focus: list[(index + delta + list.length) % list.length].id,
    }));
  }
  return (
    <div className={"showcase mac-desktop " + (zoomed ? "is-zoomed" : "")}>
      {windowState !== "open" && (
        <div className="desktop-restore">
          <button
            aria-label={
              windowState === "minimized" ? "Restore Specaura" : "Open Specaura"
            }
            onClick={() => setWindowState("open")}
          >
            <img src="/brand/g-optical-original.png" alt="G Optical" />
            <span>
              {windowState === "minimized"
                ? "Restore Specaura"
                : "Open Specaura"}
            </span>
          </button>
        </div>
      )}
      <div
        className="mac-app-window"
        style={windowState !== "open" ? { display: "none" } : undefined}
      >
        <header className="show-header">
          <WindowControls
            name="showcase"
            onClose={() => {
              setCamera(false);
              setWindowState("closed");
            }}
            onMinimize={() => {
              setCamera(false);
              setWindowState("minimized");
            }}
            onZoom={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => setZoomed(false));
              } else if (
                typeof document.documentElement.requestFullscreen === "function"
              ) {
                document.documentElement
                  .requestFullscreen()
                  .then(() => setZoomed(true))
                  .catch(() =>
                    setNotice("Full screen is unavailable in this browser."),
                  );
              } else {
                setNotice("This browser already uses the full available page.");
              }
            }}
            zoomed={zoomed}
          />
          <a
            href="#browse"
            className="show-brand"
            onClick={(e) => {
              e.preventDefault();
              go(0);
            }}
          >
            <img src="/brand/g-optical-original.png" alt="G Optical" />
          </a>
          <span className="app-window-title">Specaura</span>
          <button
            className="reset-show"
            onClick={() => {
              if (account) {
                setCamera(false);
                sessionStorage.removeItem("order");
                void command("logout")
                  .then(() => {
                    sessionChannel.postMessage("changed");
                    location.replace("/");
                  })
                  .catch(() => setNotice("Sign out failed. Retry."));
                return;
              }
              if (confirm("Reset the showcase and its demo records?")) {
                setState(initialState);
                setCode("");
                setNotes("");
                payLock.current = false;
                go(0);
              }
            }}
          >
            <RotateCcw size={14} /> {account ? "Sign out" : "Reset"}
          </button>
        </header>
        <nav className="phase-nav" aria-label="Workflow phases">
          {phases.map((p, i) => (
            <button
              key={p}
              aria-current={phase === i ? "step" : undefined}
              onClick={() => go(i)}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              {p}
            </button>
          ))}
        </nav>
        <main className="show-main">
          <div className="show-title">
            <span>
              {phase === 8
                ? "Security module"
                : `Phase ${String(phase + 1).padStart(2, "0")}`}
            </span>
            <h1>{titles[phase]}</h1>
            <p>
              {account && phase === 3
                ? "Accept a reviewed quote and track payments."
                : account && phase === 4
                  ? "Review the prescription before accepting the quote."
                  : subtitles[phase]}
            </p>
          </div>
          <section
            key={phase}
            className={"module-stage phase-" + phase}
            aria-label={`${phases[phase]} module`}
          >
            {phase === 0 && (
              <div className="browse-module">
                <div className="stage-toolbar">
                  <div className="pill-switch">
                    {["All", "Round", "Square", "Cat-eye", "Aviator"].map(
                      (s) => (
                        <button
                          key={s}
                          className={shape === s ? "active" : ""}
                          onClick={() => {
                            setShape(s);
                            const p = products.find(
                              (p) =>
                                p.stock &&
                                p.price <= budget &&
                                (s === "All" || p.shape === s),
                            );
                            if (p) setState((v) => ({ ...v, focus: p.id }));
                          }}
                        >
                          {s === "All" ? "All frames" : s}
                        </button>
                      ),
                    )}
                  </div>
                  <div className="budget-wrap">
                    <button
                      className="text-button"
                      onClick={() => setFilters(!filters)}
                    >
                      <SlidersHorizontal size={15} /> Budget
                    </button>
                    {filters && (
                      <div className="budget-popover">
                        <label>
                          Up to {money(budget)}
                          <input
                            type="range"
                            aria-label="Budget"
                            min="2300"
                            max="4000"
                            step="100"
                            value={budget}
                            onChange={(e) => {
                              const value = Number(e.target.value);
                              setBudget(value);
                              const p = products.find(
                                (p) =>
                                  p.stock &&
                                  p.price <= value &&
                                  (shape === "All" || p.shape === shape),
                              );
                              if (p) setState((s) => ({ ...s, focus: p.id }));
                            }}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
                <div className="frame-display">
                  <button
                    className="cycle left"
                    aria-label="Previous frame"
                    onClick={() => cycle(-1)}
                  >
                    <ChevronLeft size={21} />
                  </button>
                  {available.length ? (
                    <Frame product={product} interactive />
                  ) : (
                    <p>
                      No frames in this range. Raise your budget or choose
                      another shape.
                    </p>
                  )}
                  <button
                    className="cycle right"
                    aria-label="Next frame"
                    onClick={() => cycle(1)}
                  >
                    <ChevronRight size={21} />
                  </button>
                </div>
                <div className="frame-caption">
                  <div>
                    <h2>{product.name}</h2>
                    <p>
                      <i style={{ background: product.hex }} />
                      {product.color}
                      <span> / </span>
                      {product.material}
                    </p>
                  </div>
                  <div>
                    <b>{money(product.price)}</b>
                    <button
                      className={
                        "select-action " +
                        (state.selected.includes(product.id)
                          ? "is-selected"
                          : "")
                      }
                      disabled={!available.length}
                      onClick={() => toggle(product.id)}
                    >
                      {state.selected.includes(product.id) ? (
                        <Check size={14} />
                      ) : (
                        <Plus size={14} />
                      )}{" "}
                      {state.selected.includes(product.id)
                        ? "Selected"
                        : "Select"}
                    </button>
                  </div>
                </div>
                <div className="thumbnail-strip">
                  {strip.map((p) => (
                    <button
                      key={p.id}
                      className={p.id === product.id ? "focused" : ""}
                      onClick={() => setState((s) => ({ ...s, focus: p.id }))}
                      aria-label={`View ${p.name}`}
                    >
                      <Frame product={p} flat />
                      <span>{p.name}</span>
                      {state.selected.includes(p.id) && (
                        <i>
                          <Check size={10} />
                        </i>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {phase === 1 && (
              <div className="tryon-module">
                <div className="tryon-art tryon-animated">
                  {!camera && (
                    <ARFittingScene
                      product={product}
                      onProductChange={(p) =>
                        setState((s) => ({ ...s, focus: p.id }))
                      }
                    />
                  )}
                </div>
                <div className="tryon-caption">
                  <h2>Your own fitting room.</h2>
                  <p>Try your selected frame.</p>
                  {account && (
                    <div>
                      {[
                        [tone, setTone, ["warm", "cool", "neutral"], "Tone"],
                        [
                          face,
                          setFace,
                          ["round", "oval", "square", "heart"],
                          "Face shape",
                        ],
                        [contrast, setContrast, ["low", "high"], "Contrast"],
                      ].map(([value, set, options, name]) => (
                        <select
                          aria-label={String(name)}
                          key={String(name)}
                          value={String(value)}
                          onChange={(e) =>
                            (set as (v: string) => void)(e.target.value)
                          }
                        >
                          <option value="">{String(name)}</option>
                          {(options as string[]).map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      ))}
                      <button
                        onClick={async () => {
                          try {
                            const { ranked } = await command("rank", {
                              ...preferences(),
                              budget,
                              progressive: state.rx && state.quote === 2,
                            });
                            if (ranked.length)
                              setState((s) => ({ ...s, focus: ranked[0].id }));
                            setNotice(ranked[0]?.reason || "No matches.");
                          } catch {
                            setNotice("Continue manually.");
                          }
                        }}
                      >
                        Suggest
                      </button>
                    </div>
                  )}
                  <button className="primary" onClick={() => setCamera(true)}>
                    Try on
                  </button>
                  <button className="text-button" onClick={() => go(2)}>
                    Skip <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}
            {phase === 2 && (
              <div className="compare-module">
                <div className="stage-toolbar">
                  <span className="quiet-label">
                    {selected.length} of 4 frames selected{" "}
                    {account && state.rx && "· Preliminary estimate"}
                  </span>
                  <div className="pill-switch">
                    <button
                      className={!state.rx ? "active" : ""}
                      onClick={() =>
                        setState((s) => ({
                          ...s,
                          rx: false,
                          quote: account ? 0 : s.quote,
                        }))
                      }
                    >
                      Frame only
                    </button>
                    <button
                      className={state.rx ? "active" : ""}
                      onClick={() =>
                        setState((s) => ({
                          ...s,
                          rx: true,
                          quote: account ? 0 : s.quote,
                        }))
                      }
                    >
                      Prescription lenses
                    </button>
                  </div>
                </div>
                <div className="comparison-frames">
                  {quoteProducts.map((p) => (
                    <div key={p.id}>
                      <button
                        className="remove-frame"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => toggle(p.id)}
                      >
                        <X size={13} />
                      </button>
                      {account ? (
                        <button
                          aria-label={"Quote " + p.name}
                          onClick={() =>
                            setState((s) => ({ ...s, focus: p.id, quote: 0 }))
                          }
                        >
                          <Frame product={p} flat />
                        </button>
                      ) : (
                        <Frame product={p} />
                      )}
                      <h3>{p.name}</h3>
                      <p>
                        {p.color} · {p.shape}
                      </p>
                      <b>{money(p.price)}</b>
                    </div>
                  ))}
                </div>
                <div className="quote-options">
                  {[0, 1, 2].map((i) => {
                    const p =
                      account && state.rx
                        ? clinicFrame
                        : quoteProducts[i % quoteProducts.length];
                    if (
                      account &&
                      ((state.rx && i === 2 && !p.progressive) ||
                        (!state.rx && i >= quoteProducts.length))
                    )
                      return null;
                    return (
                      <button
                        key={i}
                        className={state.quote === i ? "chosen-quote" : ""}
                        onClick={() => setState((s) => ({ ...s, quote: i }))}
                      >
                        <span className="radio-dot" />
                        <div>
                          <b>
                            {state.rx
                              ? account && i === 2
                                ? "Progressive"
                                : lensOptions[i].name
                              : p.name}
                          </b>
                          <span>
                            {p.name}{" "}
                            {state.rx
                              ? `· Frame ${money(p.price)} + lenses ${money(lensOptions[i].cost)}`
                              : "· Frame only"}
                          </span>
                        </div>
                        <strong>
                          {money(
                            p.price + (state.rx ? lensOptions[i].cost : 0),
                          )}
                        </strong>
                      </button>
                    );
                  })}
                </div>
                <div className="compare-actions">
                  <button
                    className="text-button"
                    onClick={() => {
                      if (account) {
                        void command("save", preferences())
                          .then(() => setNotice("Passport saved."))
                          .catch(() => setNotice("Unable to save."));
                        return;
                      }
                      localStorage.setItem(
                        "specaura.v1.passport",
                        JSON.stringify({
                          selected: state.selected,
                          rx: state.rx,
                          quote: state.quote,
                        }),
                      );
                      setNotice("Passport saved.");
                    }}
                  >
                    <Bookmark size={15} /> Save passport
                  </button>
                  {account && (
                    <>
                      <button
                        onClick={() =>
                          command("delete")
                            .then(() => setNotice("Passport deleted."))
                            .catch(() => setNotice("Delete failed."))
                        }
                      >
                        Delete passport
                      </button>
                      <button
                        onClick={async () => {
                          if (
                            !confirm("Share a voluntary rating for research?")
                          )
                            return;
                          const rating = Number(
                            prompt("Rate " + product.name + " from 1 to 5"),
                          );
                          if (!rating) return;
                          try {
                            await command("rate", {
                              frame: product.id,
                              research: true,
                              rating,
                            });
                            setNotice("Rating recorded.");
                          } catch {
                            setNotice("Rating unavailable.");
                          }
                        }}
                      >
                        Rate for research
                      </button>
                    </>
                  )}
                  <button
                    className="primary"
                    disabled={pending}
                    onClick={async () => {
                      if (account) {
                        setPending(true);
                        try {
                          const { sale } = await command("quote", {
                            patient: account.patients[0]?.id,
                            frame: state.rx ? clinicFrame.id : quoteProduct.id,
                            rx: state.rx,
                            lens: state.rx ? state.quote : 0,
                          });
                          sessionStorage.setItem("order", sale.id);
                        } catch {
                          setNotice(
                            "Select an available frame and compatible lens.",
                          );
                          return;
                        } finally {
                          setPending(false);
                        }
                      }
                      go(3);
                    }}
                  >
                    Continue <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}
            {account && phase >= 3 && (
              <ClinicStaff account={account} phase={phase} notify={setNotice} />
            )}
            {!account && phase === 3 && (
              <div className="split-module">
                <div className="order-visual">
                  <Frame product={state.order ? orderProduct : quoteProduct} />
                  <h2>{state.order ? orderProduct.name : quoteProduct.name}</h2>
                  <p>
                    {state.order ? orderProduct.color : quoteProduct.color} ·{" "}
                    {state.order
                      ? order.lens
                      : state.rx
                        ? lens.name
                        : "Frame only"}
                  </p>
                </div>
                <div className="receipt">
                  <span className="quiet-label">
                    {state.order ? "Preorder confirmed" : "Order summary"}
                  </span>
                  <h2>
                    {state.order ? "Reserved for you." : money(quoteTotal)}
                  </h2>
                  {state.order ? (
                    <>
                      <span className="reserved-tag">
                        <Check size={13} /> Stock reserved · {order.id}
                      </span>
                      <dl>
                        <div>
                          <dt>Paid</dt>
                          <dd>{money(order.paid)}</dd>
                        </div>
                        <div>
                          <dt>Balance</dt>
                          <dd>{money(order.total - order.paid)}</dd>
                        </div>
                        <div>
                          <dt>Payment record</dt>
                          <dd>PAY-{order.id.slice(3)}</dd>
                        </div>
                      </dl>
                      <button
                        className="primary"
                        onClick={(e) => {
                          if (e.detail < 2) go(4);
                        }}
                      >
                        Continue <ArrowRight size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <dl>
                        <div>
                          <dt>Frame</dt>
                          <dd>{money(quoteProduct.price)}</dd>
                        </div>
                        {state.rx && (
                          <div>
                            <dt>{lens.name} lenses</dt>
                            <dd>{money(lens.cost)}</dd>
                          </div>
                        )}
                        <div className="receipt-total">
                          <dt>50% deposit</dt>
                          <dd>{money(Math.round(quoteTotal / 2))}</dd>
                        </div>
                      </dl>
                      <button className="primary" onClick={pay}>
                        Pay deposit <ArrowRight size={16} />
                      </button>
                    </>
                  )}
                  <small>In-person purchase is also available.</small>
                </div>
              </div>
            )}
            {!account && phase === 4 && (
              <div className="clinical-module">
                <div className="clinical-top">
                  <div>
                    <span className="quiet-label">{order.patient}</span>
                    <h2>
                      Prescription <span>v1</span>
                    </h2>
                  </div>
                  <span className="status-label">
                    {!order.rx
                      ? "Frame only"
                      : order.clinical
                        ? "Approved"
                        : "Awaiting review"}
                  </span>
                </div>
                {order.rx ? (
                  <>
                    <div className="prescription-table">
                      <div>
                        <span>Eye</span>
                        <span>Sphere</span>
                        <span>Cylinder</span>
                        <span>Axis</span>
                      </div>
                      <div>
                        <b>Right</b>
                        <strong>−1.50</strong>
                        <span>−0.50</span>
                        <span>180°</span>
                      </div>
                      <div>
                        <b>Left</b>
                        <strong>−1.25</strong>
                        <span>−0.25</span>
                        <span>170°</span>
                      </div>
                    </div>
                    <div className="lens-review">
                      <div>
                        <span className="quiet-label">Lens choice</span>
                        <b>{order.lens}</b>
                      </div>
                      <span>Work order v1</span>
                    </div>
                    <div className="module-action">
                      <button
                        className="primary"
                        disabled={order.clinical}
                        onClick={() =>
                          update({ clinical: true }, "Prescription v1 approved")
                        }
                      >
                        {order.clinical ? (
                          <>
                            <Check size={16} /> Approved
                          </>
                        ) : (
                          "Approve"
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="bypass-state">
                    <Check size={33} />
                    <h3>No lens review needed.</h3>
                    <p>Frame-only purchase.</p>
                    <button className="primary" onClick={() => go(5)}>
                      Continue <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
            {!account && phase === 5 && (
              <div className="preparation-module">
                <div className="preparation-visual">
                  <Frame product={orderProduct} />
                  <div>
                    <span className="quiet-label">
                      {order.id} · Work order v1
                    </span>
                    <h2>{orderProduct.name}</h2>
                    <p>
                      {order.rx ? "Prescription v1" : "Frame-only preparation"}
                    </p>
                  </div>
                  <button
                    className="secondary"
                    disabled={order.prep || !approved}
                    onClick={() =>
                      update(
                        { prep: true },
                        "Preparation complete · work order v1",
                      )
                    }
                  >
                    {order.prep ? (
                      <>
                        <Check size={15} /> Prepared
                      </>
                    ) : (
                      "Prepare"
                    )}
                  </button>
                  {!approved && (
                    <button className="text-button" onClick={() => go(4)}>
                      Review prescription <ArrowRight size={14} />
                    </button>
                  )}
                </div>
                <div className="quality-list">
                  <span className="quiet-label">Quality check</span>
                  <h2>A closer look.</h2>
                  {(order.rx
                    ? [
                        "Lens power matches prescription v1",
                        "Frame and finish inspected",
                        "Order and packaging complete",
                      ]
                    : [
                        "Correct frame and color",
                        "Hinges and finish inspected",
                        "Order and packaging complete",
                      ]
                  ).map((label, i) => (
                    <label
                      key={label}
                      className={
                        "quality-item " + (order.checks[i] ? "checked" : "")
                      }
                    >
                      <input
                        type="checkbox"
                        aria-label={label}
                        disabled={!order.prep || order.quality}
                        checked={order.checks[i]}
                        onChange={(e) => {
                          const checks = [...order.checks];
                          checks[i] = e.target.checked;
                          update({ checks }, "Quality checklist updated");
                        }}
                      />
                      <span className="custom-check">
                        {order.checks[i] && <Check size={14} />}
                      </span>
                      {label}
                    </label>
                  ))}
                  <button
                    className="primary"
                    disabled={
                      !order.prep ||
                      !order.checks.every(Boolean) ||
                      order.quality
                    }
                    onClick={() =>
                      update(
                        { quality: true },
                        "Approved · work order v1 / prescription v1",
                      )
                    }
                  >
                    {order.quality ? (
                      <>
                        <Check size={15} /> Approved
                      </>
                    ) : (
                      "Approve"
                    )}
                  </button>
                </div>
              </div>
            )}
            {!account && phase === 6 && (
              <div className="pickup-module">
                <div className="pickup-top">
                  <span
                    className={
                      "round-symbol " + (order.released ? "complete" : "")
                    }
                  >
                    <Check size={29} />
                  </span>
                  <h2>
                    {order.released ? "Collected." : "The final handover."}
                  </h2>
                  <p>
                    {order.id} · {order.patient}
                  </p>
                </div>
                <div className="pickup-checks">
                  <div>
                    <span>Balance</span>
                    <b>{money(order.total - order.paid)}</b>
                    <button
                      className="text-button"
                      disabled={order.paid === order.total}
                      onClick={() =>
                        update({ paid: order.total }, "Demo balance settled")
                      }
                    >
                      {order.paid === order.total ? (
                        <>
                          <Check size={14} /> Settled
                        </>
                      ) : (
                        "Settle balance"
                      )}
                    </button>
                  </div>
                  <div>
                    <span>Reviews</span>
                    <b>
                      {approved && order.prep && order.quality
                        ? "Current"
                        : "Pending"}
                    </b>
                    <button
                      className="text-button"
                      onClick={() => go(!approved ? 4 : 5)}
                    >
                      {approved && order.prep && order.quality
                        ? "Review"
                        : "Review"}
                      <ArrowRight size={13} />
                    </button>
                  </div>
                  <div>
                    <span>Collection code</span>
                    <input
                      aria-label="Collection code"
                      value={code}
                      maxLength={6}
                      placeholder="482619"
                      disabled={order.verified}
                      onChange={(e) => setCode(e.target.value)}
                    />
                    <button
                      className="text-button"
                      disabled={order.verified}
                      onClick={() => {
                        if (code === order.code)
                          update(
                            { verified: true },
                            "Collection code verified",
                          );
                        else setNotice(`Use code ${order.code}.`);
                      }}
                    >
                      {order.verified ? (
                        <>
                          <Check size={14} /> Verified
                        </>
                      ) : (
                        "Verify"
                      )}
                    </button>
                  </div>
                </div>
                <div className="pickup-bottom">
                  <small>Collection code: {order.code}</small>
                  <button
                    className="primary"
                    disabled={!ready || order.released}
                    onClick={() =>
                      update({ released: true }, "Glasses released")
                    }
                  >
                    {order.released ? "Pickup complete" : "Release"}
                    <Check size={16} />
                  </button>
                </div>
              </div>
            )}
            {!account && phase === 7 && (
              <div className="aftercare-module">
                <div className="care-visual">
                  <div className="care-ring">
                    <Glasses size={66} strokeWidth={1} />
                  </div>
                  <h2>A fit that stays right.</h2>
                  <p>
                    {order.id} · {order.patient}
                  </p>
                  <span className="quiet-label">Order history</span>
                </div>
                <div className="service-editor">
                  <span className="quiet-label">After-sales service</span>
                  <div className="pill-switch">
                    {["Adjustment", "Repair", "Approved return"].map((t) => (
                      <button
                        key={t}
                        className={serviceType === t ? "active" : ""}
                        onClick={() => setServiceType(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <label htmlFor="service-notes">Service notes</label>
                  <textarea
                    id="service-notes"
                    placeholder="What needs a little care?"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                  <button
                    className="primary"
                    disabled={!notes.trim()}
                    onClick={() => {
                      const service = {
                        type: serviceType,
                        notes: notes.trim(),
                        status: "Recorded",
                      };
                      setState((s) => ({
                        ...s,
                        services: [...s.services, service],
                        order: s.order
                          ? {
                              ...s.order,
                              services: [...s.order.services, service],
                              timeline: [
                                ...s.order.timeline,
                                `${serviceType} recorded`,
                              ],
                            }
                          : s.order,
                      }));
                      setNotes("");
                      setNotice("Service saved.");
                      setShowServices(true);
                    }}
                  >
                    Save <Plus size={15} />
                  </button>
                  {state.services.length > 0 && (
                    <button
                      className="text-button"
                      onClick={() => setShowServices(!showServices)}
                    >
                      {showServices ? "Hide" : "View"} service history (
                      {state.services.length})
                    </button>
                  )}
                  {showServices && (
                    <div className="service-history">
                      {state.services.map((s, i) => (
                        <div key={i}>
                          <b>{s.type}</b>
                          <span>{s.notes}</span>
                          <small>{s.status}</small>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            {!account && phase === 8 && <ShowSecurity />}
          </section>
          <div className="phase-footer">
            <button
              className="text-button"
              disabled={phase === 0}
              onClick={() => go(phase - 1)}
            >
              <ArrowLeft size={14} /> Previous
            </button>
            <div className="phase-dots">
              {phases.map((p, i) => (
                <button
                  aria-label={`Go to ${p}`}
                  className={i === phase ? "current" : ""}
                  key={p}
                  onClick={() => go(i)}
                />
              ))}
            </div>
            <button
              className="text-button"
              disabled={phase === 8}
              onClick={() => go(phase + 1)}
            >
              {phase === 7
                ? "Security"
                : `Next: ${phases[Math.min(8, phase + 1)]}`}
              <ArrowRight size={14} />
            </button>
          </div>
        </main>
      </div>
      {!termsAccepted && (
        <Terms
          accept={() => {
            try {
              localStorage.setItem("specaura.v1.termsAccepted", "true");
            } catch {}
            setTermsAccepted(true);
          }}
        />
      )}
      {notice && (
        <div className="show-toast" role="status">
          <Check size={15} />
          {notice}
          <button
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {account && camera && (
        <Capture
          frame={product.id}
          close={(label) => {
            setCamera(false);
            if (label) setTone(label);
          }}
        />
      )}
      {!account && camera && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="panel">
                Loading fitting room…
                <button onClick={() => setCamera(false)}>Cancel</button>
              </div>
            </div>
          }
        >
          <Camera initialProduct={product} close={() => setCamera(false)} />
        </Suspense>
      )}
    </div>
  );
}

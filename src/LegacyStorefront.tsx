import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Glasses,
  Heart,
  SlidersHorizontal,
  ArrowUpRight,
  Check,
  Camera as CameraIcon,
  ShoppingBag,
  ShieldCheck,
  X,
  ArrowRight,
  RotateCcw,
  Search,
 Bookmark,
} from "lucide-react";
import {
  products,
  money,
  readStore,
  seedOrder,
  type Product,
  type Order,
} from "./data";
import Frame from "./Frame";
import Staff from "./Staff";
import Security from "./Security";
import "./styles.css";
import { useDialog } from "./useDialog";
const Camera = lazy(() => import("./Camera"));
import Clinic from "./Clinic";
export default function LegacyStorefront() {
  return import.meta.env.MODE === "clinic" ? <Clinic /> : <DemoStorefront />;
}
function DemoStorefront() {
  const [view, setView] = useState("store"),
    [tab, setTab] = useState("collection"),
    [favorites, setFavorites] = useState<number[]>(() =>
      readStore("favorites", []),
    ),
    [selected, setSelected] = useState<number[]>(() =>
      readStore("selection", []),
    ),
    [orders, setOrders] = useState<Order[]>(() =>
      readStore("orders", [seedOrder]),
    ),
    [deposit, setDeposit] = useState(() => readStore("deposit", 50)),
    [rx, setRx] = useState(false),
    [budget, setBudget] = useState(4000),
    [shape, setShape] = useState("All frames"),
    [query, setQuery] = useState(""),
    [sort, setSort] = useState("Featured"),
    [color, setColor] = useState(() => readStore("color", "No preference")),
    [camera, setCamera] = useState(false),
    [detail, setDetail] = useState<Product | null>(null),
    [quote, setQuote] = useState<{
      product: Product;
      lens: string;
      cost: number;
    } | null>(null),
    [phase, setPhase] = useState("compare"),
    [created, setCreated] = useState<Order | null>(null),
    [notice, setNotice] = useState(""),
    [reset, setReset] = useState(false);
  const payLock = useRef(false);
  useDialog(!!detail || reset);
  useEffect(() => {
    try {
      for (const [k, v] of Object.entries({
        favorites,
        selection: selected,
        orders,
        deposit,
        color,
      }))
        localStorage.setItem("specaura.v1." + k, JSON.stringify(v));
    } catch {
      setNotice(
        "Browser storage is unavailable. Records will last for this session only.",
      );
    }
  }, [favorites, selected, orders, deposit, color]);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setCamera(false);
        setDetail(null);
        setReset(false);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  function switchView(v: string) {
    setCamera(false);
    setView(v);
  }
  function toggle(id: number) {
    if (selected.includes(id)) setSelected(selected.filter((n) => n !== id));
    else if (selected.length === 4)
      setNotice("Compare up to four frames. Remove one to add another.");
    else setSelected([...selected, id]);
  }
  const selectedProducts = products.filter((p) => selected.includes(p.id));
  const filtered = products
    .filter(
      (p) =>
        (shape === "All frames" || p.shape === shape) &&
        p.price <= budget &&
        (tab !== "favorites" || favorites.includes(p.id)) &&
        `${p.name} ${p.color} ${p.material}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Price: low to high"
        ? a.price - b.price
        : sort === "Price: high to low"
          ? b.price - a.price
          : 0,
    );
  const reserved = (id: number) =>
    orders.filter((o) => o.productId === id).length;
  function stock(p: Product) {
    return Math.max(0, p.stock - reserved(p.id));
  }
  function startCompare() {
    setTab("quotes");
    setPhase("compare");
    setQuote(null);
    setCreated(null);
    payLock.current = false;
  }
  function pay() {
    if (payLock.current || !quote) return;
    if (stock(quote.product) < 1) {
      setNotice("This frame is no longer available. Choose another frame.");
      return;
    }
    payLock.current = true;
    const total = quote.product.price + quote.cost,
      id = "GO-" + Date.now().toString().slice(-7);
    const order: Order = {
      id,
      productId: quote.product.id,
      rx,
      lens: quote.lens,
      total,
      paid: Math.round((total * deposit) / 100),
      patient: "Alex Reyes",
      clinical: false,
      prep: false,
      quality: false,
      checks: [false, false, false],
      verified: false,
      released: false,
      code: String(Math.floor(100000 + Math.random() * 900000)),
      timeline: [
        "Preorder created · Alex Reyes (fictional)",
        `Demo payment received · PAY-${id.slice(3)} · ${deposit}% deposit`,
        "Stock reserved · 1 frame",
      ],
      services: [],
    };
    setOrders([order, ...orders]);
    setCreated(order);
    setPhase("success");
  }
  const quoteProducts = selectedProducts.length
    ? Array.from(
        { length: 3 },
        (_, i) => selectedProducts[i % selectedProducts.length],
      )
    : [];
  return (
    <>
      <header className="app-header">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            switchView("store");
            setTab("collection");
          }}
        >
          <span className="brand-mark">
            <Glasses size={27} />
          </span>
          <span>
            Specaura<small>for G. Optical</small>
          </span>
        </a>
        <nav className="view-switch" aria-label="Prototype views">
          <button
            className={view === "store" ? "active" : ""}
            onClick={() => switchView("store")}
          >
            Storefront
          </button>
          <button
            className={view === "staff" ? "active" : ""}
            onClick={() => switchView("staff")}
          >
            Staff workspace
          </button>
          <button
            className={view === "security" ? "active" : ""}
            onClick={() => switchView("security")}
          >
            <ShieldCheck size={15} /> Security demo
          </button>
        </nav>
        <button className="reset-button" onClick={() => setReset(true)}>
          <RotateCcw size={15} />
          <span>Reset demo</span>
        </button>
      </header>
      <div className="demo-ribbon">
        <span className="status-dot" /> Local prototype{" "}
        <span>Fictional records. Simulated payments.</span>
        <span className="ribbon-end">Made for a clearer everyday.</span>
      </div>
      {view === "store" ? (
        <>
          <nav className="shop-nav" aria-label="Shop">
            <div>
              <button
                className={tab === "collection" ? "chosen" : ""}
                onClick={() => setTab("collection")}
              >
                The collection
              </button>
              <button
                className={tab === "favorites" ? "chosen" : ""}
                onClick={() => setTab("favorites")}
              >
                Favorites <span>{favorites.length}</span>
              </button>
              <button
                className={tab === "quotes" ? "chosen" : ""}
                onClick={startCompare}
              >
                Compare & quotes <span>{selected.length}</span>
              </button>
            </div>
            <button onClick={() => setCamera(true)}>
              <CameraIcon size={17} /> Virtual try-on{" "}
              <span className="badge">Optional</span>
            </button>
          </nav>
          <main className="store-main">
            {tab !== "quotes" ? (
              <>
                <section className="hero">
                  <div className="hero-copy">
                    <span className="eyebrow">
                      Thoughtfully chosen. Uniquely you.
                    </span>
                    <h1>
                      Find your
                      <br />
                      everyday perspective.
                    </h1>
                    <p>
                      Good vision starts with a frame that feels like you.
                      <br />
                      Explore a considered collection, at your own pace.
                    </p>
                    <div className="hero-actions">
                      <button
                        className="primary"
                        onClick={() =>
                          document
                            .getElementById("collection")
                            ?.scrollIntoView({ behavior: "smooth" })
                        }
                      >
                        Explore the collection <ArrowRight size={16} />
                      </button>
                      <button onClick={() => setCamera(true)}>
                        <CameraIcon size={17} /> Try on virtually
                      </button>
                    </div>
                    <div className="hero-note">
                      <ShieldCheck size={16} /> Your camera is always your
                      choice.
                    </div>
                  </div>
                  <div className="hero-art">
                    <span className="hero-orbit" />
                    <Frame product={products[0]} />
                    <span className="hero-product">
                      The Everyday <span>Champagne titanium</span>
                    </span>
                    <span className="edition">A lighter way to see.</span>
                  </div>
                </section>
                <section className="shopping-section" id="collection">
                  <div className="collection-heading">
                    <div>
                      <h2>
                        {tab === "favorites"
                          ? "Your favorites"
                          : "A frame for every version of you."}
                      </h2>
                      <p>
                        {tab === "favorites"
                          ? "A little collection of the ones you love."
                          : "Distinctive shapes. Considered details. Everyday comfort."}
                      </p>
                    </div>
                    <label className="search">
                      <Search size={16} />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Find your frame"
                        aria-label="Search frames"
                      />
                    </label>
                  </div>
                  <div className="filters">
                    <div className="shape-tabs">
                      {[
                        "All frames",
                        "Round",
                        "Square",
                        "Cat-eye",
                        "Aviator",
                      ].map((s) => (
                        <button
                          key={s}
                          className={shape === s ? "active" : ""}
                          onClick={() => setShape(s)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <div className="filter-controls">
                      <label>
                        <SlidersHorizontal size={15} /> Budget{" "}
                        <select
                          aria-label="Budget"
                          value={budget}
                          onChange={(e) => setBudget(Number(e.target.value))}
                        >
                          <option value={4000}>Up to ₱4,000</option>
                          <option value={3000}>Up to ₱3,000</option>
                          <option value={2500}>Up to ₱2,500</option>
                        </select>
                      </label>
                      <select
                        aria-label="Sort frames"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                      >
                        <option>Featured</option>
                        <option>Price: low to high</option>
                        <option>Price: high to low</option>
                      </select>
                    </div>
                  </div>
                  <div className="catalog-meta">
                    <span>{filtered.length} thoughtfully selected frames</span>
                    <span>Complimentary fitting at G. Optical</span>
                  </div>
                  <div className="product-grid">
                    {filtered.map((p, i) => (
                      <article className="product-card" key={p.id}>
                        <div className={"product-art art-" + p.id}>
                          <span className="product-tag">
                            {!stock(p)
                              ? "Restocking"
                              : i === 0
                                ? "Everyday favorite"
                                : p.material.includes("titanium")
                                  ? "Light as air"
                                  : p.shape}
                          </span>
                          <button
                            className={
                              "favorite " +
                              (favorites.includes(p.id) ? "is-favorite" : "")
                            }
                            aria-label={`${favorites.includes(p.id) ? "Unfavorite" : "Favorite"} ${p.name}`}
                            onClick={() =>
                              setFavorites(
                                favorites.includes(p.id)
                                  ? favorites.filter((n) => n !== p.id)
                                  : [...favorites, p.id],
                              )
                            }
                          >
                            <Heart
                              size={18}
                              fill={
                                favorites.includes(p.id)
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>
                          <button
                            className="product-image"
                            onClick={() => setDetail(p)}
                            aria-label={`View ${p.name}`}
                          >
                            <Frame product={p} />
                          </button>
                          <button
                            className="quick-view"
                            onClick={() => setDetail(p)}
                          >
                            Discover frame <ArrowUpRight size={14} />
                          </button>
                        </div>
                        <div className="product-info">
                          <div className="row">
                            <h3>
                              <button onClick={() => setDetail(p)}>
                                {p.name}
                              </button>
                            </h3>
                            <b>{money(p.price)}</b>
                          </div>
                          <p>
                            {p.shape} <span>·</span> {p.material}
                          </p>
                          <div className="row product-bottom">
                            <span className="color-label">
                              <i style={{ background: p.hex }} />
                              {p.color}
                            </span>
                            <button
                              className={
                                "select-frame " +
                                (selected.includes(p.id) ? "selected" : "")
                              }
                              onClick={() => toggle(p.id)}
                              disabled={!stock(p)}
                            >
                              {selected.includes(p.id) ? (
                                <Check size={14} />
                              ) : (
                                <span>+</span>
                              )}{" "}
                              {selected.includes(p.id) ? "Selected" : "Compare"}
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                  {!filtered.length && (
                    <div className="panel empty">
                      <h3>No frames match yet.</h3>
                      <p>
                        Try another shape or budget, or add a favorite from the
                        collection.
                      </p>
                      <button
                        onClick={() => {
                          setShape("All frames");
                          setBudget(4000);
                          setQuery("");
                          setTab("collection");
                        }}
                      >
                        Show all frames
                      </button>
                    </div>
                  )}
                  <section className="preferences panel">
                    <div>
                      <Bookmark size={21} />
                      <h3>Make it a little more you.</h3>
                      <p>
                        Optional color preferences help shape your Style
                        Passport.
                      </p>
                    </div>
                    <label>
                      Color preference
                      <select
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                      >
                        {[
                          "No preference",
                          "Warm gold & champagne",
                          "Cool silver & midnight",
                          "Soft rose & neutrals",
                          "Earthy tortoiseshell & sage",
                        ].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      onClick={() => {
                        setColor("Warm gold & champagne");
                        setNotice(
                          "Demo suggestion: try champagne or warm tortoiseshell. This is an editable style suggestion, not a camera analysis.",
                        );
                      }}
                    >
                      Get demo suggestion
                    </button>
                  </section>
                </section>
              </>
            ) : (
              <section className="quotes-page">
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">Your next perspective</span>
                    <h1>
                      {phase === "success"
                        ? "Consider it reserved."
                        : phase === "pay"
                          ? "One step closer."
                          : "A little comparison. A clear choice."}
                    </h1>
                    <p>
                      {phase === "success"
                        ? "Your frame is waiting for you at G. Optical."
                        : "Compare your favorites and find the combination that suits you."}
                    </p>
                  </div>
                  <button onClick={() => setTab("collection")}>
                    Back to collection
                  </button>
                </div>
                {phase === "success" && created ? (
                  <div className="panel confirmation">
                    <span className="success-icon">
                      <Check size={30} />
                    </span>
                    <h2>Thank you, Alex.</h2>
                    <p>Preorder {created.id} · Stock reserved</p>
                    <dl>
                      <div>
                        <dt>Demo payment record</dt>
                        <dd>PAY-{created.id.slice(3)}</dd>
                      </div>
                      <div>
                        <dt>Paid today</dt>
                        <dd>{money(created.paid)}</dd>
                      </div>
                      <div>
                        <dt>Remaining balance</dt>
                        <dd>{money(created.total - created.paid)}</dd>
                      </div>
                      <div>
                        <dt>Demo collection code</dt>
                        <dd>{created.code}</dd>
                      </div>
                    </dl>
                    <p>
                      {created.rx
                        ? "Your prescription order is awaiting clinical review."
                        : "Frame-only purchase. Clinical lens review is not required."}
                    </p>
                    <button
                      className="primary"
                      onClick={() => switchView("staff")}
                    >
                      Open order in staff workspace
                    </button>
                    <p className="muted">
                      You can also visit G. Optical and purchase your chosen
                      frame in person.
                    </p>
                  </div>
                ) : phase === "pay" && quote ? (
                  <div className="checkout-layout">
                    <section className="panel checkout-product">
                      <Frame product={quote.product} />
                      <h2>{quote.product.name}</h2>
                      <p>
                        {quote.product.color} · {rx ? quote.lens : "Frame only"}
                      </p>
                      <button onClick={() => setPhase("compare")}>
                        Change quotation
                      </button>
                    </section>
                    <section className="panel">
                      <h2>Your preorder</h2>
                      <p>Alex Reyes · Fictional demo customer</p>
                      <dl>
                        <div>
                          <dt>Frame</dt>
                          <dd>{money(quote.product.price)}</dd>
                        </div>
                        {rx && (
                          <div>
                            <dt>{quote.lens} lenses</dt>
                            <dd>{money(quote.cost)}</dd>
                          </div>
                        )}
                        <div className="total">
                          <dt>Total</dt>
                          <dd>{money(quote.product.price + quote.cost)}</dd>
                        </div>
                        <div>
                          <dt>Pay today ({deposit}%)</dt>
                          <dd>
                            {money(
                              Math.round(
                                ((quote.product.price + quote.cost) * deposit) /
                                  100,
                              ),
                            )}
                          </dd>
                        </div>
                      </dl>
                      <p className="notice">
                        Demo payment only. No real charge. The {deposit}%
                        deposit is a configurable prototype assumption.
                      </p>
                      <button className="primary wide" onClick={pay}>
                        <ShoppingBag size={17} /> Simulate payment & reserve
                      </button>
                      <p className="muted">
                        You may also purchase this frame in person at G.
                        Optical.
                      </p>
                    </section>
                  </div>
                ) : (
                  <>
                    {selectedProducts.length ? (
                      <>
                        <div
                          className="compare-grid"
                          style={{
                            gridTemplateColumns: `repeat(${selectedProducts.length},1fr)`,
                          }}
                        >
                          {selectedProducts.map((p) => (
                            <div className="panel compare-item" key={p.id}>
                              <button
                                className="remove"
                                aria-label={`Remove ${p.name}`}
                                onClick={() => toggle(p.id)}
                              >
                                <X size={16} />
                              </button>
                              <Frame product={p} />
                              <h3>{p.name}</h3>
                              <b>{money(p.price)}</b>
                              <p>
                                {p.color} · {p.shape}
                                <br />
                                {p.material}
                              </p>
                              <small>{stock(p)} available</small>
                            </div>
                          ))}
                        </div>
                        <div className="quote-settings">
                          <div>
                            <h2>Choose how you wear them.</h2>
                            <p>
                              Three itemized options, made from your selection.
                            </p>
                          </div>
                          <div className="segmented">
                            <button
                              className={!rx ? "active" : ""}
                              onClick={() => setRx(false)}
                            >
                              Frame only
                            </button>
                            <button
                              className={rx ? "active" : ""}
                              onClick={() => setRx(true)}
                            >
                              Frame with prescription lenses
                            </button>
                          </div>
                        </div>
                        <div className="quote-grid">
                          {quoteProducts.map((p, i) => {
                            const cost = rx ? [1200, 2200, 3500][i] : 0,
                              lens = rx
                                ? [
                                    "Everyday clear",
                                    "Blue-light filter",
                                    "Photochromic",
                                  ][i]
                                : "Frame only";
                            return (
                              <section
                                className={
                                  "panel quote-card " +
                                  (i === 1 ? "recommended" : "")
                                }
                                key={i}
                              >
                                <span className="eyebrow">
                                  Option {i + 1} {i === 1 ? "· Our pick" : ""}
                                </span>
                                <h3>{rx ? lens : p.name}</h3>
                                <p>
                                  {p.name} · {p.color}
                                </p>
                                <dl>
                                  <div>
                                    <dt>Frame</dt>
                                    <dd>{money(p.price)}</dd>
                                  </div>
                                  {rx && (
                                    <div>
                                      <dt>Lenses</dt>
                                      <dd>{money(cost)}</dd>
                                    </div>
                                  )}
                                  <div className="total">
                                    <dt>Total</dt>
                                    <dd>{money(p.price + cost)}</dd>
                                  </div>
                                </dl>
                                <button
                                  className={i === 1 ? "primary" : ""}
                                  disabled={!stock(p)}
                                  onClick={() => {
                                    setQuote({ product: p, lens, cost });
                                    setPhase("pay");
                                    payLock.current = false;
                                  }}
                                >
                                  Choose quotation
                                </button>
                              </section>
                            );
                          })}
                        </div>
                        <p className="muted">
                          Prescription lens suitability will be confirmed by the
                          optometrist.
                        </p>
                        <button
                          onClick={() => {
                            try {
                              localStorage.setItem(
                                "specaura.v1.passport",
                                JSON.stringify({
                                  color,
                                  shape,
                                  budget,
                                  selected,
                                  rx,
                                  savedAt: new Date().toISOString(),
                                }),
                              );
                              setNotice(
                                "Style Passport saved on this device with preferences and selected frames. No facial imagery included.",
                              );
                            } catch {
                              setNotice(
                                "Unable to save. Browser storage is unavailable.",
                              );
                            }
                          }}
                        >
                          <Bookmark size={16} /> Save Style Passport
                        </button>
                      </>
                    ) : (
                      <div className="panel empty">
                        <Glasses size={42} />
                        <h2>Start with a few favorites.</h2>
                        <p>
                          Select up to four frames in the collection to compare
                          and get quotations.
                        </p>
                        <button
                          className="primary"
                          onClick={() => setTab("collection")}
                        >
                          Browse frames
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
          </main>
          {selected.length > 0 && tab !== "quotes" && (
            <div className="compare-dock">
              <div className="dock-frames">
                {selectedProducts.map((p) => (
                  <div key={p.id}>
                    <Frame product={p} flat />
                  </div>
                ))}
              </div>
              <div>
                <b>{selected.length} of 4 frames selected</b>
                <small>A side-by-side look makes all the difference.</small>
              </div>
              <button className="primary" onClick={startCompare}>
                Compare & get quotes <ArrowRight size={16} />
              </button>
              <button
                aria-label="Clear selection"
                onClick={() => setSelected([])}
              >
                <X size={17} />
              </button>
            </div>
          )}
        </>
      ) : (
        <main className="workspace">
          {view === "staff" ? (
            <Staff
              orders={orders}
              setOrders={setOrders}
              deposit={deposit}
              setDeposit={setDeposit}
            />
          ) : (
            <Security />
          )}
        </main>
      )}
      <footer>
        <span className="footer-brand">
          Specaura <small>for G. Optical</small>
        </span>
        <span>See well. Feel like yourself.</span>
        <span>Local prototype · No real payments</span>
      </footer>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {camera && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="panel">
                Loading fitting room…{" "}
                <button onClick={() => setCamera(false)}>Cancel</button>
              </div>
            </div>
          }
        >
          <Camera close={() => setCamera(false)} />
        </Suspense>
      )}
      {detail && (
        <div className="modal-backdrop">
          <section
            className="panel product-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={detail.name}
          >
            <button
              className="remove"
              aria-label="Close details"
              onClick={() => setDetail(null)}
            >
              <X />
            </button>
            <div className={"detail-art art-" + detail.id}>
              <Frame product={detail} />
            </div>
            <span className="eyebrow">Made for your everyday</span>
            <h2>{detail.name}</h2>
            <p>
              {detail.color} · {detail.shape}
            </p>
            <h3>{money(detail.price)}</h3>
            <p>
              {detail.material}. Comfortable adjustable fit, protective case,
              and complimentary fitting at G. Optical.
            </p>
            <p>
              {stock(detail)} available · Frame price excludes prescription
              lenses.
            </p>
            <button
              className="primary"
              disabled={!stock(detail)}
              onClick={() => {
                toggle(detail.id);
                setDetail(null);
              }}
            >
              {selected.includes(detail.id)
                ? "Remove from comparison"
                : "Select for comparison"}
            </button>
            <button
              onClick={() => {
                setDetail(null);
                setCamera(true);
              }}
            >
              Try this collection virtually
            </button>
          </section>
        </div>
      )}
      {reset && (
        <div className="modal-backdrop">
          <section
            className="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Reset demo"
          >
            <h2>Start fresh?</h2>
            <p>
              Clear saved orders, preferences, and favorites on this device.
              <br />
              The sample order will be restored.
            </p>
            <button onClick={() => setReset(false)}>Keep my records</button>
            <button
              className="primary"
              onClick={() => {
                for (const key of [
                  "orders",
                  "favorites",
                  "selection",
                  "deposit",
                  "color",
                  "passport",
                ])
                  localStorage.removeItem("specaura.v1." + key);
                window.location.reload();
              }}
            >
              Reset Demo
            </button>
          </section>
        </div>
      )}
    </>
  );
}

import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  SlidersHorizontal,
  Columns2,
  Ruler,
  Search,
  ChevronLeft,
  ChevronRight,
  Camera,
  Bookmark,
  Rotate3D,
  Plus,
  X,
} from "lucide-react";
import { Color, Drawer, Empty, Glyph, Total } from "./StudioUI";
import { money, products, type Product } from "./data";
import CatalogGrid from "./CatalogGrid";
import Comparison from "./Comparison";
import Frame from "./Frame";
import Bust from "./Bust";
import Capture from "./Capture";
import { command } from "./api";
import { type Account, refreshCatalog } from "./Clinic";
import { lensOptions } from "./showcaseState";
import { options } from "./quotes";
import { designName } from "./variants";
import { Finishes, groupDesigns } from "./Finishes";
const lensNames = [lensOptions[0].name, lensOptions[1].name, "Progressive"];
type Preferences = { tone?: string; shape?: string; contrast?: string };
type Props = {
  account: Account;
  page: string;
  go: (page: string) => void;
  notify: (message: string, undo?: () => void) => void;
};
export default function Store({ account, page, go, notify }: Props) {
  const [drawer, show] = useState<"quote" | "passport" | "filters">();
  const [updating, loading] = useState(true);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(false);
  const [focus, setFocus] = useState(
    products.find((p) => p.stock)?.id ?? products[0].id,
  );
  const [ids, setIds] = useState<number[]>([]);
  const [shape, setShape] = useState("All");
  const [budget, setBudget] = useState(4000);
  const [rx, setRx] = useState(true);
  const [lens, setLens] = useState(0);
  const [angle, setAngle] = useState(0);
  const [avatar, setAvatar] = useState<"Mia" | "Nico">("Mia");
  const [camera, openCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [prefs, setPrefs] = useState<Preferences>({});
  const [reason, setReason] = useState("");
  const [, refresh] = useState(0);
  const [colors, setColors] = useState<Record<string, number>>({});
  const groups = groupDesigns(products);
  const shapes = ["All", ...new Set(products.map((p) => p.shape))];
  const search = query
    .trim()
    .toLowerCase()
    .split(/[\s-]+/);
  const matchesQuery = (p: Product) => {
    const description = [designName(p), p.shape, p.material, p.color]
      .join(" ")
      .toLowerCase()
      .replaceAll("-", " ");
    return search.every((term) => description.includes(term));
  };
  const available: Product[] = [];
  for (const [name, items] of groups) {
    const eligible = items.filter(
      (p) =>
        p.stock > 0 &&
        p.price <= budget &&
        (shape === "All" || p.shape === shape) &&
        matchesQuery(p),
    );
    if (eligible.length)
      available.push(
        eligible.find((p) => p.id === colors[name]) ?? eligible[0],
      );
  }
  const selected = ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => !!p);
  const active = products.find((p) => p.id === focus) ?? products[0];
  const frame =
    page === "Compare"
      ? (selected.find((p) => p.id === focus) ?? selected[0] ?? active)
      : page === "Browse"
        ? (available.find((p) => p.id === focus) ?? available[0] ?? active)
        : active;
  const quotes = options(frame.price, rx, !!frame.progressive);
  const quote = quotes[lens] ?? quotes[0];
  const compare = selected.length ? selected : [frame];
  useEffect(() => {
    let current = true;
    command("passport")
      .then(({ saved }) => {
        if (!current || !saved) return;
        setIds(
          saved.ids.filter((id: number) => products.some((p) => p.id === id)),
        );
        setPrefs({
          tone: saved.tone,
          shape: saved.shape,
          contrast: saved.contrast,
        });
        setSaved(true);
      })
      .catch(() => notify("Could not load your Style Passport."));
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    show(undefined);
    openCamera(false);
    setDetail(false);
    if (page === "Browse" || page === "Compare")
      refreshCatalog()
        .then(() => refresh((v) => v + 1))
        .catch(() => notify("Unable to refresh stock."))
        .finally(() => loading(false));
  }, [page]);
  function remember(p: Product) {
    setColors((old) => ({ ...old, [designName(p)]: p.id }));
    setFocus(p.id);
  }
  useEffect(() => {
    if (lens === 2 && !frame.progressive) setLens(0);
    if (page === "Browse" && available.length && focus !== frame.id)
      setFocus(frame.id);
  }, [page, frame.id, frame.progressive, lens, focus, available.length]);
  function colorFor(p: Product) {
    if (!matchesQuery(p)) setQuery("");
    if (p.price > budget) setBudget(4000);
    remember(p);
    setReason("");
    if (lens === 2 && !p.progressive) {
      setLens(0);
      notify("This finish supports single vision. Switched to everyday clear.");
    }
  }
  function choose(id: number) {
    const product = products.find((p) => p.id === id);
    if (product) colorFor(product);
    setReason("");
  }
  function cycle(step: number) {
    const list =
      available.length > 1
        ? available
        : [...groups.values()]
            .map(
              (items) =>
                items.find(
                  (p) =>
                    p.stock &&
                    p.price <= budget &&
                    p.id === colors[designName(p)],
                ) ?? items.find((p) => p.stock && p.price <= budget),
            )
            .filter((p): p is Product => !!p);
    if (!list.length) return;
    const pos = list.findIndex((p) => designName(p) === designName(frame));
    choose(list[(pos + step + list.length) % list.length].id);
  }
  function toggle(id: number) {
    const item = products.find((p) => p.id === id)!;
    const remove = ids.includes(id);
    if (!remove && ids.length >= 4)
      return notify("Remove a frame before adding a fifth.");
    setIds(remove ? ids.filter((i) => i !== id) : [...ids, id]);
    notify(
      (remove ? "Removed " : "Added ") +
        designName(item) +
        (remove ? " from Compare" : " to Compare"),
      () => setIds(ids),
    );
  }
  function visit(page: string) {
    remember(frame);
    if (page === "Browse") {
      if (!matchesQuery(frame)) setQuery("");
      if (shape !== "All" && shape !== frame.shape) setShape("All");
      if (frame.price > budget) setBudget(4000);
    }
    go(page);
  }
  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch {
      notify("Could not complete this action. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function passport() {
    await command("save", { ids: compare.map((p) => p.id), ...prefs });
    if (!ids.length) setIds([frame.id]);
    show(undefined);
    setSaved(true);
    notify("Style Passport saved.");
  }
  async function suggest() {
    const { ranked } = await command("rank", {
      ...prefs,
      ids,
      budget,
      progressive: rx && lens === 2,
    });
    if (!ranked.length) {
      notify("No matches. Increase the frame budget in Browse.");
      close();
      return;
    }
    const progressive = rx && lens === 2;
    choose(ranked[0].id);
    if (progressive) setLens(2);
    setShape("All");
    setQuery("");
    setReason(ranked[0].reason);
    show(undefined);
    if (page === "Compare") go("Try-on");
  }
  async function submit() {
    const { sale } = await command("quote", {
      patient: account.patients[0].id,
      frame: frame.id,
      rx,
      lens: quote.index,
    });
    sessionStorage.setItem("order", sale.id);
    show(undefined);
    go("My orders");
  }
  const selectFor = (item: Product) => (
    <button
      className="quiet"
      aria-label={(ids.includes(item.id) ? "Remove " : "Compare ") + item.name}
      aria-pressed={ids.includes(item.id)}
      onClick={() => toggle(item.id)}
    >
      {ids.includes(item.id) ? (
        <Glyph name="check" size={16} />
      ) : (
        <Plus size={16} />
      )}
      {ids.includes(item.id) ? "Remove" : "Compare"}
    </button>
  );
  const select = selectFor(frame);
  const close = () => show(undefined);
  const lensChoices = (
    <div className="lens-options" role="group" aria-label="Lens selection">
      <button
        aria-pressed={!rx}
        onClick={() => {
          setRx(false);
          setLens(0);
        }}
      >
        <Glyph name="rimless" />
        Frame only
      </button>
      {options(frame.price, true, true).map((q) => {
        const blocked = q.index === 2 && !frame.progressive;
        return (
          <button
            key={q.index}
            disabled={blocked}
            title={
              blocked
                ? "This frame cannot accommodate progressive lenses."
                : undefined
            }
            aria-pressed={rx && q.index === quote.index}
            onClick={() => {
              setRx(true);
              setLens(q.index);
            }}
          >
            <Glyph name={["clear", "blue", "progressive"][q.index]} />
            {lensNames[q.index]}
            <small>{blocked ? "Unavailable" : "+" + money(q.lens)}</small>
          </button>
        );
      })}
    </div>
  );
  const quotationBody = (
    <>
      <div className="quote-art" data-blue={rx && quote.index === 1}>
        <Frame product={frame} blue={rx && quote.index === 1} flat />
      </div>
      <div className="pair">
        <h3>{designName(frame)}</h3>
        <b>{money(frame.price)}</b>
      </div>
      <Color item={frame} />
      <div className="pair quote-links">
        <button className="quiet" onClick={() => visit("Try-on")}>
          <Camera size={17} />
          Virtual try-on
        </button>
        <button
          className="quiet"
          onClick={() => {
            close();
            setDetail(true);
          }}
        >
          <Rotate3D size={17} />
          View in 3D
        </button>
      </div>
      {lensChoices}
      <details className="breakdown">
        <summary className="pair">
          {rx ? "Estimated total" : "Total"}
          <span>
            <span aria-live="polite">
              <Total value={quote.total} />
            </span>{" "}
            <ChevronDown size={16} />
          </span>
        </summary>
        <p className="pair">
          Frame <span>{money(quote.frame)}</span>
        </p>
        {rx && (
          <p className="pair">
            {lensNames[quote.index]} <span>{money(quote.lens)}</span>
          </p>
        )}
      </details>
      <small>
        {rx
          ? "Your prescription needs clinic review before the final quote."
          : "Review your quote before accepting. No payment today."}
      </small>
      <button
        className="opt-action wide"
        disabled={busy || !frame.stock}
        onClick={() => run(submit)}
      >
        {busy ? "Please wait…" : frame.stock ? "Continue" : "Out of stock"}
        <ArrowRight size={18} />
      </button>
    </>
  );
  const quotation = (
    <>
      <aside className="surface quote-panel" id="quotation" tabIndex={-1}>
        <h2>Your quotation</h2>
        {quotationBody}
      </aside>
      <button className="quote-dock" onClick={() => show("quote")}>
        <span>
          {designName(frame)}
          <small>
            <Total value={quote.total} />
          </small>
        </span>
        View quote <ArrowRight size={17} />
      </button>
      {drawer === "quote" && (
        <Drawer title="Your quotation" close={close}>
          {quotationBody}
        </Drawer>
      )}
      {detail && (
        <dialog
          className="inspection"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => setDetail(false)}
        >
          <button
            className="close"
            aria-label="Close preview"
            onClick={() => setDetail(false)}
          >
            <X />
          </button>
          <div className="opt-product">
            <div className="opt-studio">
              <Frame product={frame} blue={rx && lens === 1} interactive />
              <small>
                <Rotate3D size={17} /> Drag to rotate
              </small>
            </div>
            <div className="opt-detail">
              <p>
                {frame.shape} · {frame.color}
              </p>
              <h2>{designName(frame)}</h2>
              <strong>{money(frame.price)}</strong>
              <dl>
                {[
                  ["Material", frame.material],
                  [
                    "Size",
                    frame.lensWidthMm +
                      " – " +
                      frame.bridgeMm +
                      " – " +
                      frame.templeMm +
                      " mm",
                  ],
                  [
                    "Progressive lenses",
                    frame.progressive ? "Compatible" : "Unavailable",
                  ],
                ].map(([a, b]) => (
                  <div key={a}>
                    <dt>{a}</dt>
                    <dd>{b}</dd>
                  </div>
                ))}
              </dl>
              <div className="opt-row">
                <button className="opt-action" onClick={() => visit("Try-on")}>
                  <Camera size={18} />
                  Virtual try-on
                </button>
                {select}
              </div>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
  const compareLink = (
    <button className="compare-link" onClick={() => visit("Compare")}>
      <Columns2 size={17} />
      Compare{ids.length ? " (" + ids.length + ")" : " frames"}
    </button>
  );
  const reset = () => {
    setQuery("");
    setShape("All");
    setBudget(4000);
  };
  const stylePassport = drawer === "passport" && (
    <Drawer title="Style Passport" close={close}>
      {(
        [
          ["tone", "Tone", ["warm", "cool", "neutral"]],
          ["shape", "Face shape", ["round", "oval", "square", "heart"]],
          ["contrast", "Contrast", ["low", "high"]],
        ] as const
      ).map(([key, title, values]) => (
        <div key={key}>
          <h3>{title}</h3>
          <div className="chips" role="group" aria-label={title}>
            {values.map((v) => (
              <button
                key={v}
                aria-pressed={prefs[key] === v}
                onClick={() => {
                  setReason("");
                  setPrefs({
                    ...prefs,
                    [key]: prefs[key] === v ? undefined : v,
                  });
                }}
              >
                {key === "tone" ? (
                  <i className={"tone " + v} />
                ) : (
                  <Glyph name={v} />
                )}
                {v[0].toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        </div>
      ))}
      <small>Suggestions use your budget, selected frames and tone.</small>
      <button className="wide" disabled={busy} onClick={() => run(suggest)}>
        Suggest a frame
      </button>
      <h3 className="saved-label">Frames to save</h3>
      <div className="passport-frames">
        {compare.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              choose(p.id);
              close();
            }}
            aria-pressed={p.id === frame.id}
          >
            <Frame product={p} flat />
            {designName(p)} · {p.color}
          </button>
        ))}
      </div>
      <p>Camera images stay on this device.</p>
      <div className="opt-row">
        <button onClick={() => run(passport)} disabled={busy}>
          <Bookmark size={17} />
          Save passport
        </button>
        {saved && (
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await command("delete");
                setSaved(false);
                close();
                notify(
                  "Passport deleted. Your current selection is still available.",
                );
              })
            }
          >
            Delete passport
          </button>
        )}
      </div>
      <details className="rating">
        <summary>Optional research rating</summary>
        <form
          key={frame.id}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const rating = Number(new FormData(form).get("rating"));
            run(async () => {
              await command("rate", {
                frame: frame.id,
                rating,
                research: true,
              });
              form.reset();
              close();
              notify("Rating submitted.");
            });
          }}
        >
          <div>
            Rate {designName(frame)}
            <span className="opt-row">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n}>
                  <input type="radio" name="rating" value={n} required />
                  {n}
                </label>
              ))}
            </span>
          </div>
          <label>
            <input type="checkbox" required />I consent to sharing this product
            rating for research.
          </label>
          <button disabled={busy}>Submit rating</button>
        </form>
      </details>
    </Drawer>
  );
  if (page === "Browse")
    return (
      <>
        <header className="opt-heading">
          <h1>Explore frames</h1>
          {!!ids.length && compareLink}
        </header>
        <div className="collection">
          <section aria-label="Frame catalog">
            <div className="toolbar surface">
              <label>
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search frames"
                  placeholder="Search frames"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <button
                aria-label={
                  shape === "All" && budget === 4000 ? "Filters" : undefined
                }
                onClick={() => show("filters")}
              >
                <SlidersHorizontal size={17} />
                {shape === "All" ? "Filters" : shape}
                {budget < 4000 ? " · " + money(budget) : ""}
                <ChevronDown size={15} />
              </button>
              <small aria-live="polite">
                {available.length}{" "}
                {available.length === 1 ? "design" : "designs"}
              </small>
            </div>
            {drawer === "filters" && (
              <Drawer title="Filter frames" close={close}>
                <h3>Shape</h3>
                <div className="chips">
                  {shapes.map((s) => (
                    <button
                      key={s}
                      aria-pressed={shape === s}
                      onClick={() => setShape(s)}
                    >
                      {s !== "All" && <Glyph name={s} />}
                      {s}
                    </button>
                  ))}
                </div>
                <h3>Frame budget</h3>
                <div className="chips">
                  {[2500, 3000, 3500, 4000].map((n) => (
                    <button
                      key={n}
                      aria-pressed={budget === n}
                      onClick={() => setBudget(n)}
                    >
                      Up to {money(n)}
                    </button>
                  ))}
                </div>
                <div className="pair">
                  <button className="quiet" onClick={reset}>
                    Clear filters
                  </button>
                  <button className="opt-action" onClick={close}>
                    View results ({available.length})
                  </button>
                </div>
              </Drawer>
            )}
            {updating ? (
              <div
                className="designs"
                role="status"
                aria-label="Loading frames"
              >
                {[1, 2, 3, 4].map((n) => (
                  <div className="sheen-loading" key={n} />
                ))}
              </div>
            ) : available.length ? (
              <CatalogGrid
                available={available}
                frame={frame}
                groups={groups}
                blue={rx && quote.index === 1}
                choose={choose}
                colorFor={colorFor}
                selectFor={selectFor}
              />
            ) : (
              <Empty>
                <h2>No matching frames</h2>
                <button onClick={reset}>Clear filters</button>
              </Empty>
            )}
          </section>
          {!!available.length && quotation}
        </div>
      </>
    );
  const passportLink = (
    <button className="compare-link" onClick={() => show("passport")}>
      <Bookmark size={16} />
      Style Passport
    </button>
  );
  if (page === "Try-on")
    return (
      <>
        <header className="opt-heading">
          <h1>Virtual fitting room</h1>
          {passportLink}
        </header>
        <div className="fitting">
          <section className="surface stage" aria-label="Studio preview">
            {!camera && (
              <Bust
                model={avatar}
                angle={angle}
                product={frame}
                blue={rx && quote.index === 1}
              />
            )}
            <button aria-label="Previous frame" onClick={() => cycle(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label="Next frame" onClick={() => cycle(1)}>
              <ChevronRight />
            </button>
            <div
              className="stage-bar"
              role="group"
              aria-label="Studio controls"
            >
              {(["Mia", "Nico"] as const).map((m) => (
                <button
                  key={m}
                  aria-pressed={avatar === m}
                  onClick={() => setAvatar(m)}
                >
                  {m}
                </button>
              ))}
              <i />
              {["Front", "45°", "Profile"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={angle === (i * Math.PI) / 4}
                  onClick={() => setAngle((i * Math.PI) / 4)}
                >
                  {name}
                </button>
              ))}
            </div>
          </section>
          <section className="surface fit-controls">
            <div className="pair">
              <h2>{designName(frame)}</h2>
              <Total value={frame.price} />
            </div>
            <Color item={frame} />
            <Finishes
              item={frame}
              items={groups.get(designName(frame))!}
              onChoose={colorFor}
            />
            <details className="fit-data">
              <summary className="pair">
                <Ruler size={18} />
                {frame.lensWidthMm}□{frame.bridgeMm}–{frame.templeMm}{" "}
                <span>Fit guide</span>
                <ChevronDown size={16} />
              </summary>
              <p>
                <Glyph name="material" size={16} /> {frame.shape} ·{" "}
                {frame.material}
              </p>
              <p>
                Lens {frame.lensWidthMm} mm · Bridge {frame.bridgeMm} mm ·
                Temple {frame.templeMm} mm
              </p>
              {frame.lensWidthMm && frame.bridgeMm && (
                <p>
                  Frame PD {frame.lensWidthMm + frame.bridgeMm} mm ·{" "}
                  {2 * frame.lensWidthMm + frame.bridgeMm} mm across lenses and
                  bridge
                </p>
              )}
              <small>
                Ask the clinic to verify pupil alignment and bridge fit.
              </small>
            </details>
            {lensChoices}
            <button
              className="opt-action wide"
              onClick={() => openCamera(true)}
            >
              <Camera size={18} />
              Start live try-on
            </button>
            <div className="pair fit-actions">
              {select}
              {ids.length > 0 && (
                <button className="quiet" onClick={() => visit("Compare")}>
                  View {ids.length}
                </button>
              )}
              <button className="quiet" onClick={() => visit("Browse")}>
                View quote <ArrowRight size={15} />
              </button>
            </div>
            {reason && <p role="status">{reason}</p>}
          </section>
        </div>
        {stylePassport}
        {camera && (
          <Capture
            frame={frame.id}
            close={(label) => {
              openCamera(false);
              if (label) {
                setPrefs({ ...prefs, tone: label });
                setReason("");
                notify(
                  "Tone preference updated. Save your passport to keep it.",
                );
              }
            }}
          />
        )}
      </>
    );
  if (page !== "Compare") return null;
  return (
    <>
      <Comparison
        selected={selected}
        frame={frame}
        groups={groups}
        choose={choose}
        toggle={toggle}
        passportLink={passportLink}
        quotation={quotation}
      />
      {stylePassport}
    </>
  );
}

# Specaura — Elevated UI & 3D Eyewear Reference Spec (Codex Handoff)

> Companion visual board: [specaura-reference-board.html](file:///c:/Users/cedri/OneDrive/Desktop/Specaura/docs/design-references/specaura-reference-board.html)  
> Built on the existing light-glass Apple/macOS aesthetic in `src/showcase.css` + `src/study-accent.css` (do **not** abandon the brand palette or layout paradigm).

---

## 1. Visual Design Tokens (Upgrade System)

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--surface-canvas` | `#F4F6F6` | Subtle app canvas behind cards |
| `--surface-card` | `#FFFFFF` | Primary cards, drawers, window panels |
| `--surface-subtle` | `#F7F9F9` | Recessed panels, specs rows, thumbnails |
| `--border-hairline` | `#E1E6E6` | 1px card dividers & controls |
| `--ink-primary` | `#101718` | Headings, prices, active text |
| `--ink-secondary` | `#4E5D5F` | Metadata, labels, secondary copy |
| `--study-accent` | `#087B71` | Active nav, valid OPA state, selected quote, primary study CTAs |
| `--study-ink` | `#123539` | High-contrast teal headings & badge text |
| `--study-tint` | `#EDF6F4` | Selected/verified tinted surfaces |
| `--state-hold` | `#B4690E` | Amber text for `ON HOLD` / `RE-ACCEPT` / invalidated approvals |
| `--state-hold-bg` | `#FFF6E8` | Soft amber surface for hold banners/badges |
| `--state-block` | `#B42318` | Blocked release, revoked consent, denied access, `Stop Camera` |
| `--state-block-bg` | `#FEF3F2` | Soft red alert surface |

### Typography & Elevation
- **Font:** `Inter Variable`, `-apple-system`, `BlinkMacSystemFont`, sans-serif (`tabular-nums` for prices, balances, dimensions, timers, versions).
- **Scale:** Page title `26px/600` (`-0.025em`) · Card title `15px/600` · Body `13px/450` · Micro badges `11px/600`.
- **Radii:** Window `18px` · Cards `14px` · Inputs/Subcards `10px` · Pills/Buttons `9999px`.
- **Shadows:** Keep airy and restrained — `0 1px 2px rgba(16,23,24,.04), 0 8px 24px rgba(16,23,24,.05)` for floating drawers/bars only.

---

## 2. Elevated UI Screen Specifications

### A. Customer Catalog, Compare & 3-Option Quotation (`Showcase.tsx`)
- **Top chrome:** Keep macOS-style window header (`Specaura · G. Optical`) + clean step pills (`Catalog`, `Try-On`, `Compare`, `Quote`, `Pickup`). Active pill uses `#087B71`.
- **Catalog grid:** Spacious 2–3 column studio cards on `#F7F9F9` wells. Each card displays:
  - Crisp frame preview + top-left status pill (`GLB AR Ready` or `3D Preview`, `Progressive OK` / `Single Vision Only`).
  - Bottom row: Name, material, color swatch dot, dimensions (`51–19–142 mm`), stock count pill (`8 in stock`), price in `₱` (`tabular-nums`).
- **Right Quotation Drawer:**
  - Always show provenance pill at top: `Preliminary Estimate · Pending Rx Review` (amber) vs. `Rx-Reviewed Final Quote · v1` (teal).
  - Stack up to **3 itemized selectable option cards** (frame + lens breakdown, `tabular-nums` totals). Active card gets `1.5px solid #087B71` ring + `#FCFefd` fill.
  - Primary pill CTA: `Request Rx Review` (pre-Rx) or `Accept Final Quote` (post-Rx).
- **Bottom floating Compare Tray:** Shows up to **4 product thumbnails only** (zero customer photos), counter (`3/4`), and `Compare Side-by-Side` pill.

### B. Isolated AR Try-On, Multi-Angle Guide & Style Passport (`Capture.tsx` / `Camera.tsx`)
- **Top trust bar:**
  - Left: teal-outlined pill — `Isolated Capture Origin · Local Only · Zero Frames Saved`.
  - Right: live inactivity countdown pill (`01:58`, `tabular-nums`) + visible `Stop Camera` button (`#B42318` outline/hover).
- **Left/Center viewport (65%):** Rounded live canvas with subtle thin teal alignment arc, centered pose guide, and bottom pill strip showing XState progress (`Front ✓` → `Left Turn ●` → `Right Turn`) + `Retry`, `Skip`, `Manual Mode`.
- **Right sidebar (35%):** 3 clean stacked cards:
  1. **Lighting & Color Check (M2):** Quality bar (`Good Lighting` / `Too Dark` / `Overexposed` — unacceptable blocks auto-suggestion) + coarse CIELAB undertone pills (`Warm`, `Neutral`, `Cool`) with `User Override`.
  2. **Optional Preferences (M3):** Self-selected `Face Shape` & `Contrast` pills labeled `Optional · Manual`.
  3. **Style Passport (M6/M7):** Approved coarse labels + frame mini-thumbnails + teal primary CTA `Transfer Labels to Storefront` (`Single-use challenge · Optional to save`).

### C. Staff Portal & Dependency-Aware Verification (`ClinicStaff.tsx` / `Staff.tsx` / `ShowSecurity.tsx`)
- **Header bar:** `G. Optical Staff Workspace`, role/MFA badge (`Optometrist · MFA Verified`), live policy pill (`OPA Policy v1.4 · Fail-Closed Active`), tabs (`Patients & Rx`, `Orders & POS`, `Inventory`, `After-Sales`, `Audit`).
- **Left queue (24%):** Order cards with ID, privacy-minimal patient initials, status pill (`On Hold`, `Ready`, `Released`), balance summary.
- **Center hero card — Version Dependency Chain (M9/M10):** Horizontal connected node cards so staff immediately see *why* an action is held:
  - `Rx v2` (`UPDATED`, teal border) → `Quote v2` (`RE-ACCEPT`, amber) → `Payment Ledger` (`RECORDED · INTACT`, teal) → `Work Order v1` (`ON HOLD`, amber) → `Quality Check` (`INVALIDATED`, amber) → `Release` (`BLOCKED`, muted red/gray).
  - Unrelated edits **must not** flip unaffected nodes amber.
- **Bottom split:**
  - Left: **Single-Use Collection Credential** card (`Not Issued` / `Active · Hash Verified` / `Consumed`, expiry timestamp, never shows raw secret after issue).
  - Right: **Tamper-Evident Provenance Audit** mini-timeline (actor, timestamp, action, record & policy versions, `OPA ALLOW` / `OPA HOLD`).

---

## 3. 3D Eyewear Model Reference Spec (Blender → `.glb` / Three.js Fallback)

Target **≥12 representative GLB models** (keeping the 4 flagship IDs 1–4 intact). Model at real-world millimeter scale (`1 unit = 1 m`, centered at bridge origin, `+Z` facing forward, lenses along `XY` plane) with ≤15k tris per frame.

### Flagship 4 Models (Existing IDs — Upgrade Geometry & PBR Materials)

| ID | Name | Shape | Color / Hex | Dimensions (L-B-T mm) | Progressive | PBR Material Recipe |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1` | **The Everyday** | Round | Champagne `#A78959` | `49–20–145` | Yes | Brushed titanium: `metallic: 0.92`, `roughness: 0.24`, subtle anisotropic streaks; translucent silicone nose pads |
| `2` | **The Muse** | Cat-eye | Tortoiseshell `#74472F` | `52–18–140` | Yes | Polished acetate: amber-brown procedural/albedo mottle, `metallic: 0.0`, `roughness: 0.14`, `clearcoat: 0.85`, gold hinge pins |
| `3` | **The Architect** | Square | Midnight `#30343C` | `53–19–145` | Yes | Italian acetate: deep charcoal-slate beveled browline, keyhole bridge, `roughness: 0.18`, `clearcoat: 0.75`, 5-barrel steel hinge |
| `4` | **The Weekender** | Aviator | Silver `#8B969E` | `55–16–142` | Yes | Brushed stainless steel: double bridge, `metallic: 0.95`, `roughness: 0.28`, matte dark-slate temple tips |

### Extended 8 GLB Silhouette Slots (5–12 to Reach ≥12 AR Models)

| ID | Working Name | Silhouette | Color / Hex | Dimensions (L-B-T mm) | Progressive | Material Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `5` | **The Regent** | Browline | Matte Black & Gold `#1F2124` / `#C4A46A` | `51–20–145` | Yes | Acetate upper brow (`roughness: 0.35`) + gold lower rim wire |
| `6` | **The Prism** | Geometric Hex | Rose-Gold `#C89B8B` | `50–19–142` | Yes | Slim metallic hex front (`metallic: 0.94`, `roughness: 0.22`) |
| `7` | **The Fern** | Soft Oval | Crystal Olive `#6F7A61` | `49–20–140` | No | Translucent tinted acetate (`transmission: 0.45`, `ior: 1.49`) |
| `8` | **The Harbor** | Wayfarer | Warm Havana `#5B3824` | `52–20–145` | Yes | Thick sculpted acetate, slight bevel chamfer, visible wire core in temples |
| `9` | **The Air** | Rimless Minimal | Gunmetal `#5A626A` | `52–18–142` | No | Thin titanium bridge + temple arms + drill-mount pins (clear bevel lens edge) |
| `10` | **The Folio** | Narrow Rectangle | Slate `#454D57` | `51–17–140` | **No** (short B-height) | Clean crisp rectangular acetate, good test case for lens-compatibility filtering |
| `11` | **The Drift** | Soft Cushion | Smoke Gray `#8C939A` | `50–21–145` | Yes | Semi-translucent smoke acetate (`transmission: 0.4`, `roughness: 0.16`) |
| `12` | **The Meridian** | Clubmaster | Espresso & Brass `#3B2820` / `#B5945B` | `52–19–145` | Yes | Dark espresso brow cap, brushed brass nose bridge and rivets |

### Clear Lens Material Spec (All 12 Models)
- `transmission: 0.94`, `opacity: 1.0`, `ior: 1.52`, `roughness: 0.03`, `metalness: 0.0`, subtle cool anti-reflective Fresnel tint (`#E8F7F5` at low intensity).
- Keep frames + lenses as **named child meshes** (`frame_front`, `temple_left`, `temple_right`, `nose_pads`, `lens_left`, `lens_right`, `hinges`) so Three.js can swap materials/colors dynamically for catalog variants (30+ SKUs from 12 geometries).

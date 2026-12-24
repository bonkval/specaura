# Specaura studio update

[Desktop catalog](studio-preview/catalog.png) · [Mobile catalog](studio-preview/mobile.png) · [Fitting room](studio-preview/studio.png) · [Comparison](studio-preview/comparison.png)

These screenshots use the local catalog and a sample customer. The glasses and models are rendered by the app.

## 1. Entry point and routing

The project previously served the clinic SPA through Vite. The clinic runner now builds its manifest, starts Nest and mounts the same React entry through Laravel 12. The independent showcase still uses Vite and the root `index.html`. PHP serves only the public directory. The app keeps its existing hash routes.

| Files | Changes |
| --- | --- |
| `laravel/bootstrap/`, `laravel/routes/web.php`, `laravel/router.php` | Added the studio entry and explicit forwarding for the existing catalog, command and webhook routes. Nest validates sessions, commands and signed webhook bodies. |
| `laravel/resources/views/app.blade.php`, `vite.config.ts` | Added the React mount and manifest-backed CSS and module loading. |
| `package.json`, `server/start.mjs`, `server/README.md` | Added the clinic build, lint and typecheck commands. Documented PHP and Composer requirements. |

## 2. Layout and interactions

`Workspace.tsx`, `StudioUI.tsx` and `studio.css` share the surface colors, optical background, navigation indicator, motion preferences, undo notifications, line icons, dialogs and price transitions. Navigation disables the outgoing controls while the new page opens. This matters when staff switch between Security and Pickup, which can display the same release action.

## 3. Browse and estimates

`Store.tsx`, `CatalogGrid.tsx`, `Frame.tsx`, `framePreview.ts` and `frameDesign.ts` group the 64 stock items into 12 designs. Search includes finish, material and shape. Each swatch retains its own inventory identity. On phones the designs scroll horizontally and a fixed total opens the quotation drawer.

`FrameDrawing.tsx` uses the same rim contours to draw a front view if the browser cannot initialize WebGL. The mobile track supports swipes and previous or next buttons.

The quote uses the existing price calculation, including the frame-only option. Blue-light previews use a tinted lens material. The tint illustrates the selected option. Actual transmission depends on the product. The current price list has no photochromic option.

## 4. Virtual fitting

`Bust.tsx` generates two original matte models from cross-sections and surface contours. Both wear the existing frame geometry. Front, 45° and profile views share one camera. The fit guide derives lens span and frame PD from catalog dimensions. A patient's PD and full outside frame width cannot be determined from those numbers alone.

`Camera.tsx`, `Capture.tsx`, `TryOn3D.tsx` and the fitting styles retain the isolated MediaPipe session, camera consent and withdrawal. The live model adds soft contact shading at the nose pads. Style Passport separates preferences, saved selections and optional research consent from the main stage.

## 5. Comparison and orders

`Comparison.tsx` uses a finish-aware picker and aligned comparison rows. The differences toggle hides rows common to all selections. `ClinicStaff.tsx`, `OrderJourney.tsx` and `journey.css` move customer actions into the progress banner. The order reference sits below the design and finish. The financial summary shows subtotal, paid amount and balance due.

Customers bring prescriptions and pay at the clinic. The existing service supports clinician review, cashier actions and signed sandbox events. It has no customer file upload or hosted checkout flow. The interface shows the relevant in-clinic instructions and keeps the existing quote acceptance and collection-code actions.

## 6. Verification

The [clinic guide](../server/README.md) lists the build and test commands. `server/clinic.spec.ts` covers Blade and asset delivery, camera consent, account isolation, registration, checkout, clinical corrections, payments, quality, pickup, after-care, filters, finish persistence, mobile quotes, receiving and reports. The separate `tests/` suite covers the showcase and shared geometry.

Run `npm run test:access` with the normal clinic running. It uses a local browser fixture for account responses and loads the real catalog. The scan covers seven states, reduced motion, WebGL fallback, mobile controls and horizontal overflow at 320 pixels. Automated checks cover only a subset of accessibility requirements.

### Local verification results

| Check | Result |
| --- | --- |
| Laravel routes and manifest | Four routes, 20 JavaScript and stylesheet assets served |
| Laravel and standalone Vite builds | Passed with a large Three.js bundle warning |
| TypeScript and lint | Passed |
| Clinic browser workflows | 8 passed |
| Showcase and geometry regressions | 14 passed |
| API and policy tests | 7 API and 5 policy checks passed |
| Accessibility and narrow layouts | 7 states, no automated violations or horizontal page overflow |

The camera regressions use a synthetic stream and software WebGL. Camera permissions and sustained performance still need a physical-device check.

### Physical-device checks

- Try camera allow, deny, withdrawal and return on a phone and tablet.
- Check the bridge position while turning in even light. Test narrow and wide frames.
- Check WebGL performance and temperature during a long session.
- Test the narrow quote drawer and landscape rotation with the on-screen keyboard open.

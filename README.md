# Specaura for G. Optical

An interactive **module showcase** for reviewing the workflow and recording a future product video. The current interface presents one phase at a time, rather than a retail landing page or a full staff dashboard. No advertisement, narration, or captions have been created.

## Run

```sh
npm install
npm run dev
```

Open **http://127.0.0.1:5173/**. Build with `npm run build`. Run browser checks with `npm test` (first install Chromium using `npx playwright install chromium`).

### iPad on the same network

`npm run dev` listens on all network interfaces at port 5173. The current home-network address is **http://192.168.1.7:5173/**. The computer may use Ethernet while the iPad uses the same router's Wi-Fi. Keep the computer running; guest networks or client isolation may prevent access. Browser records are local to each device and do not sync.

For camera testing, run `npm run setup:ipad` (or pass the LAN IP explicitly), then `npm run dev:https` in a second terminal. Open **http://192.168.1.7:5173/ipad-setup.html** on the iPad and follow the one-time certificate download, installation, and trust steps. Then use **https://192.168.1.7:5174/**. The certificate instructions follow [Apple's certificate trust guide](https://support.apple.com/en-us/102390); camera access requires a [secure context](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

Certificate keys stay in ignored `.certs/`; only the public root certificate is downloadable. No certificate is installed on either device automatically. If the computer's IP changes, rerun setup and restart the HTTPS server. The same root is reused, so an existing trusted profile can stay installed. Remove the local-testing profile from the iPad after testing if desired. Git for Windows OpenSSL is used when available, otherwise the script uses `openssl` on PATH (or `OPENSSL_PATH`).

If the iPad cannot reach either URL, allow Node.js through Windows Firewall for your home network. This session has no administrator privileges and does not change firewall rules or network classification. The servers expose the local development preview on your LAN; no public tunnel or router port forwarding is configured.

## Navigate and record

Use the phase navigation, Previous / Next controls, or left / right arrow keys. Every phase has a direct URL:

1. `/#browse` — frame browsing, shape and budget preferences, and up to four selections.
2. `/#try-on` — optional camera consent and local face-following frame preview.
3. `/#compare` — comparison, frame-only or prescription quotes, and a saved Style Passport.
4. `/#preorder` — simulated 50% deposit and a reserved order.
5. `/#clinical` — fictional prescription review or frame-only bypass.
6. `/#preparation` — preparation and a working quality checklist.
7. `/#pickup` — settlement, collection-code verification, and release.
8. `/#after-care` — linked adjustments, repairs, and approved-return records.
9. `/#security` — scripted prescription correction and dependency-aware release checks.

The main phase screens fit a 1440 × 810 (16:9) viewport without scrolling. Expanded history and the camera are optional secondary views. Smaller screens use a horizontally scrollable phase navigation and stacked module layouts.

Before entry, a single Terms & Conditions agreement covers camera processing, sample records, simulated actions, and prototype limits. Acceptance is remembered in this browser (`specaura.v1.termsAccepted`). The module screens omit repeated disclaimer text. Camera access still starts only when Start Camera is clicked and browser permission is granted. The agreement is implemented in `src/Terms.tsx`.

For the future video script, retain the current short action labels (Start Camera, Pay deposit, Approve, Verify, Release) and the clean module screens. Keep the terms agreement before the recorded workflow. Do not restore repeated consent wording or technical disclaimers to the walkthrough. No video skill has been invoked and no script or video has been created yet.

Three frames are preselected to make comparison immediately demonstrable. Staff phases load a contextual fictional sample if no preorder exists, so they can be opened directly. A preorder created in phase 4 carries its actual demo state through subsequent phases. Use Reset to start again. Ordinary showcase records persist in this browser under `specaura.v1.showcase`; the Style Passport uses `specaura.v1.passport`. Older storefront demo data is separate and does not drive the new interface.

## Editing

Current typography and palette: black text, white surfaces, black primary controls, and stronger heading weights. Apple platforms use their system font; other platforms use the locally bundled Inter Variable font. Preserve this high-contrast direction for future video work. The supplied logo and the four frame materials retain their original colors.

The interface now uses a macOS-style window shell (`src/macos.css`) with a compact silver title bar, working close/minimize/zoom controls (`src/WindowControls.tsx`), inset phase selection, and native-style buttons. Close and minimize preserve the current demo state and offer a reopen/restore control. The fitting room uses Photo Booth-style chrome, a dark viewfinder and filmstrip, and a single red start/stop camera control. Minimizing or closing the fitting room stops its stream; restoring it leaves the camera off until Start Camera is clicked again. No photos are captured by the shutter control.

The latest presentation overrides are in `src/fullscreen.css`: the main showcase fills the browser edge to edge, with no simulated desktop margin, outer window border, or window shadow. Buttons are flat rounded pills rather than beveled desktop controls. Try-on presents an enlarged rotatable product render instead of the head-outline placeholder. The green showcase control requests actual browser fullscreen when supported; the normal page already fills the available viewport. The Photo Booth fitting-room window keeps its separate chrome. Preserve this latest layout for the video.

The latest try-on introduction uses a fixed transparent cartoon character with cursor-following eyes and the actual selectable 3D frame models (`src/ARFittingScene.tsx`). The prior realistic portrait is archived and no longer displayed. Slide-inspired teal #087b71 accents selected controls; the main interface remains black and white. Product views use `src/frameFraming.ts` to keep the complete frame and temples visible. Frame geometry now lives in `src/frameDesign.ts` with rim-attached connectors and closed tube tips. Live fitting uses pupil spacing (`src/faceFit.ts`) instead of the oversized outer-eye multiplier; camera size can be adjusted from 85% to 110%. Geometry and synthetic landmark tests pass; real webcam alignment remains unverified. Asset provenance and prompt: `docs/ar-fitting-illustration.md`.

| File                   | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `src/Showcase.tsx`     | Phase navigation, module screens, and retail interactions |
| `src/showcaseState.ts` | Phase titles, lens options, and contextual sample order   |
| `src/showcase.css`     | Current visual design and responsive composition          |
| `src/ShowSecurity.tsx` | Security sequence, evidence states, and release checks    |
| `src/Camera.tsx`       | Camera lifecycle, frame selection, and 3D head pose       |
| `src/data.ts`          | Sample frames, prices, and record types                   |
| `src/Frame.tsx`        | Interactive WebGL frame viewer                            |
| `src/main.tsx`         | Application entry point                                   |

The supplied G Optical image is used unchanged in `.show-brand` in `Showcase.tsx` and in the terms dialog. Its source is `public/brand/g-optical-original.png`. A built-in ImageGen restoration was attempted and rejected because it altered the lettering/finish; the original has ample pixels for its small high-density header display. No generated reinterpretation is used. `LegacyStorefront.tsx`, `Staff.tsx`, and `Security.tsx` retain the prior interface as source reference; they are not mounted or included in the current application bundle. `styles.css` supplies shared base and camera styles.

## Prototype limits

All records, payments, approvals, and collection credentials are fictional demonstrations. There is no real authentication, charge, production inventory service, refund integration, or clinical system. The new showcase uses a fixed 50% demo deposit and one active order. After-care can be demonstrated directly with a sample order. It records a service without automatically refunding payment or restocking a frame.

Camera consent, denial, local model loading, and stream cleanup are browser-tested with synthetic video. **Real webcam tracking alignment remains unverified.** Camera images and landmarks are processed locally, never saved or uploaded. Model and WASM assets are served from `public/models` and `public/wasm`. The preview is for style, not clinical measurement. Tracking runs at a capped rate on the main thread. Implementation follows the [MediaPipe web guide](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js).

The security module preserves prescription v1, demonstrates correction to v2, renews affected reviews, and keeps settled payment current. It demonstrates dependency checking; it does not implement production enforcement, OPA, or tamper-proof logging. Its Play sequence stops for the final release action. Reset or leaving the security module resets its script.

## Four 3D frames

`src/frames3d.ts` defines the four models: round champagne metal, tortoiseshell cat-eye acetate, midnight square acetate, and silver aviator. Each has modeled rim thickness, temples, hinges, lenses, and (for metal frames) nose pads. Three.js physical materials and a local studio environment provide the highlights. Browse supports pointer dragging or focused left/right arrow keys to turn the selected frame. Thumbnails and comparison images are cached renders of those same models, not vector substitutes. `src/framePreview.ts` shares one offscreen renderer for these images.

`src/TryOn3D.tsx` renders the same geometry over live video. `Camera.tsx` derives position, size, yaw, pitch, and roll from face landmarks, smooths the pose, and mirrors video and model together. A depth-only head proxy hides rear temple sections. This is a visual approximation rather than a calibrated face scan. Real-camera fit still needs a hardware test; synthetic video tests establish startup and cleanup only. WebGL2 support is required; a clear unavailable state appears if initialization fails. No SVG frame drawings remain in the current viewer.

The show-only interface omits the prototype footer, technical reminders, and module-showcase label. No advertisement has been created. The restoration attempt and exact preservation decision are recorded in `docs/logo-restoration.md`.

The agreed presentation constraints and latest interaction decisions are retained in `docs/prototype-direction.md`.

# Specaura for G. Optical

Specaura is a browser-based optical retail and clinic system for choosing eyewear, reviewing prescriptions, recording payments and managing pickup. The capstone explores how a change to one record affects the approvals required to release an order.

## Customer experience

Create an account, browse 12 frame designs, and rotate 3D previews. Pick a color under each design to see compatible lenses and low-stock alerts. The 64 catalog combinations include browline, hexagonal, oval, wayfarer, rimless, rectangular, cushion, butterfly, round, cat-eye, square and aviator frames. Search by name, color or material, filter by shape and budget, or use the optional virtual fitting room. Preview the frames on Mia or Nico from three angles, or start a live try-on. Camera processing runs on the device. You decide whether to share a coarse color suggestion or save a Style Passport.

Compare up to four frames, choose compatible lenses and review an itemized estimate. Prescription orders need a clinical review before you accept the quote. **My orders** tracks payments, preparation, pickup credentials and after-care records.

## Clinic workflow

Each staff member signs in with a password and an authenticator code. Staff work with assigned patients and have separate permissions for clinical review, cash entries, inventory, quality checks, release and after-care. Administrators manage assignments and review rules. The reporting role can export aggregate totals.

A verified half payment reserves stock. Pickup requires full settlement, current approvals and a single-use customer code. When a prescription changes, the order keeps its earlier versions and payment history. Changing the lens material requires renewed acceptance. The cashier checks any existing payments before work continues. The Security view shows which steps need repeating.

## Project status

The local clinic uses synthetic accounts and data. Cash entries simulate staff transactions. The PayMongo integration is for signed sandbox events. The catalog uses procedural 3D models and the recommender can use deterministic ranking while an approved LightGBM model is unavailable. A separate showcase remains available for demonstrations.

Laravel routes requests and loads the Vite-built app through Blade. React, Three.js and MediaPipe power the storefront and isolated fitting room. NestJS, Prisma and PostgreSQL manage transactions. Open Policy Agent evaluates release decisions, and FastAPI serves the optional ranking model.

See the [account guide](ACCOUNTS.md) for staff roles, authenticator enrollment and a walkthrough. The [clinic guide](server/README.md) covers startup, tests, configuration and recovery.

The [studio update](docs/studio-update.md) covers the Laravel entry, fitting models, mobile interactions and verification.

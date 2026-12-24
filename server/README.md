# Specaura clinic workspace

Use Node 24, Docker Compose, PHP 8.4.1 or later and Composer 2. Run these commands from the project root.

```sh
npm ci
composer install --working-dir=laravel
node server/setup.mjs
docker compose up -d --wait
npx prisma generate --schema server/schema.prisma
npm run db
npm run start:clinic
```

The clinic runner builds the Vite manifest in `public/build` and starts the local Laravel entry point, Nest API and isolated camera service. Laravel serves `/` and forwards the catalog, command and webhook routes to Nest. Nest owns the session, origin checks, clinical state and payment rules. Camera consent stays in the existing isolated flow. The PHP development server is for local use.

Open http://127.0.0.1:5183. The generated local .env holds the synthetic credentials. Use customer or guest2 with the corresponding PASS_ value. Staff use their individual PASS_ value and an authenticator enrolled with the matching MFA_ Base32 secret. Keep this file private. The seed is for local evaluation.

Create a quote as customer. Review prescriptions as clinical, accept as customer, and record cash as cashier. Half payment allocates stock. Prepare as inventory and review as quality. After settlement the customer can request a short-lived code for release staff. An updated lens material requires a new customer acceptance. If the order has payments, the cashier checks the entries against the new quotation using **Review payment**. Confirmation carries the existing amount forward without creating another payment. If an adjustment or refund is needed, leave the hold in place for separate clinic handling.

Use the patient selector and order ID to follow the same transaction. A correction in Security invalidates the affected reviews. Use service for repairs and clinical for certificates.

The default release mode queries OPA. Set CONTROL_MODE to "standard-control baseline" for matched comparison runs. Keep Docker running. The existing npm run dev opens the independent showcase.

Set PAYMONGO_WEBHOOK_SECRET for signed test events at /api/webhook. A cashier links an existing sandbox payment intent to the order and expected amount in whole pesos. The webhook expects centavos. External sandbox delivery requires a registered endpoint. Browser redirects have no payment authority.

For optional ranking create a Python virtual environment at recommender/.venv and install recommender/requirements.txt. The service reads recommender/approved.txt, a reviewed LightGBM model with tone match, selected flag and remaining budget fraction features. Missing models select deterministic ranking.

Check the entry point with `php laravel/artisan route:list`. Run `npm run typecheck`, `npm run lint`, `npm run build` and `npm run build:laravel` for both asset targets. Run npm run test:api, docker compose exec -T opa /opa test /policy, npm run test:clinic and npm test. Stop the clinic runner before the clinic browser test. The API and clinic browser suites generate temporary databases and credentials, then remove their test databases. The admin reset command archives test orders and revokes test customer sessions while preserving history.

Run npm run recovery -- backup with writes paused. Use npm run recovery -- restore TIMESTAMP to verify an isolated restore against the current source. Schema, policy, asset or transaction differences stop verification. Keep the current database available as the reconciliation reference. The script never switches the active database. Protect the ignored server/backups folder as sensitive data.
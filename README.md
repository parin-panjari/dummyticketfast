# Dummy Flight local development

This is the sanitized local working copy of the developer-provided source. No supplied `.env` credentials or database dump are included. The local setup uses INR and seeds ₹25 per passenger for one-way, round-trip, and hotel products. Razorpay is selected in the React `.env`; add test credentials to the backend `.env` before checkout can start.

## Start the project

Open two terminals in this folder.

Terminal 1 — API:

```bash
cd dummy-flight-node
cp .env.example .env
npm ci
npm run dev
```

Terminal 2 — web app:

```bash
cd dummy-flight-react
cp .env.example .env
npm ci
npm run dev
```

Open <http://localhost:3100>. The API runs at <http://localhost:5000>; the frontend proxies `/api` to it. The local sample `.env` files are ignored by git and must not be committed.

The local backend `.env.example` defaults to no MongoDB connection. Set a local-only `MONGODB_URL` and `MONGODB_ENABLED=true` to use a local MongoDB instance. Booking, pricing, admin, and checkout features need the database and their corresponding records. The exported database is separate and contains personal booking data; it is not bundled here. To import it, set the backend `.env` to the local `dummy_flight_imported` database and run `node scripts/importLocalDatabase.js /path/to/extracted/database-folder` from `dummy-flight-node`. The script imports all eight collections, refuses to overwrite an existing database, sets INR as the local base currency, and applies ₹25 per passenger to the three products. Reset or replace imported admin credentials before using admin functions.

For Razorpay test mode, configure these values only in the backend `.env`:

```env
RAZORPAY_KEY_ID=your_test_key_id
RAZORPAY_KEY_SECRET=your_test_key_secret
RAZORPAY_WEBHOOK_SECRET=your_test_webhook_secret
RAZORPAY_SUPPORTED_CURRENCIES=INR
FX_CONVERSION_MARGIN_PERCENT=0
FX_QUOTE_TTL_MINUTES=15
```

Set `PAYMENT_PROVIDER=razorpay` in the React `.env`. Airport autocomplete uses the imported airport collection. Live flight search still requires your own flight-provider API key(s); add them to the backend `.env` names `GOOGLE_FLIGHT_API_KEY` and `BOOKING_FLIGHT_API_KEY`, with the matching URL/host values. The clean copy contains no developer API keys.

The existing admin **Currency & Pricing** page manages each currency's one-way, round-trip, and hotel fees and now controls the default for unsupported regions. Startup seeds missing regional currencies and prices only; it does not overwrite existing admin prices. Review existing price rows there and update them to the requested regional values if they still contain the old USD defaults. The initial regional values are INR 25 and USD/GBP/EUR/AED/AUD/CAD 1 per person.

The storefront uses Cloudflare `CF-IPCountry` or Vercel `x-vercel-ip-country` edge headers for automatic IP-country selection; it does not send visitor IP addresses to a separate geolocation vendor. If the hosting provider uses a different trusted geo header, map it in `src/helper/pricing.js`. A saved currency preference is kept in a first-party cookie; the header selector changes it, and its reset control re-detects the region.

`RAZORPAY_SUPPORTED_CURRENCIES` must contain only currencies that Razorpay has enabled for this merchant account. It defaults to INR. When an international currency is not enabled, checkout fetches a dated Frankfurter reference rate and requires the customer to confirm a short-lived INR conversion quote before creating an INR order. Configure a non-zero `FX_CONVERSION_MARGIN_PERCENT` only if the business intentionally wants a conversion margin. Razorpay international payments are account-specific; code configuration does not activate the feature. A currency failing Razorpay's enabled-currency check falls back to the same confirmation step.

Standard Checkout confirmation relies on the backend signature verification and webhook; configure an HTTPS staging webhook at `/api/webhooks/razorpay` before testing webhook delivery. Do not use live keys during local development, and do not enable foreign Razorpay currencies until the merchant account has enabled them. No live payment or production data migration was run as part of this code change.

See [the full local setup and database guide](../dummy-flight-local-setup.md) and [the Razorpay integration review](../razorpay-integration-review.md).

For production hosting, follow [HOSTINGER_DEPLOYMENT.md](./HOSTINGER_DEPLOYMENT.md). The project is a monorepo with separate React and Express apps; deploy both from the private GitHub repository and keep production credentials in Hostinger environment variables.

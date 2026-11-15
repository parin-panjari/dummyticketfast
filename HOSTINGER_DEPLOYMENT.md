# DummyTicketFast: Hostinger + GitHub deployment

This repository is a monorepo with two deployable apps. Hostinger Business supports Node.js web apps and can deploy each app from its own folder in the same private GitHub repository. Connect the React website to `dummyticketfast.com` and the Express API to `api.dummyticketfast.com`.

## 1. Keep credentials out of Git

The root `.gitignore` excludes local `.env` files, dependencies, and database backups. Do not upload `.env` files or database exports to GitHub. Add secrets only in Hostinger’s Environment Variables panel or its database connection wizard.

Credentials pasted into prior chats should be rotated before production. This includes MongoDB, flight-provider, email/SMTP, Stripe, and any Razorpay secret keys. Use a new long random `JWT_SECRET`, and replace temporary admin passwords with a unique password before launch.

## 2. Create the private GitHub repository

Create a **private** repository named `dummy-ticket-fast` in your GitHub account. From this folder, initialize and push the project:

```bash
git init -b main
git add -A
git status --short
git commit -m "Prepare DummyTicketFast for production"
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/dummy-ticket-fast.git
git push -u origin main
```

Before the first push, confirm `.env` files and `node_modules` do not appear in `git status --short`.

## 3. Deploy the React website

In Hostinger hPanel, create a new **Web App** for `dummyticketfast.com` and import the private GitHub repository. Use these settings:

- Branch: `main`
- Root directory: `dummy-flight-react`
- Framework: React
- Node.js: 22.x
- Package manager: npm
- Build command: `npm run build`
- Output directory: `dist`

Add these **build-time** variables to this React app:

```env
API_BASE_URL=https://api.dummyticketfast.com/api
PAYMENT_PROVIDER=razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
```

`RAZORPAY_KEY_ID` is the public checkout key ID. Never put `RAZORPAY_KEY_SECRET`, webhook secrets, database URLs, JWT secrets, SMTP passwords, or flight-provider keys in the React app. The frontend variables are included in browser files, so treat them as public.

## 4. Deploy the Express API

Create a second Hostinger **Web App** for `api.dummyticketfast.com`, using the same repository and branch:

- Root directory: `dummy-flight-node`
- Framework: Express
- Node.js: 22.x
- Package manager: npm
- Entry file: `src/server.js`
- Build command: none unless hPanel requires one; it installs the app’s dependencies from `package-lock.json`.

The server now binds to `0.0.0.0` and uses Hostinger’s `PORT`. Do not hard-code a port in the Hostinger settings.

Add the following **runtime** variables to this API app. Enter values directly in hPanel; do not paste them into chat or the repository:

```env
NODE_ENV=production
API_PREFIX=/api
MONGODB_ENABLED=true
MONGODB_URL=<production MongoDB Atlas URI>
JWT_SECRET=<new randomly generated secret>
TOKEN_EXPIRES_IN=30m
CORS_ORIGINS=https://dummyticketfast.com,https://www.dummyticketfast.com
CLIENT_URL=https://dummyticketfast.com
DEFAULT_CURRENCY_CODE=INR
FLIGHT_SEARCH_VENDOR=google
GOOGLE_FLIGHT_API_URL=https://google-flights2.p.rapidapi.com/
GOOGLE_FLIGHT_API_HOST=google-flights2.p.rapidapi.com
GOOGLE_FLIGHT_API_KEY=<your rotated RapidAPI key>
RAZORPAY_KEY_ID=<live key ID after launch approval>
RAZORPAY_KEY_SECRET=<live key secret>
RAZORPAY_WEBHOOK_SECRET=<webhook secret>
RAZORPAY_SUPPORTED_CURRENCIES=INR
FX_CONVERSION_MARGIN_PERCENT=0
FX_QUOTE_TTL_MINUTES=15
SMTP_HOST=<your SMTP host>
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<your sender mailbox>
SMTP_PASS=<new SMTP app password>
EMAIL_FROM=DummyTicketFast <info@dummyticketfast.com>
```

Only add `BOOKING_FLIGHT_API_URL`, `BOOKING_FLIGHT_API_HOST`, and `BOOKING_FLIGHT_API_KEY` if the active flight-provider configuration uses Booking.com. `STRIPE_SECRET_KEY` is not needed when Razorpay is the selected provider. Hostinger should supply `PORT` automatically. If hPanel uses `MONGODB_URI` instead of `MONGODB_URL`, the API now accepts either name.

To generate a JWT secret locally without sharing it, run this in Terminal and paste the output straight into Hostinger:

```bash
openssl rand -base64 48
```

During initial setup, add the temporary Hostinger preview domain to `CORS_ORIGINS` as well, then remove it after the custom domain works.

## 5. Connect the production database safely

The app uses MongoDB/Mongoose, not MySQL. Hostinger Business’s Node.js dashboard includes a MongoDB Atlas connection wizard; use it for the intended **production** Atlas project/cluster. The code accepts either `MONGODB_URL` or `MONGODB_URI`.

- Keep production bookings separate from local/test bookings. Prefer a dedicated production database or cluster and a database user with access only to that database.
- Copy only the airport catalogue and required pricing/vendor configuration. Do not import test passengers, admin accounts with temporary passwords, payment attempts, or old personal booking data unless you have a clear retention and privacy reason.
- Before importing or changing production data, take an Atlas backup/export and verify it can be restored to a separate test database. Do not restore over a live database as part of the first deployment.
- Enable Atlas backups for production and review the retention/restore window in your Atlas plan. Keep periodic encrypted exports in a separate secure location.
- Restrict Atlas network access to the Hostinger egress address/range if Hostinger provides a stable one for your app. Do not use `0.0.0.0/0` unless there is no narrower option; if required temporarily, use a strong unique database password, least-privilege database user, and revisit the rule.

The API startup only ensures missing pricing/vendor defaults; it does not import your local database. Review the prices in the admin panel after the first deployment.

## 6. Configure domains and Razorpay

After each app deploys, connect the frontend app to `dummyticketfast.com` and the API app to `api.dummyticketfast.com` using Hostinger’s domain settings. Let Hostinger configure the DNS records and SSL, and keep your email MX records intact. Ensure the frontend uses HTTPS and calls the API HTTPS URL above.

In Razorpay, set the webhook URL to:

```text
https://api.dummyticketfast.com/api/webhooks/razorpay
```

Use Razorpay **test keys** and its test webhook first. Confirm order creation, signature verification, webhook delivery, email delivery, database persistence, ticket download, and currency display before changing the API and frontend key IDs to live credentials. Do not accept live payments until the business account/KYC and live payment methods are ready.

## 7. Future updates

Hostinger’s GitHub integration redeploys both app folders when `main` changes. For a small, simple update:

```bash
git add -A
git commit -m "Describe the change"
git push origin main
```

That push is production deployment. For safer changes, create a feature branch, push it, review the changes, then merge it into `main` only when ready to go live. Hostinger keeps recent successful deployments available for rollback; check the Deployments page if a release needs to be reverted.

Never edit generated production files in Hostinger File Manager. Make changes locally, commit them, then push through GitHub so source and production stay in sync.

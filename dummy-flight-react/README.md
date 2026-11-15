# Dummy Flight  Frontend

React 18 + webpack 5 + Tailwind CSS. Plain JavaScript (matches the Node backend).

## Stack

- **React 18** with `react-router-dom` v6
- **webpack 5**  split config (`common` / `dev` / `prod`) with `webpack-merge`
- **Babel** (`@babel/preset-env`, `@babel/preset-react` automatic runtime)
- **Tailwind CSS** via PostCSS
- **axios** for API calls (shared instance in `src/services/api.js`)
- React Fast Refresh in development

## Getting started

```bash
cp .env.example .env   # fill in API_BASE_URL and STRIPE_PUBLISHABLE_KEY
npm install
npm run dev            # dev server on http://localhost:3000
```

`/api` is proxied to the backend at `http://localhost:5000` during development
(see `webpack.dev.js`).

## Scripts

| Script          | Purpose                                  |
| --------------- | ---------------------------------------- |
| `npm run dev`   | Dev server with HMR                      |
| `npm run build` | Production build to `dist/`              |
| `npm run preview` | Serve the built `dist/` (needs `serve`) |

## Folder structure

```
src/
├── index.jsx              # app entry (Router + root render)
├── App.jsx                # route table
├── config/                # client config from env
├── services/              # axios instance + API modules
├── components/
│   ├── common/            # shared UI (Logo, buttons, ...)
│   └── layout/            # MainLayout, Navbar, Footer
├── pages/
│   ├── Landing/           # landing page + its sections
│   └── NotFound/
├── hooks/                 # custom hooks (future)
├── utils/                 # helpers (future)
└── styles/                # Tailwind entry + base styles
```

### Path aliases

`@`, `@components`, `@pages`, `@services`, `@config`, `@assets`, `@utils`,
`@hooks` resolve to `src/*` (configured in `webpack.common.js`).

## Environment variables

Only **client-safe** values belong in `.env`  everything is bundled into the
browser. Never put secret keys here.

- `API_BASE_URL`  backend API base (default `http://localhost:5000/api`)
- `STRIPE_PUBLISHABLE_KEY`  Stripe publishable (`pk_...`) key

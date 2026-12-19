# Stockroom

A small full-stack inventory management app: a dashboard with summary statistics, a searchable and filterable
product list, add/edit forms, quick stock adjustments, and low-stock indicators.

Stockroom is a standalone demonstration repository for Tywin AI. It contains no Tywin functionality.

| Layer    | Stack                                                  |
| -------- | ------------------------------------------------------ |
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS 4           |
| Backend  | Express 5, TypeScript (run with `tsx`)                 |
| Contract | Zod schemas shared by both sides (`shared/`)           |
| Data     | Local JSON file, seeded from `backend/data/`           |
| Tests    | Vitest, Supertest, Testing Library (jsdom)             |

## Quick start

Requires Node.js 22.18.0 or later (`nvm use` reads `.nvmrc`).

```sh
npm install
npm run dev
```

Then open http://localhost:5173. The API listens on http://localhost:4000/api, and Vite proxies `/api` to it.
`npm start` is an alias for `npm run dev`.

On first start the backend copies `backend/data/products.seed.json` to `backend/data/products.json`, which is
gitignored. All changes are written to that working copy. To restore the sample data, run:

```sh
npm run reset-data
```

## Scripts

Run these from the repository root.

| Command                   | What it does                                          |
| ------------------------- | ----------------------------------------------------- |
| `npm run dev`             | Starts the API and web app together, with live reload |
| `npm test`                | Runs every test suite once                            |
| `npm run test:api`        | Runs only the API tests                               |
| `npm run test:regression` | Runs only the regression tests                        |
| `npm run test:ui`         | Runs only the UI tests                                |
| `npm run test:watch`      | Runs Vitest in watch mode                             |
| `npm run typecheck`       | Type-checks every workspace and the tests             |
| `npm run check`           | Typecheck plus tests (use this in CI)                 |
| `npm run build`           | Builds the frontend into `frontend/dist`              |
| `npm run reset-data`      | Restores the sample inventory                         |

### Configuration

| Variable              | Default                          | Used by  |
| --------------------- | -------------------------------- | -------- |
| `PORT`                | `4000`                           | Backend  |
| `STOCKROOM_DATA_FILE` | `backend/data/products.json`     | Backend  |
| `STOCKROOM_API_URL`   | `http://localhost:4000`          | Vite proxy |

## Repository layout

```
tywin-demo-app/
├── shared/                  @stockroom/shared: API contracts (Zod) and stock-status rules
│   └── src/
│       ├── contracts.ts     Request, response and error schemas, plus inferred types
│       └── inventory.ts     getStockStatus(), roundToCents()
├── backend/                 @stockroom/backend: Express API
│   ├── data/
│   │   └── products.seed.json   Committed sample data (18 products)
│   ├── scripts/reset-data.ts
│   └── src/
│       ├── app.ts           createApp(repository): the app factory used by the server and tests
│       ├── index.ts         Server entry point
│       ├── routes/          HTTP handlers: validate input, call services
│       ├── services/        Filtering, sorting, stock rules, statistics
│       ├── repository/      In-memory store and JSON file persistence
│       └── middleware/      404 and error-envelope handling
├── frontend/                @stockroom/frontend: React app
│   └── src/
│       ├── api/client.ts    Typed API client
│       ├── hooks/           useInventory (data loading and mutations)
│       ├── components/      Dashboard, table, filters, form modal, badges
│       └── lib/             Formatting and form helpers
├── tests/
│   ├── api/                 HTTP tests (Supertest) and the client/server contract test
│   ├── regression/          Domain rules, contracts, seed data, form logic
│   ├── ui/                  Component and dashboard tests (jsdom)
│   └── helpers/             Shared fixtures
├── docs/
│   └── API.md               API reference
└── vitest.config.ts         Defines the api, regression and ui test projects
```

## API contract

The API is documented in [docs/API.md](docs/API.md). Endpoints in brief:

| Method  | Path                              | Purpose                          |
| ------- | --------------------------------- | -------------------------------- |
| `GET`   | `/api/health`                     | Liveness check                   |
| `GET`   | `/api/products`                   | List with `search`, `category`, `status`, `sort`, `order` |
| `GET`   | `/api/products/:id`               | Fetch one product                |
| `POST`  | `/api/products`                   | Create a product                 |
| `PATCH` | `/api/products/:id`               | Update some fields of a product  |
| `POST`  | `/api/products/:id/adjust-stock`  | Add or remove units              |
| `GET`   | `/api/categories`                 | Distinct categories              |
| `GET`   | `/api/stats`                      | Dashboard statistics             |

`shared/src/contracts.ts` is the single source of truth for these shapes. The backend validates requests with
the schemas, the frontend client is typed from them, and the tests validate responses against them.

A product is **low stock** when `0 < quantity <= reorderLevel` and **out of stock** when `quantity` is `0`.

## Tests

`npm test` runs three Vitest projects:

- **api**: Runs every endpoint through Supertest against an in-memory repository, including validation,
  conflicts and error envelopes. Also covers JSON file persistence in a temp directory.
  `client-contract.test.ts` runs the real frontend client against the real Express server over HTTP, so it
  fails if the client and server disagree on a path, method or payload.
- **regression**: Covers stock-status boundaries, cent rounding, statistics, filtering and sorting, schema
  rules, seed-data integrity, form parsing and formatting.
- **ui**: Covers the form modal, status badges, and the full dashboard (stats, filters, stock adjustments,
  add/edit, server-side errors). The dashboard tests use an in-process client backed by the real service layer.

The tests use the committed seed data and never touch `backend/data/products.json`.

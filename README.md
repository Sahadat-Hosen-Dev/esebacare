# digital_hospital

API for the digital hospital: accounts, doctors, patients, appointments, payments (SSLCommerz),
prescriptions, tests, health hubs, promo codes and blogs.

Express 5, TypeScript, MongoDB (Mongoose), Zod. Node 20.19 or newer.

## Run

```bash
npm install
cp .env.example .env   # fill in the values
npm run dev            # development
npm run build && npm start   # production
```

API docs: `/docs`. Health check: `/health` (503 when the database is down).

## Check

```bash
npm run typecheck
npm test               # in-memory database, never reads .env
```

## Layout

```
src/routes/<f>.ts               authenticate -> authorize -> validate -> controller
src/api/v1/<f>/controllers/     one file per action
src/lib/<f>/                    rules and database access
src/model, types, validations
src/infra                       Cloudinary, mail, SMS, SSLCommerz, logger
```

## Deploy

- `FRONT_END_BASE_URL` is the only browser origin allowed; add others in `CORS_ORIGINS`.
- `API_BASE_URL` must be public: SSLCommerz calls `/ipn` and the `/payment/*` routes.
- Behind a reverse proxy set `TRUST_PROXY=1`. Set `SSLCOMMERZ_LIVE=true` for real payments.
- The `uploads/` folder must be writable. Deploy while no payments are in progress.

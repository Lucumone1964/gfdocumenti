# Client Portal — Backend

Backend production-ready per un **client portal**: autenticazione JWT con refresh, controllo accessi RBAC (`ADMIN` / `USER`), CRUD profili, upload/download documenti per utente con storage locale o S3-compatibile, e documentazione **Swagger / OpenAPI 3** integrata.

**Stack:** Node.js · Express · TypeScript · Prisma ORM · PostgreSQL (SQLite in dev) · JWT · Multer · AWS SDK v3 · Zod · Helmet · Pino · Jest + Supertest.

---

## ✨ Caratteristiche

- **Autenticazione JWT** — `register`, `login`, `refresh` (con rotazione + revoca), `logout`, `me`. Password con bcrypt.
- **RBAC** — middleware `requireAuth` + `requireRole('ADMIN' | 'USER')`.
- **Profili utenti** — CRUD completo (`/api/users`), `PATCH /me`, ricerca + paginazione, gestione admin.
- **Documenti** — upload multipart con Multer, validazione dimensioni, storage astratto (`local` o `s3`), download via stream o URL pre-firmato.
- **Storage S3-compatibile** — funziona con AWS S3, MinIO, Cloudflare R2, Backblaze B2, DigitalOcean Spaces.
- **Sicurezza** — Helmet, CORS, rate limiting (globale + auth), validazione Zod su body/query/params.
- **Observability** — logging strutturato Pino + Pino-HTTP, error handler centralizzato.
- **API Docs** — Swagger UI su `/api/docs`, spec JSON su `/api/openapi.json`.
- **Test** — smoke test con Jest + Supertest.
- **Deploy** — istruzioni e file pronti per Vercel, Heroku, Render, Railway, Docker.

---

## 🚀 Quickstart locale

### 1. Prerequisiti

- Node.js ≥ 18.18
- PostgreSQL (oppure SQLite per sviluppo veloce)

### 2. Setup

```bash
git clone <YOUR_REPO_URL> client-portal
cd client-portal
cp .env.example .env
npm install
```

### 3. Configura `DATABASE_URL`

**Postgres (consigliato):**

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/client_portal?schema=public"
```

**SQLite (sviluppo veloce):** modifica `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

E nel `.env`:

```env
DATABASE_URL="file:./dev.db"
```

### 4. Migrazioni e seed

```bash
npx prisma migrate dev --name init
npm run seed     # crea l'admin demo
```

### 5. Avvia

```bash
npm run dev
```

Apri:

- Landing: <http://localhost:3000/>
- Swagger UI: <http://localhost:3000/api/docs>
- Health: <http://localhost:3000/api/health>

Login admin demo: `admin@example.com` / `Admin123!`

---

## 🧪 Test

```bash
npm test
```

---

## 🗂 Struttura del progetto

```
src/
  app.ts                      # build dell'app Express (riusabile per i test)
  server.ts                   # entry point: avvia HTTP server
  config/
    env.ts                    # validazione variabili d'ambiente con Zod
    prisma.ts                 # singleton Prisma client
    swagger.ts                # generazione OpenAPI dai JSDoc
  middlewares/
    auth.ts                   # requireAuth + requireRole
    errorHandler.ts           # error/notFound handler centralizzato
    validate.ts               # validazione Zod
  modules/
    auth/                     # register, login, refresh, logout, me
    users/                    # CRUD profili + admin
    documents/                # upload, list, download, delete + storage S3/local
  utils/
    AppError.ts
    asyncHandler.ts
    logger.ts
prisma/
  schema.prisma               # User, Profile, Document, RefreshToken
  seed.ts                     # admin seed
public/
  index.html                  # demo landing
tests/
  health.test.ts
  setupEnv.ts
Dockerfile                    # prod build multi-stage
Procfile                      # per Heroku
render.yaml                   # per Render.com
vercel.json                   # per Vercel
```

---

## 🔌 API — riepilogo endpoint

| Metodo | Path                                | Auth      | Ruolo  | Descrizione                                |
| ------ | ----------------------------------- | --------- | ------ | ------------------------------------------ |
| POST   | `/api/auth/register`                | —         | —      | Registra un nuovo utente                   |
| POST   | `/api/auth/login`                   | —         | —      | Login e ricezione token                    |
| POST   | `/api/auth/refresh`                 | —         | —      | Rinnova access + refresh token             |
| POST   | `/api/auth/logout`                  | —         | —      | Revoca un refresh token                    |
| GET    | `/api/auth/me`                      | ✓         | qualsiasi | Utente corrente                          |
| GET    | `/api/users`                        | ✓         | ADMIN  | Lista utenti (paginata, ricerca)           |
| PATCH  | `/api/users/me`                     | ✓         | qualsiasi | Aggiorna proprio profilo                |
| GET    | `/api/users/:id`                    | ✓         | proprio o ADMIN | Dettaglio utente                  |
| PATCH  | `/api/users/:id`                    | ✓         | ADMIN  | Modifica utente (email, role, password)    |
| DELETE | `/api/users/:id`                    | ✓         | ADMIN  | Elimina utente                             |
| GET    | `/api/documents`                    | ✓         | qualsiasi | Lista documenti del proprio utente      |
| POST   | `/api/documents`                    | ✓         | qualsiasi | Upload documento (multipart `file`)     |
| GET    | `/api/documents/users/:userId`      | ✓         | proprio o ADMIN | Lista documenti di un utente      |
| POST   | `/api/documents/users/:userId`      | ✓         | proprio o ADMIN | Upload per quell'utente           |
| GET    | `/api/documents/:id/download`       | ✓         | proprio o ADMIN | Stream / 302 a URL firmato        |
| DELETE | `/api/documents/:id`                | ✓         | proprio o ADMIN | Elimina documento                 |
| GET    | `/api/documents/admin/all`          | ✓         | ADMIN  | Tutti i documenti (max 200)                |
| GET    | `/api/health`                       | —         | —      | Healthcheck                                |
| GET    | `/api/docs`                         | —         | —      | Swagger UI                                 |
| GET    | `/api/openapi.json`                 | —         | —      | Spec OpenAPI                               |

Specifiche complete e schemi su `/api/docs`.

---

## 🪪 Esempio di flusso (curl)

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"S3cretPwd!","firstName":"Alice"}'

# Login
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"S3cretPwd!"}' | jq -r .accessToken)

# Upload
curl -X POST http://localhost:3000/api/documents \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@./contract.pdf" \
  -F "description=Contratto firmato"

# List
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/documents

# Download (segui i redirect se usi S3)
curl -L -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/documents/<doc-id>/download -o file.pdf
```

---

## 🌍 Deploy

### Pubblica su GitHub

```bash
git init
git add .
git commit -m "feat: client portal backend"
git branch -M main
git remote add origin git@github.com:<your-user>/client-portal.git
git push -u origin main
```

### Vercel

> Vercel è ottimizzato per funzioni serverless. Per un Express server tradizionale **funziona ma con limiti**: niente filesystem persistente (usa `STORAGE_DRIVER=s3`) e cold-start più lunghi. In produzione consigliamo Render / Railway / Fly / Heroku.

1. Crea il progetto: <https://vercel.com/new>
2. Importa il repo, framework preset = **Other**.
3. Imposta le variabili d'ambiente (Settings → Environment Variables): copia da `.env.example`. **Obbligatorio** `STORAGE_DRIVER=s3` con credenziali S3.
4. Vercel userà `vercel.json` e `npm run build`.

### Heroku

```bash
heroku create client-portal-api
heroku addons:create heroku-postgresql:essential-0
heroku config:set \
  NODE_ENV=production \
  JWT_ACCESS_SECRET=$(openssl rand -hex 32) \
  JWT_REFRESH_SECRET=$(openssl rand -hex 32) \
  STORAGE_DRIVER=s3 \
  S3_BUCKET=... S3_REGION=... S3_ACCESS_KEY_ID=... S3_SECRET_ACCESS_KEY=...
git push heroku main
heroku run npm run seed
```

`Procfile` è già incluso ed esegue `prisma migrate deploy` al release.

### Render

Render legge `render.yaml`. In dashboard imposta `DATABASE_URL` (Render Postgres add-on) e le variabili S3.

### Docker

```bash
docker build -t client-portal .
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e JWT_ACCESS_SECRET=... -e JWT_REFRESH_SECRET=... \
  -e STORAGE_DRIVER=s3 -e S3_BUCKET=... -e S3_REGION=... \
  -e S3_ACCESS_KEY_ID=... -e S3_SECRET_ACCESS_KEY=... \
  client-portal
```

---

## 🧯 Note di sicurezza per la produzione

- **Genera secret JWT forti** (`openssl rand -hex 32`). Mai committare `.env`.
- **HTTPS obbligatorio** dietro al reverse proxy (Vercel/Render/Heroku lo gestiscono).
- **Storage**: in produzione usa `STORAGE_DRIVER=s3`. Il filesystem locale non è persistente sui PaaS.
- **CORS**: imposta `CORS_ORIGIN` con il dominio del frontend invece di `*`.
- **Rate limit**: già attivo (200/min globali, 50/15min su `/api/auth`). Aggiusta in `src/app.ts`.
- **Ruoli**: nuovi registrati ricevono `USER`. Promuovi ad `ADMIN` via `PATCH /api/users/:id` con un altro admin.
- **DB**: gira `npx prisma migrate deploy` ad ogni release.

---

## 📜 Licenza

MIT — vedi [LICENSE](./LICENSE).

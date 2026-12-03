# Behonush

Webshop for **Behonush**, et lille chokoladeværksted i Santa Cruz de Tenerife. Køkkenet kan ses fra gaden gennem ruden. Butikkens grænseflade er på spansk. Faste tekster ligger i `apps/web/src/messages/es.json`, så et nyt sprog kan tilføjes senere. Produkter, priser, billeder, kategorier, lager, forsidetekster og kontaktoplysninger kommer fra databasen og rettes i administrationen.

Startkataloget er **eksempeldata**. Butikken viser et banner, som også kan slettes i administrationen.

## Kør lokalt

Kræver Node.js 20 eller nyere. Fra roden af projektet:

```bash
./start.sh
```

Kommandoen opretter `.env`, hvis den mangler, installerer afhængigheder og starter API og web. Det samme i tre trin:

```bash
cp .env.example .env
pnpm install
pnpm dev
```

- Butik: http://127.0.0.1:4317
- API: http://127.0.0.1:4318/api/health

I udvikling kører to processer. Til test eller udgivelse på **én port**:

```bash
./start-prod.sh
```

Scriptet installerer, synkroniserer databasen, bygger web og API, og starter NestJS på `PORT` (4317, hvis du ikke sætter en anden). Samme adresse serverer butikken, `/api/*` og `/uploads/*`. Bag HTTPS sættes `COOKIE_SECURE=auto` (eller `true`). `trust proxy` er slået til.

```bash
PORT=8080 ./start-prod.sh
```

Standarddatabasen er SQLite: `apps/api/data/behonush.db`.

Med Docker:

```bash
cp .env.example .env
docker compose up --build
```

## Administrationskonto

Der er én konto. Seed opretter den første gang ud fra `ADMIN_EMAIL` og `ADMIN_PASSWORD`. Adgangskoden gemmes med bcrypt.

Med eksemplet i `.env`:

- E-mail: `admin@behonush.test`
- Adgangskode: `Behonush-demo-8246`
- Panel: http://127.0.0.1:4317/admin/login

Skift værdierne før siden lægges online. Hvis brugeren findes i forvejen, ændrer et nyt seed ikke adgangskoden.

I panelet kan du:

- oprette, rette og slette produkter og uploade billeder
- oprette kategorier
- rette forsidetekster, eksempelbanner, åbningstid og kontakt
- skifte billede på forsiden og i historien
- se ordrer, åbne en ordre og markere en bankoverførsel som betalt
- læse beskeder fra kontaktformularen

Ændringen vises i butikken, når siden hentes igen. Siderne læser databasen ved hvert besøg.

## Betaling

Tre metoder. Kortoplysninger gemmes ikke.

1. **Bizum** via Redsys.
2. **Kort** via Stripe Checkout, hvis der er en Stripe-nøgle. Ellers via Redsys, hvis de nøgler findes.
3. **Bankoverførsel**. Viser IBAN og bruger ordrenummeret som reference. Ordren bliver stående som `pendiente de pago`, indtil administrationen markerer den betalt.

Uden nøgler kører Bizum og kort i **demonstrationstilstand**. Siden siger det tydeligt, og man kan simulere en godkendt eller afvist betaling. Overførslen bruger IBAN fra teksterne i databasen. Eksempel-IBAN er ikke en rigtig konto.

### Rigtig Stripe, test

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Genstart API'en. Webhook er `POST /api/payments/stripe/webhook`. Stripe kan ikke kalde `localhost` uden en tunnel. Når kunden vender tilbage fra Checkout, slår butikken også sessionen op på serveren og opdaterer ordren, hvis den er betalt.

### Rigtig Redsys, test

```bash
REDSYS_MERCHANT_CODE=...
REDSYS_TERMINAL=001
REDSYS_SECRET_KEY=...
REDSYS_ENV=test
PUBLIC_API_URL=https://dit-offentlige-api
WEB_ORIGIN=https://din-butik
```

Bizum sender `DS_MERCHANT_PAYMETHODS=z`. Kort via Redsys bruger `C`. Notifikationen er `POST /api/payments/redsys/notify` og skal være en offentlig URL. `REDSYS_ENV=live` peger på produktion. Lad den stå på `test`, indtil butikken skal tage imod rigtige betalinger.

## Miljøvariabler

De står i `.env.example`. De vigtigste:

| Variabel | Brug |
| --- | --- |
| `DB_PROVIDER` | `sqlite` eller `postgresql` |
| `DATABASE_URL` | Sti til SQLite-filen eller Postgres-URL |
| `SESSION_SECRET` | Hemmelighed til administratorsessionen |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Den ene startkonto |
| `COOKIE_SECURE` | `true` kun ved HTTPS |
| `WEB_ORIGIN` | Butikkens offentlige adresse |
| `PUBLIC_API_URL` | Offentlig API-adresse, bruges af Redsys |
| `API_INTERNAL_URL` | Intern adresse, som Next bruger til API'en |
| `STRIPE_*` / `REDSYS_*` | Tomme = demonstration |
| `CONTENT_LOCALES` | Lige nu `es`. Modellen gemmer allerede `locale` |

Læg ikke `.env` i git.

## PostgreSQL

1. Sæt `DB_PROVIDER=postgresql`.
2. Sæt `DATABASE_URL=postgresql://behonush:behonush@localhost:5432/behonush?schema=public`.
3. Start Postgres. Med Docker: `docker compose --profile postgres up -d postgres`.
4. Kør `pnpm db:push && pnpm seed`.

`pnpm db:push` vælger databaseudbyderen og synkroniserer skemaet. SQLite og Postgres bruger de samme modeller. En eksisterende SQLite-fil bliver ikke flyttet over. En tom database får eksempeldata fra seed.

I Compose, til API-tjenesten:

```bash
DB_PROVIDER=postgresql
DATABASE_URL=postgresql://behonush:behonush@postgres:5432/behonush?schema=public
docker compose --profile postgres up --build
```

## Test

Fra roden:

```bash
pnpm test
```

De dækker kurvens totaler, oprettelse af en ordre med prisen fra databasen, skift mellem afventer, betalt og afvist, reservation og tilbageførsel af lager, bankoverførsel indtil administrationen markerer den betalt, administratorlogin, CSRF og begrænsning af forsøg.

## Udgivelse

Muligheder med gratis eller billigt niveau:

- **Butik (Next.js):** [Vercel](https://vercel.com) eller [Netlify](https://www.netlify.com). Sæt `API_INTERNAL_URL` til API'ets offentlige adresse før build. Omskrivningerne af `/api` og `/uploads` fastfryses ved build.
- **API (NestJS):** [Render](https://render.com), [Fly.io](https://fly.io) eller [Railway](https://railway.com). Renders gratis plan sover, og første besøg venter på at den vågner.
- **Gratis Postgres:** [Neon](https://neon.tech) eller [Supabase](https://supabase.com). Brug deres URL i `DATABASE_URL` og sæt `DB_PROVIDER=postgresql`.
- **Render (gratis Node-tjeneste):** `render.yaml` beskriver tjenesten.
  - Build: `corepack enable && corepack prepare pnpm@9.15.9 --activate && pnpm install --frozen-lockfile && pnpm build`
  - Start: `pnpm render:start`
  - Health check: `/api/health`
  - Admin-login: `/admin/login`
  - Variabler: `NODE_ENV=production`, `SERVE_WEB=true`, `COOKIE_SECURE=auto`, `DB_PROVIDER=sqlite`, `ADMIN_EMAIL=admin@behonush.test`, plus dine egne `ADMIN_PASSWORD` og `SESSION_SECRET`. Værdierne i `.env.example` er offentlige og afvises på Render. `PORT` sættes af Render. Uden `WEB_ORIGIN` bruges `RENDER_EXTERNAL_URL`.
  - Ved start oprettes SQLite-skema, adminbruger og eksempeldata, hvis databasen er tom. Findes data allerede, overskrives de ikke. På gratisplanen er disken tom efter hvert deploy, så seed kører igen.
- **Railway eller en VPS:** samme build og `pnpm render:start`. **Vercel** kan kun lægge webdelen; API og billeder hører til denne Node-tjeneste.
- **Stripe og Redsys** kræver en offentlig HTTPS-adresse. Sæt `COOKIE_SECURE=true` dér.

Uploadede billeder ligger på API'ens disk (`apps/api/uploads`). Uden vedvarende disk skal mappen monteres, eller `UPLOAD_DIR` pege på et volumen.

## Struktur

- `apps/api`: NestJS, Prisma, ordrer og betaling
- `apps/web`: Next.js, butik og panel
- Faste tekster: `apps/web/src/messages/es.json`
- Modeller: `apps/api/prisma/schema.prisma`. Den aktive udbyder skrives til `prisma/.schema.active.prisma`

Dansk grænseflade senere: lav `apps/web/src/messages/da.json` med de samme nøgler og registrer den i `apps/web/src/lib/i18n.ts`. De redigerbare tekster har allerede en `locale`-kolonne. Panelet skriver `es` i dag.

Den spanske udgave af guiden er [README.md](README.md).

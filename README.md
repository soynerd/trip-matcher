# tripmatch

Group trip planning web app built with Next.js, Prisma, PostgreSQL, and the OpenAI Responses API. An organizer creates a trip, shares personal invite links via WhatsApp, collects everyone's travel preferences through a 4-step wizard, and automatically generates 3–4 AI-matched destinations with itineraries and group budget breakdowns once the whole group responds.

## How It Works

1. **Create a trip (`/`)**: The organizer sets an optional trip name, traveler count, group type (`solo`, `friends`, `partner`, `family`, `mixed`), total group budget (in ₹), and adds participants' names and WhatsApp numbers.
2. **Send invites**: Each participant gets a unique token link (`/t/[token]`). If Meta WhatsApp Cloud API credentials are configured, template invites are sent automatically; otherwise, the UI provides pre-filled `wa.me` click-to-chat links to share manually.
3. **Collect preferences (`/t/[token]`)**: Each traveler completes a 4-step wizard covering:
   - Duration and travel timing (including optional specific dates)
   - Landscapes/vibes, activities, and preferred climate
   - Starting city, transport, accommodation, itinerary pace, crowd tolerance, and food preference
   - Destination scope (`India only`, `India + nearby countries`, or `Anywhere`) and top priority
4. **AI destination matching (`/t/[token]/results`)**: As soon as the last participant submits, background generation starts automatically via the OpenAI Responses API (`json_schema` strict output). The results page polls `/api/trips/[token]/status` every 5 seconds and displays 3–4 destination recommendations with day-by-day itineraries, stay ideas, transport and food notes, unique experiences, tips, and per-person / group budget splits.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, `cacheComponents`, `partialPrefetching`) & React 19
- **Styling**: Tailwind CSS v4 (`@tailwindcss/turbopack`)
- **Database**: PostgreSQL with Prisma ORM 7 (`@prisma/adapter-neon` for Neon URLs, `@prisma/adapter-pg` for standard Postgres)
- **AI**: OpenAI SDK (`client.responses.create` with strict JSON schema output and model fallback)
- **Messaging**: Meta WhatsApp Cloud API with `wa.me` fallback

## Project Structure

```text
prisma/
  schema.prisma                           # Trip & Participant models
prisma.config.ts                          # Prisma CLI configuration (uses DATABASE_URL_UNPOOLED)
scripts/
  e2e.mjs                                 # End-to-end API smoke test
src/
  app/
    page.tsx                              # Landing page
    layout.tsx                            # Root layout & metadata
    globals.css                           # Tailwind v4 setup & theme variables
    t/[token]/page.tsx                    # Participant 4-step preference wizard page
    t/[token]/results/page.tsx            # Group progress & AI recommendations page
    api/
      trips/route.ts                      # POST /api/trips — create trip & send invites
      participants/[token]/preferences/route.ts  # POST — save participant preferences
      trips/[token]/status/route.ts       # GET — fetch trip status & recommendations
      trips/[token]/generate/route.ts     # POST — trigger/retry recommendation generation
  components/
    CreateTripModal.tsx                   # Trip creation modal & WhatsApp invite list
    TripModalTrigger.tsx                  # Client modal provider & lazy-loaded trigger
    SetupWizard.tsx                       # 4-step preference wizard
    ResultsView.tsx                       # Live group progress & expandable recommendations
    ui.tsx                                # Shared Pill, CheckablePill, OptionPills, Section, Field
  lib/
    ai.ts                                 # Prompt builder, JSON schema & OpenAI call
    constants.ts                          # Shared option lists & validation/label helpers
    prisma.ts                             # PrismaClient singleton (Neon / pg adapter)
    trips.ts                              # Core trip, preference, generation & status logic
    types.ts                              # Shared TypeScript types & preference validator
    whatsapp.ts                           # Meta WhatsApp Cloud API client & wa.me builder
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | Runtime Postgres connection string (uses Neon adapter if host matches `neon.tech`, otherwise `pg`) |
| `DATABASE_URL_UNPOOLED` | For Prisma CLI | — | Direct/unpooled Postgres URL used by `prisma.config.ts` |
| `OPENAI_API_KEY` | Yes (for AI) | — | OpenAI API key used by `generateRecommendations` |
| `OPENAI_MODEL` | No | `gpt-6.1-sol` | Preferred OpenAI model (falls back to `gpt-6.1-sol`, `gpt-5.1`, `gpt-4.1-mini` on unavailable/404/capacity errors) |
| `NEXT_PUBLIC_APP_URL` | No | Request `host` header | Public base URL used when building invite links |
| `WHATSAPP_ACCESS_TOKEN` | No | — | Meta WhatsApp Cloud API bearer token |
| `WHATSAPP_PHONE_NUMBER_ID` | No | — | Meta WhatsApp Cloud API phone number ID |
| `WHATSAPP_TEMPLATE_NAME` | No | `trip_invite` | Approved template expecting `{{1}}` (name) and `{{2}}` (link) |
| `WHATSAPP_TEMPLATE_LANGUAGE` | No | `en_US` | WhatsApp template language code |
| `WHATSAPP_API_VERSION` | No | `v26.0` | Meta Graph API version |

### 3. Push the database schema

```bash
npx prisma db push
```

If you modify `prisma/schema.prisma`, regenerate the client (output goes to `src/generated/prisma`):

```bash
npx prisma generate
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production (requires `DATABASE_URL` to be set)
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npx tsc --noEmit` — Run TypeScript type checking

## End-to-End Smoke Test

With the dev server running on `<port>` (e.g. `3000`) and the database configured:

```bash
node scripts/e2e.mjs 3000
```

The script creates a sample trip, verifies invalid preference rejection, submits preferences for all participants, and polls `/api/trips/[token]/status` until recommendations finish or report an expected error if `OPENAI_API_KEY` is unset.

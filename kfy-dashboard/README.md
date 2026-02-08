# KFY Dashboard — Audience Monetization Autopilot

**KidForYou (KFY)** unified control center for lead automation powered by OpenClaw/ClawdBot.

## What We Built

A fully functional Next.js dashboard + API backend + landing page system for managing automated lead qualification and meeting booking via WhatsApp and Email.

### Architecture

```
Landing Page → KFY API → OpenClaw/ClawdBot → WhatsApp/Gmail
                 ↑              ↓
            Dashboard ← Webhooks (events, messages, status)
```

## Tech Stack

- **Next.js 14** (App Router) — Full-stack framework
- **Prisma 5** + **SQLite** — Database ORM (production: PostgreSQL)
- **TailwindCSS** + **shadcn/ui** — Styling & components
- **TypeScript** — Type safety
- **Lucide React** — Icons

## Database Schema

- **Client** — Brand info, OpenClaw workspace ID, booking link, bot tone
- **Lead** — Name, email, WhatsApp, source, status, qualification score
- **Conversation** — Multi-channel (WhatsApp/Email) conversation container
- **Message** — Individual messages (bot/lead/human sender types)
- **BotAction** — Audit log of bot decisions
- **Meeting** — Scheduled meetings with status tracking
- **Setting** — Key-value config per client
- **WebhookLog** — Debugging log for all incoming webhooks
- **Integration** — Connection status for OpenClaw/WhatsApp/Gmail

## Lead Status Pipeline

```
NEW → CONTACTED → ENGAGED → QUALIFYING → QUALIFIED → BOOKING_SENT → MEETING_BOOKED → WON/LOST
                                                                                    ↗
                                                              ESCALATED (human handoff)
```

## Qualification Scoring

| Criteria | Points |
|----------|--------|
| Budget provided | +30 |
| Timeline within 30 days | +30 |
| Clear need stated | +20 |
| Location provided | +10 |
| Positive intent keyword | +10 |

**Qualified at ≥ 70 points**

## API Routes

### Webhooks
- `POST /api/webhooks/lead-capture` — Receive form submissions from landing page
- `POST /api/webhooks/openclaw` — Receive events from ClawdBot (messages, status changes, meetings)

### CRUD
- `GET /api/leads` — List leads with filters (status, search)
- `GET /api/leads/[id]` — Get lead detail with conversations, bot actions, meetings
- `PATCH /api/leads/[id]` — Update lead status/fields
- `GET /api/leads/[id]/messages` — Get unified conversation history (WhatsApp + Email)
- `POST /api/leads/[id]/send-message` — Human override: send manual message via channel
- `GET /api/meetings` — List meetings
- `GET /api/settings` — Get client settings
- `POST /api/settings` — Update settings

### Utilities
- `GET /api/health` — Check OpenClaw connection, WhatsApp/Gmail status
- `GET /api/stats` — Real-time dashboard metrics (for polling)
- `POST /api/simulate/lead` — Create test lead with bot welcome message
- `POST /api/setup/onboarding` — One-click client provisioning

## Dashboard Pages

### Overview (`/dashboard`)
- Metric cards: Total Leads, Qualified, Meetings Booked, Active Conversations
- Recent activity feed with real-time updates
- **Create Test Lead** button (simulates full bot flow)
- Conversion funnel visualization
- Auto-refresh every 10 seconds

### Leads (`/dashboard/leads`)
- Filterable table (by status, search)
- Status badges, qualification scores, source icons
- Click through to lead detail

### Lead Detail (`/dashboard/leads/[id]`)
- Contact info, qualification fields, score progress bar
- **Unified conversation timeline** (WhatsApp + Email messages in one view)
- Bot activity log
- Manual actions: Send message as human, Mark Won/Lost, Escalate
- Meetings list

### Meetings (`/dashboard/meetings`)
- Upcoming and past meetings
- Status tracking (booked/completed/no_show/cancelled)
- Linked to lead profiles

### Settings (`/dashboard/settings`)
- Brand & offer configuration
- Bot tone selector (Friendly/Professional/Luxury)
- Bot mode toggle (Autopilot/Approval Required)
- Qualification threshold
- Integration status indicators
- Message template overview

## Landing Page (`/lp/[subdomain]`)

Beautiful, responsive lead capture page with:
- Dynamic branding per client (headline, offer description, colors)
- **WhatsApp number validation** (Indonesian format: +62...)
- Auto-formatting as user types
- Form fields: Name, Email, WhatsApp, Interest
- Instant submission to `/api/webhooks/lead-capture`
- Thank you state with WhatsApp confirmation

### Subdomain Middleware

`middleware.ts` reads subdomain from hostname and rewrites to `/lp/[subdomain]` route.

Example: `sarah.kidforyou.id` → renders landing page for client with subdomain "sarah"

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

```bash
npm run db:push    # Create tables
npm run db:seed    # Seed with sample data
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — redirects to `/dashboard`

### 4. Test Landing Page

Visit [http://localhost:3000/lp/sarah](http://localhost:3000/lp/sarah)

### 5. Create Test Lead

Click **"Create Test Lead"** on Overview page to simulate:
1. New lead creation
2. Bot welcome message sent
3. Status updated to CONTACTED
4. Appears in dashboard with conversation

## Environment Variables

```env
DATABASE_URL="file:./prisma/dev.db"
OPENCLAW_API_KEY="your_openclaw_api_key"
OPENCLAW_WEBHOOK_SECRET="your_webhook_secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
BASE_DOMAIN="kidforyou.id"  # For subdomain routing in production
```

## Key Features Implemented

✅ **Multi-channel conversations** — WhatsApp + Email unified in one timeline  
✅ **Real-time polling** — Dashboard auto-refreshes every 10s  
✅ **Human handoff** — Send manual messages, escalate to human  
✅ **Qualification scoring** — Automatic lead scoring based on responses  
✅ **Status pipeline** — 9-stage lead progression with bot automation  
✅ **Landing page builder** — Per-client branded pages with subdomain routing  
✅ **WhatsApp validation** — Indonesian format (+62...) with auto-formatting  
✅ **Webhook logging** — Debug failed integrations  
✅ **One-click onboarding** — API endpoint to provision new clients  
✅ **Integration health checks** — Monitor OpenClaw/WhatsApp/Gmail status  

## What's NOT Implemented (v2+)

- Real OpenClaw API integration (currently mock-ready)
- Real WhatsApp Business API calls
- Real Gmail API integration
- Authentication/multi-tenancy
- Landing page WYSIWYG editor
- Advanced analytics (cohorts, attribution)
- Mobile app
- WebSocket real-time (currently polling)

## Production Deployment

1. Switch to PostgreSQL in `prisma/schema.prisma`
2. Set `DATABASE_URL` to production Postgres
3. Run `npm run db:push` on production
4. Configure OpenClaw webhook URLs
5. Set up WhatsApp Business API
6. Configure Gmail OAuth
7. Deploy to Vercel/Railway/AWS

## Project Structure

```
kfy-dashboard/
├── app/
│   ├── api/                    # API routes
│   │   ├── webhooks/          # Lead capture, OpenClaw events
│   │   ├── leads/             # CRUD endpoints
│   │   ├── meetings/          # Meeting endpoints
│   │   ├── settings/          # Settings endpoints
│   │   ├── stats/             # Real-time metrics
│   │   ├── simulate/          # Test lead generator
│   │   └── setup/             # Onboarding endpoint
│   ├── dashboard/             # Dashboard pages
│   │   ├── leads/             # Leads list + detail
│   │   ├── meetings/          # Meetings page
│   │   ├── settings/          # Settings page
│   │   └── page.tsx           # Overview (redirects from /)
│   ├── lp/[subdomain]/        # Landing page
│   └── layout.tsx             # Root layout
├── components/
│   ├── ui/                    # shadcn/ui components
│   ├── sidebar.tsx            # Dashboard sidebar
│   ├── status-badge.tsx       # Lead status badges
│   └── metric-card.tsx        # Metric display cards
├── lib/
│   ├── prisma.ts              # Prisma client
│   └── utils.ts               # Utility functions
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Sample data
└── middleware.ts              # Subdomain routing

```

## Development Commands

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:seed      # Seed sample data
npm run db:studio    # Open Prisma Studio (DB GUI)
```

---

**Built for KidForYou (KFY)**  
Audience Monetization Autopilot  
© 2025

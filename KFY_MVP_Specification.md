# KidForYou (KFY)
## MVP Mock Product Specification
### Audience Monetization Autopilot

**Version 1.0 | February 2025**

---

## Table of Contents

1. [What KFY Is](#what-kfy-is)
2. [The Wow Narrative](#the-wow-narrative)
3. [MVP Mock Overview](#mvp-mock-overview)
4. [What It Must Demonstrate](#what-it-must-demonstrate)
5. [MVP Mock Scope](#mvp-mock-scope)
6. [User Stories & Demo Scenarios](#user-stories--demo-scenarios)
7. [Lead Pipeline & Statuses](#lead-pipeline--statuses)
8. [Mock Bot Engine](#mock-bot-engine)
9. [Bot Message Templates](#bot-message-templates)
10. [Dashboard UI Requirements](#dashboard-ui-requirements)
11. [Success Criteria](#success-criteria)
12. [Next Steps](#next-steps)

---

## What KFY Is

**KFY Purpose:** KFY is an **Audience Monetization Autopilot** — it converts an influencer/creator's Instagram audience into qualified leads and booked meetings automatically.

### The Wow Narrative

What users feel when using KFY:
- "I only need to post content + show up to meetings."
- "Everything else runs like a team: capturing leads, replying, qualifying, and scheduling."
- "I can see everything in one dashboard."

### What You Sell (3 Parts):

1. **Landing Page:** Custom landing page for lead capture (built separately)
2. **KFY Bot:** AI follow-up assistant that engages and qualifies leads
3. **KFY Dashboard:** Complete view of Leads, Meetings, Client Database, and Conversation logs

---

## MVP Mock Overview

This mock MVP is **not meant to be real automation**. It must demonstrate the end-to-end experience using mock data and hard-coded interactions.

### What It Must Demonstrate

#### A) The End-to-End Funnel Story
```
IG Post -> Landing Page -> Form Submit -> Lead Appears in Dashboard -> Bot "Responds" -> Lead "Replies" -> Bot Qualifies -> Booking Link -> Meeting Booked -> Pipeline Updated
```

#### B) Autopilot Feeling
The dashboard should show:
- Bot actions happening automatically
- Lead status changes in real-time
- Conversation messages timeline
- Meeting booked status updates

#### C) Product Clarity
The client understands exactly what the system does, what the owner does vs. what the bot does, and how leads become revenue.

---

## MVP Mock Scope

### Included (Must-Have):
- Dashboard UI (Client view)
- Lead pipeline with statuses
- Lead detail page with conversation timeline
- Mock bot engine (hard-coded state machine)
- Meeting booking simulation
- Settings page (Bot mode, Booking link, Brand tone)
- Demo mode controls (trigger next step buttons)

### Excluded (Not MVP Mock):
- Real email sending/receiving
- Real WhatsApp integration
- Real IG automation
- Real LLM calls
- Real landing page builder
- Real calendar integration

---

## User Stories & Demo Scenarios

Your engineer must support these click-through demo stories:

### Scenario 1 - New Lead Arrives

**As a client,** I open KFY dashboard and see a new lead in NEW status and a bot action already performed ("Sent welcome message").

**Demo Steps:**
1. Click "Simulate New Lead"
2. Lead appears in pipeline "NEW"
3. Bot action auto-runs: "Sent message #1"
4. Status updates to "CONTACTED"

### Scenario 2 - Lead Replies, Bot Qualifies

**As a client,** I can click "Simulate Lead Reply" and see the bot respond with qualification questions.

**Demo Steps:**
1. Open lead detail
2. Click "Simulate Lead Reply: Interested"
3. Bot responds (message #2): asks 1-2 questions
4. Status becomes "QUALIFYING"

### Scenario 3 - Lead Qualifies and Booking Link Sent

**As a client,** I can see the bot determine lead is qualified and send a booking link.

**Demo Steps:**
1. Click "Simulate Lead Answer: Budget + Timeline"
2. Bot responds with booking CTA
3. Status becomes "BOOKING_SENT"

### Scenario 4 - Meeting Booked and Pipeline Updates

**As a client,** I can simulate a booked meeting and see it reflected in the dashboard.

**Demo Steps:**
1. Click "Simulate Meeting Booked"
2. Meeting object created
3. Status becomes "MEETING_BOOKED"
4. Meeting appears in "Meetings" tab

---

## Lead Pipeline & Statuses

Hard-code these statuses and transitions:

| Status | Description |
|--------|-------------|
| **NEW** | Lead just entered the system |
| **CONTACTED** | Bot sent first message |
| **ENGAGED** | Lead replied to bot |
| **QUALIFYING** | Bot asks qualifying questions |
| **QUALIFIED** | Lead meets criteria (score >= 70) |
| **BOOKING_SENT** | Bot sent booking link |
| **MEETING_BOOKED** | Meeting confirmed |
| **WON / LOST** | Manual toggle or auto after no response |
| **ESCALATED** | Manual toggle for human handoff |

**Status Flow:**
```
NEW -> CONTACTED -> ENGAGED -> QUALIFYING -> QUALIFIED -> BOOKING_SENT -> MEETING_BOOKED -> WON/LOST
```

---

## Mock Bot Engine

**Bot Goal:** Drive lead to book meeting (or escalate if not qualified).

**Bot "Brain" in Mock:** Use a deterministic state machine.

### Inputs (hard-coded):
- Lead status
- Lead simulated replies (selected from buttons)
- Client settings (tone, offer, booking link)

### Outputs:
- Create outbound message (prewritten templates)
- Update lead status
- Add "bot action log"

---

## Bot Message Templates

Engineer should implement 6 template messages:

| Message | Template |
|---------|----------|
| **#1 - Welcome** | Hi {name}, thanks for reaching out to {brand}. I can help you with {offer}. Quick question: what are you looking to achieve? |
| **#2 - Qualify** | Got it. Two quick questions so I can recommend the best option: 1) When do you want to start? 2) What's your budget range? |
| **#3 - Booking** | Perfect - sounds like a good fit. Here's the link to book a quick call: {booking_link}. After booking, reply 'BOOKED' here. |
| **#4 - Reminder** | Just checking in - do you want to proceed or should I close this request for now? |
| **#5 - Escalate** | Thanks - I'll connect you with the owner for this. What's the best time today? |
| **#6 - Confirm** | Awesome, you're booked. Looking forward to it! If anything changes, you can reschedule via the same link. |

### Hard-Coded Qualification Scoring:

| Criteria | Points |
|----------|--------|
| Budget provided | +30 points |
| Timeline within 30 days | +30 points |
| Clear need stated | +20 points |
| Location/timezone provided | +10 points |
| Positive intent keyword | +10 points |

**Qualified if score >= 70**

---

## Dashboard UI Requirements

### Navigation (Left Sidebar)
- Overview
- Leads
- Meetings
- Playbook / Settings

### Overview Page

Show key metrics:
- New leads today
- Contacted count
- Qualified count
- Meetings booked
- Conversion funnel (simple counts)

**Demo Controls:**
- "Simulate New Lead"
- "Simulate 5 Leads"
- "Reset Demo Data"

### Leads Page

**Table Columns:**
- Name, Status, Score, Last Activity, Next Step, Assigned

**Filters:**
- By status, Search by name/email

### Lead Detail Page

Sections include:
1. Lead profile (name/email/notes)
2. Qualification fields (budget/timeline/goal)
3. Status + score badge
4. Conversation timeline (chat style)
5. Bot actions log (audit)

**Demo Control Buttons:**
- Simulate Lead Reply options (Interested, Ask Price, Not Interested)
- Simulate Answer (Budget + Timeline)
- Simulate No Response (trigger reminder)
- Simulate Meeting Booked
- Mark Won / Lost / Escalate to Human

### Meetings Page

List shows: lead name, scheduled time (mock), status (booked/completed/no-show), notes

### Playbook / Settings Page
- Brand name, Offer summary
- Tone style (Friendly / Professional / Luxury)
- Booking link (text)
- Bot mode (Autopilot vs Approval required) - mock toggle

---

## Success Criteria

This mock is considered successful if:
1. A non-technical client can understand the product in under 3 minutes
2. The flow feels "automatic" and "smart" even without real integrations
3. You can sell the vision + collect deposits for batch 1

### Demo Script (What YOU Will Show):

1. "Here's the Leads dashboard. When someone submits your landing page..."
2. Click Simulate New Lead
3. "KFY bot instantly replies and starts the conversation."
4. Open lead -> show timeline
5. Click Simulate Lead Reply
6. "Bot qualifies them automatically."
7. Click Simulate Answer
8. "Qualified leads get your booking link."
9. Click Simulate Meeting Booked
10. "Now you only show up to meetings. Everything is tracked here."

---

## Next Steps

### After Mock Validation (Build MVP v1 Real):
- Real lead capture webhook from landing page
- Real email send/receive
- Real LLM brain
- Real follow-up scheduler
- WhatsApp v2 (official opt-in)

### Tech Stack Recommendation (Fastest Mock):
- Next.js (frontend + API routes) or React + simple backend
- Local JSON store or SQLite for demo
- No auth required for internal demo OR simple password gate
- State machine in code for bot flow

### Non-Functional Requirements (Demo Quality):
- Must be responsive (desktop first)
- No broken states
- Always consistent status changes
- Fast interactions (<300ms transitions)

---

**KidForYou (KFY)**  
Audience Monetization Autopilot

MVP Mock Product Specification

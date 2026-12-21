<div align="center">

# *BorrowBoard*

**The campus lending ledger: who has what, and when it's due back.**

Built by **Team ByteBenders** for **TeknoFest Pakistan 4.0 · TechXAI 2026 · Vibe Coding**

[Live Demo](#-live-demo) · [Run Locally](#-run-locally) · [Features](#-features) · [Judge Test Script](#-judge-test-script) · [AI Usage](#-how-we-used-ai)

</div>

---

## 📌 Overview

| | |
|---|---|
| **Problem** | Things get lent out on campus and never come back. Nobody remembers who has the calculator, the lab coat or the charger, or when they promised to return it. |
| **Solution** | BorrowBoard is a shared board where students list items they can lend, others request them, owners approve, and everyone can see what is out, who has it, and when it is due. Overdue items are flagged automatically. |
| **Core loop** | **List → Request → Approve → Lent out → Return**, with **Overdue** tracking at the centre |
| **Users** | No login. A **"switch user"** control lets one person act as owner and borrower. New people can be added live. |
| **Data** | Saved in the browser (localStorage), so it **persists after a refresh** |

---

## 🌐 Live Demo

| Resource | Link |
|---|---|
| **Live app** | `https://borrowboardbybytebenders.netlify.app/` ← *replace after deploy* |
| **Source code** | `https://github.com/<your-username>/borrowboard` |
| **AI log** | [AI_LOG.md](AI_LOG.md) |

> Tip for judges: the app opens with demo data (5 people, 12 items, including one overdue loan and pending requests). Use **Settings → Reset demo data** for a clean start.

---

## 🚀 Run Locally

Requires **Node.js 18+**.

| Step | Command | What it does |
|---|---|---|
| 1 | `npm install` | Installs dependencies |
| 2 | `npm run dev` | Starts the app at `http://localhost:5173` |
| 3 | `npm run test` | *(optional)* Runs the unit tests |

Production build: `npm run build` creates the `dist/` folder, which is deployed to Netlify.

---

## ✨ Features

### Core requirements

| # | Requirement | How BorrowBoard does it |
|---|---|---|
| 1 | **List an item** | Add an item with a name, category, owner, description and condition. Only the owner can edit or delete it. |
| 2 | **Browse & search** | Live search by name, category chips and an **"Available now"** toggle. Filters stay in the URL. |
| 3 | **Request an item** | The borrower picks a **return date** (past dates allowed for testing) with quick chips: Tomorrow / 3 days / 1 week. |
| 4 | **Approve / Decline** | The owner reviews requests in the **Inbox**. Approving marks the item **Lent out** and auto-declines all other pending requests. |
| 5 | **Return tracking** | The owner marks the item **Returned** and it is available again. Late loans are flagged **Overdue**. |
| 6 | **My Stuff** | Tabs for **Lent out · Borrowed · Overdue · My items · My requests**, with counts, plus a Past loans history. |
| 7 | **Multiple users** | An **"Acting as"** switcher in the top bar, plus **"Add person"**. |

### Extras

| Feature | Description |
|---|---|
| **Lend directly** | The owner can lend an item to someone in one step without waiting for a request |
| **Item history** | A timeline on every item: requested, approved, returned, edited |
| **Smart next-step hints** | Every toast says what happens next, e.g. *"Request sent to Ayesha. Switch to Ayesha to approve."* |
| **Multi-tab sync** | Two open tabs stay in sync automatically |
| **Safe storage** | Corrupt or old saved data falls back to demo data instead of crashing |
| **Responsive** | Works on desktop and on mobile down to 360px, with a bottom tab bar |
| *Stretch: add as built* | *Trust score · Due-soon Nudge (WhatsApp) · Waitlist · Campus stats* |

---

## 🏷️ Item Status

Status is **never stored**. It is **calculated** from the requests every time the screen renders, so it can't go out of sync.

| Status | Meaning | Shown as |
|---|---|---|
| 🟢 **Available** | No active loan | Sage stamp |
| 🟡 **Requested** | Someone has a pending request (others can still request) | Ochre stamp · "1 pending" |
| 🟤 **Lent out** | An approved loan, not yet returned | Cocoa stamp · "Due 24 Dec" |
| 🔴 **Overdue** | Lent out **and** the return date is before today | Brick stamp · "3 days late" |
| ⚪ **Returned** | The loan was closed by the owner | Slate label · "Returned today" |

### The overdue rule

> A lent item whose return date is **before today** and which is **not marked Returned** is **Overdue**.

```ts
isOverdue = request.status === 'approved' && request.dueDate < todayLocalISO()
```

| Case | Result |
|---|---|
| Due yesterday, not returned | **Overdue** |
| Due **today** | Not overdue, shown as **"Due today"** |
| Due tomorrow | Lent out |
| Past date but returned | Returned (not overdue) |

> **Timezone fix:** `today` is built from the **local** date. Using `toISOString()` would give a UTC date and show the wrong day in Pakistan (UTC+5). A unit test checks this.

---

## 🛡️ Rules & Edge Cases

| Situation | What happens |
|---|---|
| Requesting an item that is already lent out | **Blocked.** No Request button, and the store rejects it as well |
| Owner requesting their own item | Blocked |
| Sending the same request twice | Blocked, and the card shows **"Cancel request"** |
| Approving when the item is already lent | Rejected. Approving also auto-declines the other requests |
| Deleting an item that is lent out | A confirm dialog appears, then the loan and its history are removed |
| Refreshing on any page (e.g. `/item/123`) | Works, thanks to `public/_redirects` |
| Opening a deleted item's link | A friendly **"This item was removed"** page |
| Adding a person with an existing name | Rejected with a friendly message |

---

## ✅ Judge Test Script

All 10 steps verified in a fresh incognito window with brand-new names.

| # | Action | Expected | Result |
|---|---|---|---|
| 1 | As User A, add "Test Calculator" | Appears in the list | ✅ |
| 2 | Search "calc" + filter by category | Found; hidden when the filter doesn't match | ✅ |
| 3 | As User B, request it with a future date | Shows as **Pending** | ✅ |
| 4 | As User A, approve | Item shows **Lent out** | ✅ |
| 5 | As User C, try to request it | **Blocked** / marked unavailable | ✅ |
| 6 | Check User B's My Stuff | Item under **Borrowed** | ✅ |
| 7 | As User A, add a 2nd item and lend it to B with a **past** date | **Overdue** for both A and B | ✅ |
| 8 | As User A, mark the first item Returned | Available again; leaves B's Borrowed | ✅ |
| 9 | Edit, then delete an item | Saved; gone after a refresh | ✅ |
| 10 | Refresh the page | Data persists | ✅ |

> These steps are also covered by automated tests (`npm run test`).

---

## 🧱 Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Framework | **React + TypeScript (strict)** | Type-safe UI, no `any` |
| Build tool | **Vite** | Fast dev server and static build |
| Styling | **Tailwind CSS** + CSS variables | A consistent design-token system |
| State | **Zustand** + `persist` | Simple global store saved to localStorage |
| Routing | **React Router** | Pages for Board, My Stuff, Inbox and Item Detail |
| Dates | **date-fns** | Reliable local-date maths |
| Icons | **lucide-react** | Clean line icons |
| Testing | **Vitest** | Unit tests for every business rule |
| Hosting | **Netlify** | Static hosting with SPA redirects |

---

## 🏗️ Architecture

```
 UI (pages + components)
        │  reads state / calls actions
        ▼
 Zustand store (useBoard) ──persist──► localStorage  "borrowboard:v1"
        │  every action runs a guard first
        ▼
 Domain layer (pure functions, fully tested)
   rules.ts        → status, overdue, guards, filters
   transitions.ts  → request / approve / lend / return / delete
   dates.ts        → local-date helpers
```

**Key idea:** every business rule is a **pure function**, written once and used in two places. The **store** uses it to reject invalid actions, and the **UI** uses it to hide or disable buttons, so the two can never disagree.

### Folder structure

| Path | Purpose |
|---|---|
| `src/domain/` | Types, rules, transitions, plus unit tests |
| `src/store/` | Zustand store and seed (demo) data |
| `src/lib/` | Date and formatting helpers |
| `src/components/` | UI primitives (Button, Sheet, Toast, StatusStamp…) and ItemCard |
| `src/pages/` | Board, MyStuff, Inbox, ItemDetail, Campus, NotFound |
| `public/_redirects` | Netlify SPA fallback |
| `AI_LOG.md` | How we directed the AI, phase by phase |

### Data model

| Entity | Key fields |
|---|---|
| **User** | `id`, `name`, `dept`, `hue` (avatar colour) |
| **Item** | `id`, `name`, `category`, `ownerId`, `description`, `condition` |
| **BorrowRequest** | `id`, `itemId`, `borrowerId`, `ownerId`, `dueDate`, `status` (pending / approved / declined / cancelled / returned) |
| **ActivityEvent** | `id`, `itemId`, `actorId`, `type`, `text`, `at` |

A **loan** is simply a request with `status = approved`.

---

## 🎨 Design: "Campus Ledger"

A soft, warm, paper-like look inspired by **library borrowing cards**, deliberately **not** a generic AI dashboard.

| Element | Choice |
|---|---|
| Palette | Oat paper `#F5EFE6` · card `#FBF8F3` · ink `#2E2723` · clay accent `#B0664A` |
| Status colours | Sage · Ochre · Cocoa · Brick · Slate, always shown as **colour + icon + text** |
| Fonts | **Instrument Serif** (headings) · **Figtree** (UI) · **IBM Plex Mono** (dates) |
| Signature | Rubber-**stamp** status labels, ticket-stub item cards |
| Avoided | Gradients, glassmorphism, neon, emoji in the UI |
| Accessibility | WCAG AA contrast, 44px tap targets, keyboard-friendly dialogs, visible focus ring |

---

## 🤖 How We Used AI

We used **Claude Code** with a deliberate, phase-by-phase strategy. The full details are in [AI_LOG.md](AI_LOG.md).

| Phase | What we asked the AI | What we reviewed or fixed |
|---|---|---|
| 0 · Plan | A written spec (`CLAUDE.md`), then a plan before any code | Approved 10 design decisions (e.g. "Available now" includes requested items) |
| 1 · Foundation | Data model, rules, store and tests first | Caught the **UTC date bug**, the `crypto.randomUUID` crash on http, and lost TypeScript types |
| 2 · Core UI | The full lending loop UI | Ran the judge script by hand and fixed failures |
| 3 · Ship | Hardening and deployment | Verified on the live link in incognito |
| 4 · Extras | Stretch features, one at a time | Each feature tested before moving on |

**Our principle:** get the core loop working and tested first, then add extras. We never shipped AI output without reading it.

---

## 🔮 What We'd Build Next

| Idea | Why |
|---|---|
| Real accounts + cloud database (Supabase) | Share one board across a whole campus |
| Push / email reminders | Nudge borrowers before the due date |
| Item photos | Easier to recognise items |
| QR code on each item | Scan to request or return |

---

## 👥 Team ByteBenders

| Name | Role |
|---|---|
| *Member 1* | *e.g. Development & AI direction* |
| *Member 2* | *e.g. Testing, design review & demo* |

<div align="center">

Made with care for **TeknoFest Pakistan 4.0** · Tech Battalion Society · NHU

</div>

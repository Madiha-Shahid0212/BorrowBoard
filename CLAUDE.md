# CLAUDE.md — BorrowBoard by Team ByteBenders

> Project memory for Claude Code. Read this fully before every task. It is the single source of truth for
> scope, data rules, design system and quality bar. If a request conflicts with this file, ask before acting.

## 0. Context

- Event: TechXAI 2026 · TeknoFest Pakistan 4.0 — **BorrowBoard Vibe Coding** (3 hours, teams of 1–2).
- Team: **ByteBenders**.
- Problem: things get lent out on campus and never come back. Build **BorrowBoard**: students list items they
  can lend, others request them, and everyone can see what is out, who has it, and when it is due.
- Judging (100): Functionality 25 · Problem Solving 15 · User Flow 15 · UI/UX 15 · AI Use 10 · Creativity 10 ·
  Presentation 10. Tie-break: Functionality, then Problem Solving.
- **Hard-coding check:** judges add their OWN users and items live. If the core flow fails on fresh data,
  Functionality is capped at 50%. Everything must run on real state. No scripted or fake flows.

## 1. Non-negotiable priorities (in this order)

1. The full lending loop works end to end on fresh data: **list → request → approve → lent → return**, plus
   **overdue**. Nothing else gets built until this passes the judge script (Section 7).
2. State is real and persists after a refresh (localStorage).
3. An item's status is obvious everywhere: Available · Requested · Lent out · Overdue · Returned.
4. Zero crashes and zero console errors. No dead ends: every screen says what happens next.
5. After that: polish, then stretch features.

Never break a working core feature to add a stretch feature. Commit after every phase so we can roll back.

## 2. Tech stack (fixed — do not swap without asking)

- **Vite + React 18 + TypeScript (strict)**
- **Tailwind CSS** with design tokens as CSS variables (Section 5)
- **Zustand** with `persist` middleware → localStorage key `borrowboard:v1` (include `version` + `migrate`)
- **React Router** (BrowserRouter) + `public/_redirects` file containing `/*  /index.html  200` so refreshing any route never 404s on Netlify
- **lucide-react** for icons (line icons only)
- **date-fns** for date maths
- **Vitest** for unit tests of the domain logic
- No backend. No auth. Deploy target: **Netlify Drop** (drag the `dist` folder to app.netlify.com/drop — no CLI).
- Run instructions must be ≤ 3 commands: `npm install` → `npm run dev` (→ `npm run build`).

## 3. Folder structure

```
src/
  domain/        types.ts, rules.ts (pure functions: status, overdue, guards), rules.test.ts
  store/         useBoard.ts (Zustand store + actions), seed.ts
  lib/           dates.ts (local-date helpers), format.ts
  components/    ui/ (Button, Badge/Stamp, Card, Sheet/Dialog, Input, Select, Toast, EmptyState, Avatar)
                 ItemCard.tsx, StatusStamp.tsx, UserSwitcher.tsx, RequestSheet.tsx, ItemForm.tsx, ...
  pages/         Board.tsx, ItemDetail.tsx, MyStuff.tsx, Inbox.tsx, Campus.tsx (stats), NotFound.tsx
  App.tsx, main.tsx, index.css
public/_redirects  SPA fallback for Netlify
AI_LOG.md        running log of how AI was directed (Section 9)
README.md        run steps, features, architecture, AI usage, test script results
```

## 4. Domain model and rules (implement EXACTLY)

### Types

```ts
type ID = string;                 // crypto.randomUUID()
type ISODate = string;            // 'YYYY-MM-DD' — LOCAL calendar date, never a UTC timestamp

interface User { id: ID; name: string; dept?: string; hue: number; createdAt: string }

type Category = 'Books' | 'Electronics' | 'Lab Gear' | 'Stationery' | 'Sports' | 'Everyday';

interface Item {
  id: ID; name: string; category: Category; ownerId: ID;
  description?: string; condition?: 'New' | 'Good' | 'Used';
  createdAt: string; updatedAt: string;
}

type RequestStatus = 'pending' | 'approved' | 'declined' | 'cancelled' | 'returned';

interface BorrowRequest {
  id: ID; itemId: ID; borrowerId: ID; ownerId: ID;
  dueDate: ISODate; note?: string; status: RequestStatus;
  createdAt: string; decidedAt?: string; returnedAt?: string;
  declineReason?: string;
}

interface WaitlistEntry { id: ID; itemId: ID; userId: ID; createdAt: string }   // stretch
interface ActivityEvent { id: ID; itemId: ID; actorId: ID; type: string; text: string; at: string }
```

A **loan** is a request with `status === 'approved'`. Item status is **always derived**, never stored.

### Derived item status

```
activeLoan = request for item with status 'approved'
if activeLoan and isOverdue(activeLoan, today) → 'overdue'
else if activeLoan                             → 'lent'
else if any pending request for item           → 'requested'   (still requestable by others)
else                                           → 'available'
```
`'returned'` is shown as a history/recency label ("Available · returned today") and in timelines.

### The overdue rule (from the official guide — implement exactly this, nothing else)

> A lent item whose return date is **before today** and which is **not marked Returned** is **Overdue**.

```ts
isOverdue(req, today) = req.status === 'approved' && req.dueDate < today   // ISO string comparison
```
- Due **today** is NOT overdue. Show it as "Due today".
- `today` must come from `todayLocalISO()` built from `getFullYear/getMonth/getDate`.
  **Never use `new Date().toISOString().slice(0,10)`** — that is UTC and shifts the date in Pakistan (UTC+5).
- Overdue is computed on render, so it works for loans created with a past date immediately.

### Guards (enforce in the store AND reflect in the UI)

- `requestItem`: reject if item is lent/overdue, if requester is the owner, or if requester already has a
  pending request for this item. Past due dates **must be allowed** — the date input has **no `min`**.
- `approveRequest`: only the owner can approve; reject if item already has an active loan. On approve,
  auto-decline every other pending request for that item with reason "Lent to {name}".
- `declineRequest`: owner only. `cancelRequest`: borrower only, pending only.
- `markReturned`: owner only. Sets status `returned` + `returnedAt`. Item becomes available. It leaves the
  borrower's "Borrowed" list and goes to history.
- `lendDirectly(itemId, borrowerId, dueDate)`: owner shortcut that creates an already-approved request
  (same guards). Lets the owner lend to a friend in one step; past dates allowed.
- `editItem` / `deleteItem`: owner only. Deleting a lent item requires a confirm dialog that says the loan
  will be closed; cascade-delete its requests and waitlist entries.
- `addUser(name)`: anyone can add a user from the switcher (judges will add their own users).
- Guard failures show a clear toast and never throw uncaught errors.

### Permissions in the UI

Act as the current user (switcher). Owner-only actions are hidden for non-owners. A user never sees a
"Request" button on their own item or on a lent item — instead a disabled stamp "Lent out · due 24 Dec".

## 5. Design system — "Campus Ledger" (soft, warm, nude, human-made)

Concept: the app feels like a **library borrowing card and a paper ledger**, not a generic AI dashboard.
Items are cards; status is shown as an ink **stamp**; dates are typeset in mono like a ledger.

### Hard "do not" list (these make it look AI-generated)
No purple/indigo/blue gradients. No glassmorphism or blur panels. No neon. No emoji in UI. No sparkle/magic
icons. No giant blurry hero blobs. No drop shadows on everything. No rounded-3xl pills everywhere.
No "Welcome to your dashboard 🚀" copy. No lorem ipsum.

### Color tokens (CSS variables in `index.css`, mapped in `tailwind.config`)

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#F5EFE6` | app background (oat linen) |
| `--card` | `#FBF8F3` | cards, sheets |
| `--sand` | `#EDE4D8` | subtle fills, hover, table stripes |
| `--line` | `#E2D7C9` | 1px hairline borders |
| `--ink` | `#2E2723` | primary text |
| `--ink-soft` | `#6E625A` | secondary text |
| `--ink-faint` | `#9C9087` | placeholders, meta |
| `--clay` | `#B0664A` | primary accent (buttons, links, focus ring) |
| `--clay-deep` | `#8E4E37` | primary hover / pressed |
| `--blush` | `#E9D3C6` | accent tint backgrounds |

Status colors (always **color + icon + text label**, never color alone; text meets WCAG AA on its tint):

| Status | Text | Tint bg | Icon |
|---|---|---|---|
| Available | `#4C6848` sage | `#E5ECDF` | `CircleCheck` |
| Requested | `#86621F` ochre | `#F3E7CE` | `Hourglass` |
| Lent out | `#6A4C3B` cocoa | `#EBDFD4` | `ArrowUpRight` |
| Overdue | `#8C3523` brick | `#F4DCD3` | `AlertCircle` (+ "3 days late") |
| Returned | `#4E5864` slate | `#E4E7EA` | `CornerDownLeft` |
| Declined | `#6E625A` | `#EDE4D8` | `X` |

### Typography (Google Fonts, `display=swap`)
- Display / headings: **Instrument Serif** (brand wordmark in italic: *BorrowBoard*)
- UI / body: **Figtree** 400/500/600
- Dates, due stamps, counts: **IBM Plex Mono** 500
- Scale: 13 / 14 / 16 / 20 / 28 / 40. Body 15–16px. Line-height 1.5.

### Shape, space, depth
- Radius: 8px inputs/buttons, 12px cards. 1px `--line` borders. One soft shadow only for sheets/dialogs:
  `0 8px 24px -12px rgba(46,39,35,.18)`.
- 4px spacing grid. Generous whitespace. Max content width 1200px.
- Optional: very subtle paper grain (inline SVG noise at 3–4% opacity) on `--paper`. Keep it light.
- Motion: 150–200ms ease-out on hover/press; sheet slide-up 220ms. Respect `prefers-reduced-motion`.

### Signature components
- **StatusStamp**: slightly rotated (-2deg) uppercase label with 1.5px border in the status color, mono
  font, like a rubber stamp: `LENT · DUE 24 DEC`, `OVERDUE · 3 DAYS`. Used on cards and detail page.
- **ItemCard** ("borrow card"): category icon in a soft square, name (serif 20px), owner avatar + name,
  StatusStamp, and ONE contextual primary action (Request / Cancel request / Approve 2 / Mark returned /
  Edit). A dashed perforation line separates the body from the action row, like a ticket stub.
- **Avatar**: initials on a soft tint generated from `user.hue` (muted, low saturation).
- **Acting-as bar**: top bar always shows "Acting as **Bilal**" with a one-click switcher dropdown
  listing all users + "Add person".

### Layout
- Desktop: top bar (wordmark · search · acting-as switcher) + left nav: Board, My Stuff, Inbox (badge
  count of pending requests to approve), Campus.
- Mobile (≤ 768px): same top bar, bottom tab bar with labels, sheets slide up from bottom, 44px min tap
  targets. Test at 360px wide.
- Every list has a designed **empty state** (line icon + one friendly sentence + an action button).

### Microcopy tone
Friendly, short, campus-real, never shaming. Light Roman Urdu touches are welcome but keep meaning clear:
- Empty borrowed list: "Nothing borrowed right now. Need a calculator before the quiz? Browse the board."
- Overdue (to borrower): "This was due 3 days ago. A quick return keeps your trust score healthy."
- After request: "Request sent to Ayesha. She'll see it in her Inbox." + helper "Switch to Ayesha to approve."
- Request sheet helper under date: "Past dates are allowed — the loan will show as overdue once approved."

## 6. Features

### Core (must pass the judge script)
1. **List an item**: name, category, owner (= current user, changeable in the form), optional description
   and condition. Owner can edit and delete.
2. **Browse & search**: grid of all items, search by name (case-insensitive substring, live), category
   filter chips, "Available now" toggle, result count, clear-filters button. Filters live in the URL query.
3. **Request**: sheet with due-date input (no min), quick chips (Tomorrow · 3 days · 1 week), optional note.
4. **Approve / Decline**: owner's Inbox lists pending requests with borrower, due date and note. Approving
   marks the item Lent out and blocks everyone else.
5. **Return tracking**: owner marks Returned → item Available again. Overdue loans are clearly flagged on
   the card, the detail page, My Stuff and Inbox.
6. **My Stuff**: tabs **Lent out** · **Borrowed** · **Overdue** · **My items** · **My requests** — each with counts.
   Overdue shows for BOTH owner and borrower.
7. **Multiple users**: switcher in the top bar + add new person. No login.
8. **Item detail page**: big stamp, owner, current borrower and due date, request history timeline.
9. **Persistence**: localStorage; "Reset demo data" in a small settings menu (with confirm).
10. **Seed data** (relative to today at first load, so an overdue item always exists):
    Users: Ayesha Khan, Bilal Ahmed, Hamza Raza, Zainab Ali, Usman Tariq.
    ~12 items such as: Casio fx-991ES Plus, Lab coat (M), Arduino Uno starter kit, "Clean Code" (book),
    Umbrella, 20,000 mAh power bank, HDMI cable 2 m, Engineering drawing set, Cricket bat, Extension board,
    Scientific notebook pack, Badminton racket. Include: 1 overdue loan, 2 active loans, 2 pending requests,
    a few returned history entries. Avoid naming any seed item "Test Calculator".

### Stretch (only after Phase 3 passes) — quality over quantity
- **Trust score** per user, derived: on-time returns vs late returns, shown as a small ledger badge on
  avatars in Inbox so the owner can decide on requests. Explainable formula in README.
- **Due-soon reminders**: banner on My Stuff for loans due within 2 days; owner can **Nudge** — opens a
  polite pre-written message with "Copy" and "Send on WhatsApp" (`https://wa.me/?text=` link, no number).
- **Waitlist**: on lent items show "Lent out · Join waitlist" (clearly NOT a request). When returned,
  the first person on the waitlist sees "Your turn — request now" in their Inbox.
- **Campus board** page: most borrowed, most overdue (by days), items out right now, overdue count.
  Simple CSS bar rows in the design palette, no chart library.

## 7. Judge test script (must pass every step in a fresh incognito window with new names)

| # | Action | Expected |
|---|---|---|
| 1 | As User A add "Test Calculator" | Appears in list |
| 2 | Search "calc", filter by its category | Found; hidden when filter doesn't match |
| 3 | Switch to User B, request it with future date | Request shows Pending |
| 4 | Switch to User A, approve | Item shows Lent out |
| 5 | Switch to User C, try to request same item | Blocked / marked unavailable |
| 6 | Check User B's My Stuff | Item under Borrowed |
| 7 | As User A add 2nd item, lend to B with PAST date | Flagged Overdue on My Stuff for A and B |
| 8 | As User A mark first item Returned | Available again, leaves B's Borrowed |
| 9 | Edit then delete an item | Changes saved; gone after refresh |
| 10 | Refresh page | Data persists |

Most teams lose marks at steps 5, 7 and 9. Treat them as critical.

## 8. Code quality bar

- TypeScript strict, no `any`. Pure domain functions in `domain/rules.ts` with Vitest tests covering:
  overdue (past/today/future/returned), derived status, double-booking guard, owner-can't-request,
  approve auto-declines others, return frees item, local-date helper.
- Accessible: semantic HTML, labelled inputs, visible focus ring (`--clay`), keyboard-operable dialogs
  (Esc closes, focus trapped), `aria-live` toasts.
- No console errors or React key warnings. `npm run build` and `npm run test` must pass before every commit.
- Small focused components. No dead code, no commented-out blocks.

## 9. AI Use logging (10 marks — keep it honest)

After every phase, append to `AI_LOG.md`:
```
## Phase N — <title> (hh:mm)
Prompt intent: what we asked Claude to build and why in this order
What Claude produced: files/features
What we reviewed / changed / rejected and why
Bugs caught: e.g. UTC date bug, double-booking race, min-date on input
```
Be specific and truthful. This file is shown to judges.

## 10. Working agreement for Claude Code

- Start each phase with a short plan (todo list), then implement, then verify (`npm run build`,
  `npm run test`), then summarise what changed and what to manually check, then `git commit`.
- Ask before adding dependencies not listed in Section 2.
- When unsure about a requirement, choose the behaviour that matches the judge script and say so.

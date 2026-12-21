# AI Use Log — BorrowBoard (Team ByteBenders)

How we directed the AI (Claude Code, Opus 5.5), what it produced, and what we checked or changed.
Times are local (PKT) on build day.

---

## Phase 0 — Spec and plan (10:57)

**Prompt intent:** Before any code, we wrote `CLAUDE.md` as the single source of truth: scope, the exact
domain model, the official overdue rule, design system and the judge's 10-step test script. We then asked
Claude to read it in full and produce a plan *without writing code*: restate the requirements, map every
judge step to a store action, component and page, list edge cases, and flag anything ambiguous.
We did this first because the hard-coding check caps Functionality at 50% if the core loop fails on fresh
data, so the data model and guards had to be settled before any UI.

**What Claude produced:** A plan with a step → action → component → page table, an edge-case table, a
3-phase build order with checkpoints, and 10 flagged ambiguities with recommendations. Claude also read the
official participant guide PDF and confirmed it agrees with `CLAUDE.md`.

**What we reviewed / changed / rejected and why:** We approved the plan, including all 10 recommendations:
- Owners get a one-step **"Lend to…"** action (makes judge step 7 two clicks).
- "Available now" includes *requested* items (they can still be requested).
- Stamps say `REQUESTED`, request rows say **Pending** (matches the judge's wording).
- The owner field is locked while a request is open.
- Re-requesting is allowed after a decline.
- Duplicate person names are rejected.
- Search covers names only.
- The seed is generated relative to today.
- A `useToday()` hook handles midnight rollover.
- Cross-tab sync.

We added two constraints of our own: never overwrite `CLAUDE.md` or the PDF when scaffolding, and Claude
must not run git — we commit ourselves via GitHub Desktop at each checkpoint.

**Bugs caught at planning time:**
- `new Date().toISOString()` gives a UTC date, which is wrong before 05:00 in Pakistan.
- `new Date('YYYY-MM-DD')` parses as UTC.
- A `min` on the date input would block the judge's past-date overdue test.
- Changing an item's owner while it has requests would leave those requests pointing at the old owner.

---

## Phase 1 — Foundation: domain, store, tests (11:08 – 11:20)

**Prompt intent:** Build only the layer the judge script depends on: types, pure rules, the store with
persistence, seed data and unit tests, with no UI yet. If the rules are right and tested, the UI just
renders them.

**What Claude produced:**
- **Scaffold.** Vite + React 18 + TypeScript strict + Tailwind 3 + Zustand + React Router 6 +
  lucide-react + date-fns + Vitest. Claude hand-wrote it instead of running `create-vite`, so existing
  files could not be touched.
- **Static files.** `.gitignore` (node_modules, dist) and `public/_redirects` (SPA fallback for Netlify).
- **Styles.** Design tokens as CSS variables in `src/index.css`, mapped in `tailwind.config.js`. Fonts,
  paper grain, a `--clay` focus ring and reduced-motion support.
- **`src/lib/dates.ts`.** Local-date helpers (`todayLocalISO` built from `getFullYear/getMonth/getDate`)
  and `parseISO` for date-only strings.
- **`src/domain/types.ts`.** The exact model from CLAUDE.md §4, plus an injected `Ctx` (clock + ID
  generator).
- **`src/domain/rules.ts`.** Pure functions: `isOverdue`, `daysLate`, `deriveItemStatus`, every guard
  (`canRequest`, `canApprove`, `canDecline`, `canCancel`, `canMarkReturned`, `canLendDirectly`,
  `canEditItem`, `canDeleteItem`), validation, and `filterItems`. Each guard returns
  `{ok:false, reason}` instead of throwing.
- **`src/domain/transitions.ts`.** Not in the original folder plan; Claude proposed it and we kept it. Every
  action is a pure `(data, input, actor, ctx) → new data | reason` function that runs its guard first.
  This makes approve's auto-decline, cascade delete and lend-directly unit-testable without a browser.
- **`src/store/useBoard.ts`.**
  - A thin Zustand store; the acting user comes from the store, never from the UI.
  - `persist` to `borrowboard:v1` with `version` + `migrate`.
  - A `merge` that rejects corrupt storage and falls back to the seed.
  - A fallback if the acting user no longer exists.
  - Cross-tab sync that adopts another tab's data but keeps this tab's acting user.
- **`src/store/seed.ts`.** Demo data built by **replaying real transitions** relative to today: 5 users,
  12 items, 1 overdue loan, 2 active loans, 2 pending requests, 3 returned (one late) and 1 declined.
  Because it goes through the guards, the seed can never be in an impossible state.
- **Tests.** 27 Vitest tests in `rules.test.ts` and `transitions.test.ts`, run with **`TZ=Asia/Karachi`**
  so the UTC bug would actually fail a test:
  - overdue past / today / future / returned
  - derived status
  - double-booking (judge step 5)
  - owner can't request
  - approve auto-declines others
  - return frees the item
  - lend with a past date → overdue (step 7)
  - cascade delete (step 9)
  - search + filter (step 2)
  - the seed's invariants
- **Placeholder `App.tsx`.** Only proves the store and tokens load; Phase 2 replaces it.

**What we reviewed / changed / rejected and why:**
- Kept `transitions.ts` as a separate file. The spec only listed `rules.ts`, but pure transitions let us
  test the whole judge loop in about 3 seconds.
- Seed by replaying transitions instead of hand-written JSON. Hand-written seed data drifts out of sync
  with the rules.
- *(Team: add your own review notes here after reading the diff.)*

**Bugs caught:**
- **UTC date bug, proven by a test.** At 02:30 in Karachi, `toISOString().slice(0,10)` returns
  *yesterday*. The test asserts both the bug and that `todayLocalISO` avoids it.
- **`crypto.randomUUID` is missing on plain-http pages** (e.g. testing on a phone via
  `http://192.168.x.x`). Added a `getRandomValues` fallback so creating anything can't crash there.
- **Cross-tab ping-pong.** A naive `storage` listener makes two tabs rewrite each other forever (each
  writes its own acting user). Fixed by skipping updates whose data is unchanged.
- **Zustand type inference.** `persist` inferred the store type from `partialize`, so every action
  parameter became `any` under strict mode. `tsc` caught it and the fix was explicit generics
  `persist<BoardState, [], [], Persisted>`. This is why `npm run build` runs `tsc` before `vite build`.
- **Seed drift.** The seed is generated from today's date, so the demo always contains an overdue item.

**Checkpoint:** `npm run test` passed 27/27, and `npm run build` passed (tsc strict + vite, 178 kB JS /
57 kB gzip).

---

## Phase 2 — Core UI on top of the store (11:22 – 11:45)

**Prompt intent:** Build the whole lending loop as screens, in an order that kept the app runnable after
each step:
1. App shell
2. UI primitives
3. Board
4. Card actions
5. Request and Lend sheets
6. Inbox
7. My Stuff
8. Item detail
9. Settings and NotFound
10. Empty states everywhere

We required the Campus Ledger design rules from CLAUDE.md §5 (no gradients, no emoji, no glassmorphism),
and every toast had to point to the next step. Then Claude had to *run the judge script itself* in a
fresh browser and report pass/fail per step.

**What Claude produced:**
- **Shell.** Top bar with the italic serif wordmark, search kept in the URL, an "Acting as" switcher (with
  "Add person", which switches to the new person straight away) and a settings menu with "Reset demo
  data". Left nav on desktop and a bottom tab bar on mobile, with an Inbox badge.
- **Primitives.** Button, IconButton, StatusStamp (rotated mono rubber stamp: colour + icon + text),
  Avatar (muted tint from `hue`), Card with a perforated ticket-stub divider, Field/Input/Select/Textarea
  with labels, `aria-describedby` and errors, EmptyState, and an `aria-live` Toaster.
- **Modal.** Bottom sheet on mobile and dialog on desktop, with a focus trap, Esc to close, focus
  restored on close, and a modal stack so only the top one reacts.
- **Board.** Borrow-card grid, live search, category chips, an "Available now" switch, a result count and
  Clear filters, all in the URL. "List an item" opens ItemForm, and the success toast offers **Lend it
  now**.
- **One contextual action per card:** "Lend to…" (+ Edit icon) for the owner, Request, Cancel request,
  a disabled "Lent out · due 24 Dec" for others, "Review N requests", or Mark returned.
- **RequestSheet and LendSheet.** Date input with **no `min`**, chips Tomorrow / 3 days / 1 week, and an
  inline warning when the date is in the past. After a request, the toast says "Request sent to Mehwish"
  with a **"Switch to Mehwish to approve"** action that switches user and opens the Inbox.
- **Inbox.** Overdue loans, "Waiting for you" (Approve / Decline with an optional reason) and "Your
  requests", labelled *Pending*.
- **My Stuff.** Five tabs with counts. With no tab in the URL it opens the first non-empty tab, so B lands
  on Borrowed and A on Overdue. Overdue shows "N days late" in brick, for owner and borrower alike.
  Returned loans sit in a collapsed **Past loans** section.
- **Item detail.** Big stamp, owner, borrower, due date, actions, pending requests with approve/decline,
  and a history timeline. Edit, and Delete with a confirm that warns when the item is lent. Unknown ids
  show "This item was removed".
- **Other pages.** NotFound, plus a placeholder Campus page that still offers a way back.
- **`src/domain/viewer.ts`.** `primaryFor()`, the card-action logic moved into a pure function so it is
  unit-tested.

**How the judge script was run:** Claude wrote a dependency-free Node script (in its scratch folder, not
the repo) that drives headless Chrome over the DevTools protocol:
- a **brand-new browser profile** each run
- names never used before: *Mehwish Qadir*, *Faraz Siddiqui*, *Noor Fatima*
- clicks and typing through the real UI, plus real page reloads
- every console error and warning collected
- screenshots at 1280px and 360px

It ran against both the dev server (React warnings show only in dev) and the production build. It also
checks deep-route refresh, the "item removed" state, the focus trap and Esc, the lent-item delete warning,
and horizontal overflow at 360px.

| Step | Result |
|---|---|
| 1 Add "Test Calculator" | PASS |
| 2 Search "calc" + category | PASS (shown in Electronics, hidden in Books) |
| 3 B requests, future date | PASS (Pending; date input has no `min`) |
| 4 A approves | PASS (stamp "Lent · due 24 Dec") |
| 5 C tries to request | PASS (no Request on card or detail; hidden under "Available now") |
| 6 B's Borrowed | PASS |
| 7 Lend to B with past date | PASS ("Overdue · 3 days"; Overdue tab for A and B) |
| 8 Mark returned | PASS ("Available · returned today"; gone from B's Borrowed) |
| 9 Edit, delete, refresh | PASS (rename persisted; deleted item stays gone) |
| 10 Refresh | PASS |
| Console errors/warnings | 0 (dev and prod) |

**What we reviewed / changed / rejected and why:**
- **Past loans collapsed by default.** Step 8 expects the item to leave B's Borrowed list. An open
  history list in the same tab could read as "still borrowed" to a judge skimming.
- **No pronouns in microcopy.** CLAUDE.md suggests "She'll see it in her Inbox", but users are typed in
  live and we can't know anyone's pronouns. Changed to "It's waiting in Mehwish's Inbox."
- **Smart default tab on My Stuff.** It opens the first tab that has something in it, which cuts a click
  from steps 6 and 7.
- *(Team: add your own review notes here.)*

**Bugs caught:**
- **React Router v7 future-flag warnings.** Only visible in dev, and found by the console collector.
  Fixed by opting in to `v7_startTransition` and `v7_relativeSplatPath`. Zero warnings now.
- **Stamps wrapped onto two lines** ("OVERDUE · 3 / DAYS"), then **overflowed narrow cards**. Both found
  in screenshots. Fixed with `whitespace-nowrap` and by moving the category label above the name.
- **Tailwind 3 can't apply opacity to CSS-variable colours** (`bg-ink/30`). The modal backdrop would have
  been invisible. Replaced with an explicit rgba.
- **Zustand v5 re-render trap.** A selector that returns a new array every time loops forever. All
  selectors return stored references or numbers, and derived lists are built with `useMemo`.
- **Duplicate DOM ids.** The desktop and mobile search boxes both had `id="board-search"`.
- **"3 days late" shown twice** on overdue rows (stamp + text). Removed the repeat.
- **Test artifact, not an app bug.** Focus restoration first "failed" because a programmatic `.click()`
  doesn't focus the button. The test now focuses first, as a real click does.

**Checkpoint:** `npm run test` passed 31/31 (4 new regression tests for the card action per viewer,
including step 5). `npm run build` passed (tsc strict + vite, 271 kB JS / 85 kB gzip). The judge script
passed all 10 steps plus 4 extra checks in both dev and production, with 0 console errors or warnings.

## Stretch — Due-soon reminders + Nudge (11:50)
- **Prompt intent:** A 15-minute, add-only task: no refactors, no style changes, reuse existing components. Claude added a pure `domain/reminders.ts` (loans due in ≤ 2 days or overdue, phrasing, nudge text) with 2 tests, and a `DueSoonBanner` at the top of My Stuff for both owner and borrower.
- **Nudge:** Owners get a Nudge sheet with an editable, friendly pre-written message (borrower, item, due date), plus Copy (clipboard, with a toast on failure) and Send on WhatsApp (`https://wa.me/?text=` + encoded message, no phone number).
- **Checks:** 33/33 tests and the build pass. The banner wasn't checked in a browser; we'll check it by hand.

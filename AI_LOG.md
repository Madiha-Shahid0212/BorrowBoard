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

# Test Record: Schedule, Events, Clubs, Peer Learning & Shared-Responsibility Rota

**Branch:** `feat/schedule-events-clubs`  
**Component:** `frontend/src/components/SpaceAndNoticeboardView.tsx`  
**API / Shared Data Source:** `GET /api/public/:centreSlug/space` (`backend/src/app.ts`) & `api/index.ts`

## 1. Shared Database Records Reused (No Duplicate Lists)

The views reuse the existing first-step database tables directly:

- `activities` — Stores `club`, `event`, `peer_learning`, and `activity` records with `title`, `description`, `schedule_text`, `event_date`, `location`, and `facilitator_team`.
- `rota_items` — Stores shared-responsibility duties with `task_title`, `area`, `schedule_label`, `assigned_team` (role/group), and `status`.
- `ideas` (`is_space_improvement = 1`) — Reused for the Before & After centre improvement section.

All demonstration entries seeded in `api/index.ts` are prefixed with `[Sample]` and clearly badged **`Simulated sample`** in the UI, accompanied by a **Simulated content notice** banner.

## 2. Walkthroughs Verified

| Walkthrough | Action | Expected Result | Status |
| --- | --- | --- | --- |
| All view | Open **Activities & Space** → **All** tab | Displays clubs, events, peer-learning sessions, rota summary, and space improvements | Verified via build & API test |
| Schedule view | Select **Schedule** tab | Lists weekly centre activities with dates/times/locations/teams plus scheduled shared-responsibility rota duties | Verified via build & API test |
| Events filter | Select **Events** tab | Shows only `event` items (`Community Open Afternoon`, `Intergenerational Board-Game Event`) with date badges | Verified via build & API test |
| Clubs filter | Select **Clubs** tab | Shows only `club` items (`Art & Mural Club`, `Reading & Story Circle`) with schedule, location, and facilitating team | Verified via build & API test |
| Peer Learning filter | Select **Peer Learning** tab | Shows only `peer_learning` sessions (`Peer Digital Skills Clinic`) | Verified via build & API test |
| Shared-Responsibility Rota | Select **Rota** tab | Displays duty area, timing, responsible group/role, status badge (`Completed` / `Shared Duty`), and `Simulated sample` badge | Verified via build & API test |
| API contract check | `npm test` (`backend/tests/api.test.ts`) | Verifies `/api/public/:centreSlug/space` returns `club`, `event`, `peer_learning`, `rota` (duty/area/timing/team), and `spaceImprovements` | Automated test added & passing |

## 3. Small-Phone Layout Checks (Mobile-First CSS)

Checked against `frontend/src/styles.css` and `SpaceAndNoticeboardView.tsx`:

- **Single-column stacking (`< 720px`):** `.grid-2` uses `grid-template-columns: 1fr` on narrow screens and switches to 2 columns at `@media (min-width: 720px)`.
- **Scrollable tab bar:** Filter tabs (`All`, `Schedule`, `Events`, `Clubs`, `Peer Learning`, `Rota`) use `overflowX: 'auto'`, `maxWidth: '100%'`, and `whiteSpace: 'nowrap'` so tabs remain accessible without horizontal page overflow on 360px–390px viewports.
- **Readable wrapping & contrast:** Activity/rota metadata uses `flexWrap: 'wrap'` and semantic badges (`badge-primary`, `badge-accent`) rather than colour alone.
- **Tap targets & accessibility:** Buttons inherit `.btn-sm` (`min-height: 36px`), `role="tablist"` / `role="tab"` / `aria-selected` are set on the filter bar, and the simulated notice uses `role="note"`.

## 4. Simulated Shared-Responsibility Rota Records (`api/index.ts`)

| Duty | Area | Timing | Responsible Role / Group | Status |
| --- | --- | --- | --- | --- |
| `[Sample]` Arrange chairs and welcome desk | Main Hall | Tue & Thu, 3:45 PM | Welcome & Setup Team | Shared Duty |
| `[Sample]` Clean brushes and store art supplies | Creative Room | Tuesdays, 5:30 PM | Art & Space Team | Completed |
| `[Sample]` Tidy reading corner bookshelf | East Window Corner | Fridays, 5:00 PM | Reading Club Team | Shared Duty |

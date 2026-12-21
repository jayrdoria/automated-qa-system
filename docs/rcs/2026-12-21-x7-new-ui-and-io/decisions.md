# X7 Casino on the new UI: three hosts, four columns

Date: 2026-12-21

## Context

X7 Casino moved all of its sites to a new UI. The old X7 checker was written for
x7casino2.com's previous DOM, so every X7 check failed and the X7 columns were
paused. The operator also wanted x7casino.com checked again, and x7casino.io
added.

The three hosts turned out to be one platform with one DOM. This change rewrites
the X7 checker once for the new UI and runs it as three sites:

| Column | Site id | Host |
|---|---|---|
| DE | `x7` | x7casino2.com |
| FR, IT | `x7com` | x7casino.com |
| FI | `x7io` | x7casino.io |

The same 6 checks as before run on every column (7 tests: login has a
bad-credentials variant). The specs did not change; only brand config, game
targets, columns and the schedule did.

## Decisions

### 1. One host per country, x7casino2.com kept for DE only

- **Decision:** DE checks x7casino2.com, FR and IT check x7casino.com, FI checks
  x7casino.io. The old FR and IT x7casino2.com columns are removed.
- **Why:** The operator still needs x7casino2.com covered, but checking every
  host from every country would add VPN runs for no extra signal. One host per
  country keeps the cycle short (9 columns, about 18 min of a 25-min interval).
- **Accepted cost:** x7casino2.com is only proven from Germany, and x7casino.com
  only from France and Italy. The removed columns' history stays in the database
  but no longer shows as columns.

### 2. One shared selector set for all three hosts

- **Decision:** A single `x7Like()` factory in `runner/lib/brands.ts` builds all
  three X7 sites; only the host, label and account differ.
- **Why:** Measured on all three hosts (DE, FR, IT and FI exits): same login
  modal, header, cashier, provider dropdown, game routes and chat widget.
- **Accepted cost:** A future change on one host only needs a per-host override,
  which the factory doesn't have yet.

### 3. Structural selectors, no locale paths

- **Decision:** Base URLs are origins only. Selectors use classes and structure
  (`header button.login-button`, `header .account-dropdown`,
  `.transaction-modal.modal.show`), never translated text.
- **Why:** The new UI dropped `/fr` `/de` `/it` (they redirect to `/home`) and
  picks the language from the exit IP. The header login text also carries a
  trailing space, which breaks anchored text matching.
- **Accepted cost:** Class names can change in a redesign, which then needs
  another measurement pass.

### 4. Game identity from each provider's own frame parameter

- **Decision:** Wanted Dead or a Wild is checked by `gameid=1114`, Bavarian
  Riches 3 by `gameCode=SlotMachine_BavarianRiches3`. Gates of Olympus 2500 is
  checked by its page route only.
- **Why:** The game frame now points straight at the provider, so the old
  wrapper's `game_name` parameter is gone. Pragmatic hides its id in a base64
  `key` that the existing check can't read.
- **Accepted cost:** For Gates of Olympus 2500, the check can't tell the right
  game from any other game loaded on that route.

### 5. Launch refusals read from the new launch API

- **Decision:** `gameLaunchRefusal` watches `…/games/gameplay/launch` and treats
  an HTTP error or `info.success: false` as a refusal.
- **Why:** The launch call moved from `/player/game/<id>`. Keeping refusal
  detection keeps the relaunch-on-refusal behaviour in game-load.
- **Accepted cost:** The failure body of the new endpoint hasn't been seen yet.
  If it carries no `resultCode`, the alert says "no reason given".

### 6. Per-site accounts; FR and IT share one for now

- **Decision:** DE keeps its own x7casino2.com account (`X7_DE_*`, falling back
  to `X7_*`). x7casino.com uses `X7COM_*` for both FR and IT. x7casino.io uses
  `X7IO_*`. `X7_IT_*` is no longer read.
- **Why:** Only one x7casino.com account exists today.
- **Accepted cost:** One account logging in from two countries has been flagged
  by X7's risk rules before. If it gets locked, IT needs its own account.

### 7. The checker never accepts terms

- **Decision:** No automatic handling of the "updated terms" modal. During setup
  the DE account's pending terms were accepted once by hand, on the owner's
  instruction.
- **Why:** Agreeing to terms is a legal action on the account and belongs to the
  account owner, not an unattended job.
- **Accepted cost:** When X7 publishes new terms, cashier-modal fails on that
  account until someone accepts them manually. The RUNBOOK says so.

### 8. Obsolete host migration removed from deploy

- **Decision:** Removed the deploy step that rewrote `X7_BASE_URL` from
  x7casino.com to x7casino2.com. x7casino.com has its own `X7COM_BASE_URL`.
- **Why:** That step existed only for the old single-host setup.
- **Accepted cost:** None; `X7_BASE_URL` stays x7casino2.com on the server.

### 9. Schedule

- **Decision:** Cron lines DE x7 at minute offset 2, FR x7com 3, IT x7com 4,
  FI x7io 0 (every 5 minutes; each column runs once it is 25 min past its last
  run). `PAUSED_SITES` is empty.
- **Why:** Offsets must match `cronOffset` in `web/lib/checks.ts`. Sharing a
  minute with a Stakes column is fine behind the global run lock.
- **Accepted cost:** 9 columns use about 18 of every 25 minutes, so there is
  less headroom if runs get slower.

## Not done / follow-ups

- A separate x7casino.com account for IT, if the shared one gets flagged.
- Per-host overrides in `x7Like()`, if a host's DOM ever diverges.
- A frame-level identity check for Pragmatic games (decode the `key`), if route
  checking proves too weak.
- Watch the first two production cycles after deploy.

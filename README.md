# bitkub-trading-bot-dashboard

React + TypeScript operator console for the Bitkub trading bot.

This repository contains **only the frontend**. It has no exchange credentials,
no database access and no trading logic of its own. Every action it can take is
an authenticated call to the backend API, which validates and authorises it
independently.

---

## Security model

| Concern | How it is handled |
| --- | --- |
| Session | HttpOnly, `SameSite=Strict` cookie set by the backend. JavaScript can neither read nor write it. |
| CSRF | Double-submit: the backend sets a readable `bkb_csrf` cookie; every mutating request echoes it in the `X-CSRF-Token` header. Only same-origin code can do that. |
| Token storage | **None.** Nothing is stored in `localStorage`, `sessionStorage` or IndexedDB. |
| Exchange secrets | **Never present.** No `VITE_*` variable carries a Bitkub key or secret, and no build argument injects one. |
| Origin | nginx proxies `/api` to the backend, so the browser only ever sees one origin. No CORS, no cross-site cookies. |
| Headers | CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `noindex`. See `nginx.conf`. |

### What the UI can and cannot do

The dashboard's confirmation dialogs (emergency stop, clearing the stop, closing
a position, resetting the paper wallet, confirming a live resume) exist for
**usability**, not security. The backend enforces every one of those states
independently and would reject a forged request that skipped the dialog.

The dashboard **cannot** enable live trading. That requires editing
`TRADING_MODE` and `LIVE_TRADING_ENABLED` in the server environment, supplying
API credentials, and restarting the backend.

---

## Development

```bash
npm install
npm run dev            # http://localhost:5173, proxies /api to 127.0.0.1:8000
```

Point the dev proxy elsewhere with `VITE_DEV_API_TARGET=http://host:port npm run dev`.

```bash
npm run typecheck      # tsc -b --force across both project references
npm run lint           # eslint, zero warnings tolerated
npm run build          # type-checks, then emits dist/
```

## Production

The `Dockerfile` builds the bundle and serves it from nginx on port 8080 as an
unprivileged user. It is built and run by the root `docker-compose.yml`; there is
no need to build it by hand.

---

## Layout

```
src/
  lib/        api client, formatting, the API contract types
  hooks/      auth context, TanStack Query hooks (one place that knows every path)
  components/
    ui/       button, panel, badge, input, dialog, toast, tooltip
    layout/   AppShell, ModeBanner, KillSwitch
    domain/   ScoreBadge, MilestoneProgress, DataTable, ReasonList, PositionRow
    charts/   lightweight-charts candles, Recharts P&L visualisations
  pages/      one file per route
```

### Conventions that matter

- **Money is a string.** The API serialises `Decimal` as a string to avoid JSON
  float precision loss. Parse only for display, never for a decision.
- **Green means profit, red means loss — nothing else.** Zero is neutral, never
  green.
- **Tabular figures** (`.tnum`) on every numeric column. Proportional digits make
  price columns unreadable.
- **Never show a verdict without its evidence.** Score displays are always
  accompanied by the reasons for and risks against.
- The milestone progress bar is deliberately **not capped at 100%**, and the copy
  calls it a milestone, never a quota. A zero-trade day is a valid outcome.
# bitkub-trading-bot-dashboard

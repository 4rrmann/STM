# Applications (`cloud/applications`)

**Language:** TypeScript / React · **Domain:** Applications & UX · **System:** 2

The operator + public apps that sit on top of Layer 5's API. All three consume
`stm.l5.snapshot.v1` over REST + WebSocket, so they render the same junction snapshot.

- **`design-system/`** — the **ATMS Delhi Design System** (tokens, components, ui_kits).
  Built in Claude Design; reverse-engineered from the production frontend.
- **`control-center/`** — login + 8 operator screens (Command Dashboard, Live Monitoring,
  EMVS dispatch, TI, Challan, Analytics, Signal Control, Administration).
- **`public-app/`** — the Common User app (live map, least-congested route, alerts).

Go-live is a one-line data-source swap (simulation → live API) per the Layer 5 plan.

# Security & Trust (spine A) — `security/`

Cross-cutting spine. **Issues** the emergency corridor tokens and **validates** them;
emits audit events. Layer 5 only *stores* audits — it never issues tokens.

## Token model
Signed, time-bound, route-scoped, revocable. Priority class is carried **inside** the
token (a vehicle can never self-declare priority). Verify once at dispatch; do a cheap
local check at each junction.

## Produces
- `stm.emvs.token.v1` — the corridor token (consumed by Layer 3 / EMVS).
- `stm.sec.audit.v1` — validation / preemption / conflict outcomes (stored by Layer 5).

## Run
```bash
pip install -e ../contracts/python
python -c "from security.tokens import issue_token; print('ok')"   # from src/
```

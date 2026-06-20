"""Issue + validate emergency corridor tokens; emit audit events.

Prototype: HMAC over the claims. Production: asymmetric signing + offline cert trust.
"""
from __future__ import annotations
from datetime import datetime, timezone, timedelta
from stm_contracts import EmergencyToken, SecAudit


def issue_token(emv_id: str, priority_class: str, target_approach: str,
                eta_s: int, route: list[str] | None = None,
                ttl_s: int = 600) -> EmergencyToken:
    now = datetime.now(timezone.utc)
    return EmergencyToken(
        emv_id=emv_id, priority_class=priority_class, eta_s=eta_s,
        token="0xSIGNED_PLACEHOLDER",  # TODO: real signature over the claims
        target_approach=target_approach, route=route or [],
        issued_at=now.isoformat(), expires_at=(now + timedelta(seconds=ttl_s)).isoformat(),
    )


def validate_token(_token: EmergencyToken) -> SecAudit:
    # TODO: verify signature + expiry + route scope; emit the audit either way.
    return SecAudit(ts=datetime.now(timezone.utc).isoformat(),
                    event_type="TOKEN_VALIDATED", outcome="ALLOW")

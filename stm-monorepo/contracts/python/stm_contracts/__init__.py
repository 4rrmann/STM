"""stm_contracts — canonical cross-layer message models (single source of truth).

Field names are snake_case and match ../schemas exactly. Any Python layer
(L1, L2, L5 backend, Security) should import these and serialize with
`model.model_dump(mode="json")` at boundaries.
"""
from .models import (  # noqa: F401
    L2Detection, DetectionApproach, PlateEvent,
    EmergencyToken, ActuationCommand, L3Decision,
    L4Controller, SecAudit, L5Snapshot, FallbackPlan,
)

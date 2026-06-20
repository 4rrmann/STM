"""FastAPI surface for Layer 2's three models, so any client can query independently.

Models (per the ideation doc):
  1. Adaptive signal timing  -> here we expose DENSITY only (timing is Layer 3's job)
  2. Bus-lane violation       -> ANPR plate events for Challan
  3. Smart parking occupancy  -> slot status
"""
from fastapi import FastAPI

app = FastAPI(title="STM Layer 2 — AI Models")


@app.get("/health")
def health():
    return {"status": "ok", "layer": "L2"}


@app.post("/v1/detect")
def detect():
    # accept a frame ref -> return stm.l2.detection.v1
    return {"todo": "run_yolo + build_detection"}


@app.post("/v1/bus-lane")
def bus_lane():
    # return unauthorized_count + violations (-> plate_events for Challan)
    return {"todo": "polygon containment check on vehicle centroids"}


@app.post("/v1/parking")
def parking():
    return {"todo": "slot occupancy"}

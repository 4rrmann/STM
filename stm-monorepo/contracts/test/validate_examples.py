#!/usr/bin/env python3
"""Validate every contracts/examples/*.json against its matching schema.
Fails (exit 1) if any example is missing or invalid. Run in CI.
    pip install jsonschema && python contracts/test/validate_examples.py
"""
import json
import pathlib
import sys

try:
    from jsonschema import Draft202012Validator, FormatChecker
except ImportError:
    sys.exit("jsonschema not installed. Run: pip install jsonschema")

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCHEMAS = ROOT / "schemas"
EXAMPLES = ROOT / "examples"

errors = 0
for schema_path in sorted(SCHEMAS.glob("*.schema.json")):
    name = schema_path.name.replace(".schema.json", "")
    example_path = EXAMPLES / f"{name}.json"
    schema = json.loads(schema_path.read_text())
    if not example_path.exists():
        print(f"[MISS] {name}: no example payload")
        errors += 1
        continue
    instance = json.loads(example_path.read_text())
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    issues = sorted(validator.iter_errors(instance), key=lambda e: e.path)
    if issues:
        errors += 1
        for e in issues:
            loc = "/".join(str(p) for p in e.path) or "<root>"
            print(f"[FAIL] {name} @ {loc}: {e.message}")
    else:
        print(f"[ OK ] {name}")

if errors:
    print(f"\n{errors} contract error(s).")
    sys.exit(1)
print("\nAll contracts valid.")

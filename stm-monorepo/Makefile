.PHONY: help setup contracts ts-install l3 l4 infra-up infra-down lint test

help:
	@echo "setup       - install contracts (py) + TS workspaces"
	@echo "contracts   - validate example payloads against schemas"
	@echo "l3 / l4     - run the Layer 3 / Layer 4 demos"
	@echo "infra-up    - start postgres + redis + mqtt (docker compose)"
	@echo "lint / test - python lint / tests"

setup: ts-install
	pip install -e contracts/python

ts-install:
	pnpm install

contracts:
	python contracts/test/validate_examples.py

l3:
	CYCLE_MS=3000 pnpm --filter layer3-decision dev

l4:
	CLEARANCE_SCALE_MS=200 pnpm --filter layer4-control dev

infra-up:
	docker compose -f infra/docker-compose.yml up -d

infra-down:
	docker compose -f infra/docker-compose.yml down

lint:
	ruff check edge/layer1-perception edge/layer2-processing cloud/layer5-data security

test:
	pytest -q

# Jednotné příkazy pro vývoj – STEJNÉ NÁZVY CÍLŮ ve všech repozitářích (docs/REPO-STANDARD.md).
# Potřeba: Node 24 (.nvmrc), make; pro pre-commit a zizmor navíc uv (https://docs.astral.sh/uv/).
# Na Windows: WSL nebo Git Bash. Bez make jdou stejné věci přes npm (npm test, npm run lint …).
#   make help
.DEFAULT_GOAL := help
SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c
PORT ?= 8787

.PHONY: help setup dev lint fix test cov e2e check audit lock release clean

help: ## tento přehled
	@grep -hE '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*## "}{printf "  make %-9s %s\n", $$1, $$2}'

setup: ## vývojové prostředí: npm ci, prohlížeč pro e2e, pre-commit hook
	npm ci --no-audit --no-fund
	npx playwright install chromium
	uvx -p 3.12 pre-commit install

dev: ## web s okamžitým přenačtením na http://localhost:5173 (data z public/data)
	npm run dev

lint: ## lintery (ESLint, pravidla repozitáře, GitHub Actions)
	npm run --silent lint
	npm run --silent test:repo
	uvx zizmor@1.33.1 --quiet --offline .github/workflows   # CI kontroluje i online (známé zranitelnosti akcí)

fix: ## automatické opravy (ESLint)
	npx eslint --fix .

test: ## testy výpočtů, zdrojů cen a nastavení
	npm test

cov: ## testy s pokrytím kódu (c8)
	npx c8 --reporter text --reporter text-summary --include 'src/**' --include 'scripts/**' node test/test.mjs

e2e: ## sestavení + wrangler dev (Worker a hlavičky jako na Cloudflaru) + Playwright
	npm run build
	./node_modules/.bin/wrangler dev --port $(PORT) --ip 127.0.0.1 > /tmp/kdy-zapnout-wrangler.log 2>&1 & srv=$$!; \
	trap 'kill $$srv 2>/dev/null' EXIT INT TERM; \
	for i in $$(seq 1 30); do curl -sf localhost:$(PORT)/ >/dev/null && break; sleep 2; done; \
	BASE=http://localhost:$(PORT) npm run --silent e2e

check: lint test ## vše, co hlídá CI (kromě e2e)
	npm run --silent build

audit: ## známé zranitelnosti knihoven
	npm audit --omit=dev --audit-level=high
	npm audit --audit-level=critical

lock: ## aktualizovat zámek závislostí (package-lock.json) v rámci povolených verzí
	npm update --no-audit --no-fund

release: ## připravit vydání: make release V=1.2.0
	@test -n "$(V)" || { echo "Použití: make release V=X.Y.Z"; exit 1; }
	python3 scripts/release.py $(V)

clean: ## smazat dočasné soubory
	rm -rf dist .wrangler .coverage coverage

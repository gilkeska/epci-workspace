#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
mode="${1:-web}"
port="${WORKSPACE_PORT:-8787}"
dev_app_url="${EPCI_DEV_APP_URL:-https://epci.app.keska.dev}"

# The mock is long-lived. Reuse would keep serving an old binary after new RPCs land.
if lsof -nP -iTCP:"${port}" -sTCP:LISTEN >/dev/null 2>&1; then
	echo "Restarting workspace mock on port ${port}"
	lsof -nP -tiTCP:"${port}" -sTCP:LISTEN | xargs kill 2>/dev/null || true
	for _ in $(seq 1 30); do
		if ! lsof -nP -iTCP:"${port}" -sTCP:LISTEN >/dev/null 2>&1; then
			break
		fi
		sleep 0.1
	done
fi

export WORKSPACE_UPSTREAM="${WORKSPACE_UPSTREAM:-http://127.0.0.1:${port}}"
export WORKSPACE_STRIP_PREFIX="${WORKSPACE_STRIP_PREFIX:-1}"
export AUTH_UPSTREAM="${AUTH_UPSTREAM:-https://auth2.keska.dev}"
export WORKSPACE_PORT="${port}"

	bun run --cwd "${root}/packages/mock" start &
	mock_pid=$!
	trap 'kill "${mock_pid}" 2>/dev/null || true; wait "${mock_pid}" 2>/dev/null || true' EXIT INT TERM

	ready=0
	for _ in $(seq 1 50); do
		if curl -sf "http://127.0.0.1:${port}/healthz" >/dev/null; then
			ready=1
			break
		fi
		sleep 0.1
	done
	if [[ "${ready}" -ne 1 ]]; then
		echo "mock workspace API did not start on port ${port}" >&2
		exit 1
	fi

if [[ "${mode}" == "electron" ]]; then
	export EPCI_RENDERER_URL="${dev_app_url}/"
	echo "Electron: ${EPCI_RENDERER_URL}"
	echo "Requires platform nginx (task nginx:sync) and https://epci.app.keska.dev in /etc/hosts."
	bun run --cwd "${root}/apps/desktop" dev
else
	echo "Browser: ${dev_app_url}/login"
	bun run --cwd "${root}/apps/desktop" dev:web
fi

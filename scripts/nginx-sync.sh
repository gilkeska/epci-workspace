#!/usr/bin/env bash
# Install EPCI vhosts into the local platform nginx container (TLS on :443).
# Does not restart or recreate nginx — only copies conf files and nginx -s reload.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
src="${root}/dev/nginx"
platform="${PLATFORM_ROOT:-${root}/../platform}"
dest="${platform}/assets/nginx/conf"

if [[ ! -d "${dest}" ]]; then
	echo "Platform nginx conf dir not found: ${dest}" >&2
	echo "Set PLATFORM_ROOT to your platform clone." >&2
	exit 1
fi

shopt -s nullglob
confs=("${src}"/*.conf)
if [[ ${#confs[@]} -eq 0 ]]; then
	echo "No .conf files in ${src}" >&2
	exit 1
fi

for f in "${confs[@]}"; do
	cp -f "${f}" "${dest}/$(basename "${f}")"
	echo "installed ${dest}/$(basename "${f}")"
done

container="${NGINX_CONTAINER:-}"
if [[ -z "${container}" ]]; then
	container="$(docker ps --format '{{.Names}}' | grep -E 'nginx' | head -1 || true)"
fi

if [[ -z "${container}" ]]; then
	echo "No nginx container running. Start platform compose (docker compose up -d nginx) and run this again." >&2
	exit 1
fi

docker exec "${container}" nginx -t
docker exec "${container}" nginx -s reload
echo "Reloaded ${container}. Use https://epci.app.keska.dev (add 127.0.0.1 epci.app.keska.dev to /etc/hosts if needed)."
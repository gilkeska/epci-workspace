#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
gen="${root}/packages/proto/src/gen"

if [[ ! -d "${gen}" ]]; then
	echo "packages/proto/src/gen is missing. Run: task proto:gen" >&2
	exit 1
fi

snapshot="$(mktemp -d)"
cleanup() {
	rm -rf "${snapshot}"
}
trap cleanup EXIT

cp -R "${gen}/." "${snapshot}/"
(
	cd "${root}"
	buf generate
)
if ! diff -ru "${snapshot}" "${gen}"; then
	rm -rf "${gen}"
	mkdir -p "${gen}"
	cp -R "${snapshot}/." "${gen}/"
	echo "generated proto is stale. Run: task proto:gen" >&2
	exit 1
fi

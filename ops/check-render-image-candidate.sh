#!/usr/bin/env bash
# GitHub runner only; no registry credentials, image push, hooks or deploy.
set -euo pipefail
sha="$(git rev-parse HEAD)"
[[ "$sha" =~ ^[0-9a-f]{40}$ && "$sha" = "${GITHUB_SHA:?}" ]]
image="xartists-render-candidate:$sha"
docker build --platform linux/amd64 --network=none --pull=false \
  --build-arg "SOURCE_SHA=$sha" -t "$image" -f ops/Dockerfile.render-candidate .
test "$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$image")" = linux/amd64
test "$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image")" = "$sha"
docker run --rm --network none --entrypoint cat "$image" /usr/local/share/xartists/image-source-sha | grep -Fx "$sha"

frontend=xa-candidate-frontend
api=xa-candidate-api
cleanup() { docker rm -f "$frontend" "$api" >/dev/null 2>&1 || true; }
trap cleanup EXIT
# No network, exposed host ports, volumes, or production secrets.
docker run -d --name "$frontend" --network none \
  -e XARTISTS_ROLE=frontend "$image" >/dev/null
docker run -d --name "$api" --network none \
  -e XARTISTS_ROLE=api -e PORT=8787 \
  -e PAYBOX_CHECKOUT_ENABLED=0 -e MINT_DISPATCH_ENABLED=0 \
  -e MINT_DRY_RUN=1 -e MINT_LIVE_ENABLED=0 -e LIA_LIVE_TRADING=0 \
  -e XORUS_ANALYSIS_ENABLED=0 "$image" >/dev/null
for role_port in "$frontend:80" "$api:8787"; do
  role="${role_port%:*}"; port="${role_port#*:}"
  path=/health; [[ "$role" != "$frontend" ]] || path=/xArtists/
  ready=0
  for i in $(seq 1 40); do
    if docker exec "$role" wget -q -T 3 -O /dev/null "http://127.0.0.1:$port$path"; then ready=1; break; fi
    sleep 2
  done
  test "$ready" = 1
done
# Read local container HTTP responses, not any public service.
python3 - "$sha" "$frontend" "$api" <<'PY'
import json, subprocess, sys
sha, frontend, api = sys.argv[1:]
def get(container, path):
    return json.loads(subprocess.check_output(['docker','exec',container,'wget','-qO-',path]))
front = get(frontend, 'http://127.0.0.1/xArtists/build-info.json')
health = get(api, 'http://127.0.0.1:8787/health')
identity = get(api, 'http://127.0.0.1:8787/v1/ops/build-info')
assert front['source_sha'] == health['source_sha'] == identity['source_sha'] == sha
assert front['stamp_source'] == identity['stamp_source'] == 'image-build'
assert front['base_url'] == '/xArtists/' and front['lia_live_trading'] is False
assert health['ok'] is True and health['service'] == 'access-api'
assert identity['execution_authorized'] is False
for flag in ('paybox_checkout_enabled','mint_dispatch_enabled','mint_live_enabled','stripe_live_checkout_enabled','stripe_configured'):
    assert health[flag] is False, flag
assert health['mint_dry_run'] is True and health['lia_live_trading'] == '0'
assert health['tro_solana_bridge'] == 'off'
assert health['orders_backend'] == 'file'
print('Prebuilt image: both roles and source identity verified, commerce OFF')
PY
id="$(docker image inspect --format '{{.Id}}' "$image")"
size="$(docker image inspect --format '{{.Size}}' "$image")"
{
  echo '### Local Render image candidate (not published)'
  printf -- '- Source: `%s`\n- Local image ID: `%s`\n- Platform: linux/amd64\n- Local uncompressed size: %s bytes\n' "$sha" "$id" "$size"
  echo '- Both roles: verified offline; payment, mint and trading disabled.'
  echo '- No registry manifest digest yet. No GHCR login/push or Render deployment.'
} >> "${GITHUB_STEP_SUMMARY:?}"

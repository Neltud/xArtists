#!/usr/bin/env bash
# Explicit, version-pinned install; no login, wallet creation, or transactions.
set -euo pipefail
mode=${1:---check}
registry=https://registry.npmjs.org/
for bin in node npm; do
  command -v "$bin" >/dev/null || { echo "Missing $bin" >&2; exit 1; }
done
case "$mode" in
  --check)
    [[ $# -le 1 ]] || { echo 'Usage: --check' >&2; exit 2; }
    node --version
    npm --version
    if ! command -v mp >/dev/null; then
      echo 'MoonPay CLI not installed or not on PATH' >&2
      exit 1
    fi
    mp --version
    ;;
  --registry)
    [[ $# -eq 1 ]] || { echo 'Usage: --registry' >&2; exit 2; }
    npm view @moonpay/cli version engines dist.integrity --json --registry="$registry" --fetch-retries=0 --fetch-timeout=15000
    ;;
  --install)
    [[ $# -eq 2 && ${2:-} =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo 'Usage: --install X.Y.Z (exact reviewed version)' >&2; exit 2; }
    [[ $(id -u) != 0 ]] || { echo 'Use a dedicated non-root account with a writable npm prefix' >&2; exit 1; }
    npm install --global "@moonpay/cli@$2" --registry="$registry" --fetch-retries=0 --fetch-timeout=30000
    command -v mp >/dev/null || { echo 'Add the npm global bin directory to PATH' >&2; exit 1; }
    mp --version
    ;;
  *) echo 'Usage: --check | --registry | --install X.Y.Z' >&2; exit 2 ;;
esac

#!/usr/bin/env bash
# A workflow step's shell that never runs the suite as root (B-405).
#
# Forgejo's runner (the catthehacker act image) runs every job as root, and root ignores
# the file modes the suites set to make a backup or a settings file unwritable: on
# 2026-12-04 five suites failed there (apply, domains_e2e, hooks_e2e, host_env_leak,
# visibility_hosts_e2e) that pass on the Mac Studio and on GitHub, where the job runs as
# an ordinary user. Skipping those cases as root would hide them; this runs the step as
# an ordinary user instead, and hands the workspace back to root for the later steps.
#
# usage (in a step): shell: bash scripts/ci/unprivileged.sh {0}
set -euo pipefail
script="$1"
if [ "$(id -u)" != "0" ]; then
  exec bash --noprofile --norc -eo pipefail "$script"
fi
user=ci-unprivileged
id "$user" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$user"
home=$(getent passwd "$user" | cut -d: -f6)
workspace="${GITHUB_WORKSPACE:-$PWD}"
copy=$(mktemp)
cp "$script" "$copy"
chmod 0644 "$copy"
chown -R "$user:$user" "$workspace"
set +e
setpriv --reuid="$user" --regid="$user" --init-groups env HOME="$home" \
  bash --noprofile --norc -eo pipefail "$copy"
code=$?
set -e
chown -R 0:0 "$workspace"
rm -f "$copy"
exit "$code"

# Compose contributor testing

## Rehearse HTTPS with a local test CA

Use a clean copy of the published Compose directory on the machine running your container engine. Make sure loopback ports 18080 and 18443 are free and GNU `timeout` is available. Run the whole block from that directory. It creates a fresh install and selects its project in a subshell, so you can run it from a shell that already has a live `dc` helper. Set `ENGINE=podman` for rootless Podman.

```sh
(
  set -eu
  ENGINE=${ENGINE:-docker}
  rehearsal=$(mktemp -d /tmp/memoswish-tls.XXXXXXXX)
  compose_started=no
  trap '
    if [ "$compose_started" = yes ]; then
      command "$@" down --volumes || exit 1
    fi
    find "$rehearsal" -depth -delete
  ' EXIT
  printf 'Rehearsal directory: %s\n' "$rehearsal"
  cp -a .env.example ./*.yaml ./*.sh config "$rehearsal/"
  cd "$rehearsal"

  unset COMPOSE_PROJECT_NAME COMPOSE_FILE COMPOSE_PROFILES COMPOSE_ENV_FILES COMPOSE_DISABLE_ENV_FILE
  unset MEMOSWISH_BASE_PATH MEMOSWISH_VERSION MEMOSWISH_DOMAIN MEMOSWISH_HTTP_PUBLISH MEMOSWISH_HTTPS_PUBLISH
  ./init.sh
  rehearsal_project=memoswish-tls-$(openssl rand -hex 12)
  sed -i \
    -e "s/^COMPOSE_PROJECT_NAME=.*/COMPOSE_PROJECT_NAME=$rehearsal_project/" \
    -e 's/^MEMOSWISH_DOMAIN=.*/MEMOSWISH_DOMAIN=learn.example.com/' \
    -e 's/^MEMOSWISH_HTTP_PUBLISH=.*/MEMOSWISH_HTTP_PUBLISH=127.0.0.1:18080/' \
    -e 's/^MEMOSWISH_HTTPS_PUBLISH=.*/MEMOSWISH_HTTPS_PUBLISH=127.0.0.1:18443/' .env
  printf '%s\n' 'tls internal' > config/tls-acme.caddy

  project=$(./backup.sh project-name)
  test "$project" = "$rehearsal_project"
  set -- "$ENGINE" compose -p "${project:?}" -f compose.yaml -f public.yaml
  command "$@" config >/dev/null
  compose_started=yes
  command "$@" up -d
  command "$@" exec -T memoswishd curl --noproxy '*' --retry 15 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8788/readyz

  # 让子 shell 展开变量，统一限制 CA 读取及 HTTPS 重试的总时长。
  # shellcheck disable=SC2016
  if ! status=$(timeout 90 sh -c '
    until command "$@" exec -T caddy cat /data/caddy/pki/authorities/local/root.crt > test-ca.pem 2>/dev/null &&
      [ -r test-ca.pem ] && [ -s test-ca.pem ] &&
      status=$(curl --disable --noproxy "*" --cacert test-ca.pem --max-time 2 \
        --connect-to learn.example.com:443:127.0.0.1:18443 -sS -o /dev/null -w "%{http_code}" \
        https://learn.example.com/v1/decks); do
      sleep 2
    done
    printf "%s\n" "$status"
  ' sh "$@"); then
    printf '%s\n' "Timed out after 90 seconds waiting for Caddy's test CA and a verified HTTPS response." >&2
    command "$@" logs --tail=80 caddy >&2 || :
    exit 1
  fi
  printf 'Anonymous HTTPS status: %s\n' "$status"
  if [ "$status" != 401 ]; then
    printf 'Expected HTTP 401 for the anonymous HTTPS probe, got %s.\n' "$status" >&2
    exit 1
  fi
)
```

Expect `ok` from the daemon and **401** over HTTPS. After the daemon is ready, the probe gives Caddy up to 90 seconds to produce a readable CA file and serve a certificate that curl can verify with that CA. On timeout it prints the last 80 Caddy log lines before teardown. The subshell removes the rehearsal containers, volumes and files on exit. For a public installation with ACME, use the [deployment guide](README.md#public-server-with-automatic-https).

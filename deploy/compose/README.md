# Run Memoswish with Compose

[简体中文](README.zh-CN.md)

Copy this entire directory, including `.env.example`, onto a machine with Docker Engine **28+** and its Compose plugin, or rootless Podman with a working Compose provider. Use a Unix shell, OpenSSL, curl and local disk. The examples run on Linux (or a Linux shell with access to your engine). The server image includes the daemon and runs it as UID 10001. SQLite and media share the project's persistent `data` volume.

The Linux x86_64 server archive is Tier 1. This guide uses the Tier 2, best-effort GHCR image. [Distribution and support tiers](../../docs/design/editions.md)

## Try it locally in five minutes

In the copied directory, choose your engine and create the first workspace. Use your own email and a strong password from your password manager. For rootless Podman, set `ENGINE=podman` in the first command.

```sh
export ENGINE=docker
./init.sh
project=$(./backup.sh project-name)
dc() { "$ENGINE" compose -p "${project:?}" "$@"; }
dc --profile bootstrap run --rm bootstrap owner@example.com
dc up -d
curl --noproxy '*' --retry 15 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8787/readyz
```

Wait for `ok`. In the Android app's server settings enter the **base URL**, sign in with the owner email and password, then select the workspace.

| Client | Server URL |
| --- | --- |
| Same computer | `http://127.0.0.1:8787` |
| Android Studio emulator on that computer | Run `adb -e reverse tcp:8787 tcp:8787`, then use `http://127.0.0.1:8787` |
| USB-connected Android device | Run `adb -d reverse tcp:8787 tcp:8787`, then use `http://127.0.0.1:8787` |

This is a one-computer installation. Port 8787 is published only on host loopback. For a phone over Wi-Fi or mobile data use the HTTPS setup below. Docker versions before 28 have weaker loopback publication isolation. Keep other containers off the project network.

The one-shot bootstrap prompts for the password, registers the workspace owner and verifies login against a temporary daemon listening only on its **own container loopback**. It publishes no port and exits. Normal startup always requires authentication and closes registration. Both modes use `multi_tenant`. The daemon's `single_user` mode gives anonymous callers local owner rights. On first startup the daemon creates its signing key at `/var/lib/memoswish/jwt_secret` in the data volume (mode 0600). `init.sh` writes settings to `.env` and an OpenSSL-generated optional database password to `.env.postgres-password` (0400). Back up these files with the volumes.

## Public server with automatic HTTPS

1. Point your hostname's DNS **A** record at the server. Publish an **AAAA** record only if IPv6 reaches it too. Allow inbound TCP **80 and 443**, including NAT forwarding if needed. Rootless Podman needs working rootless networking and permission to bind those ports, or host/router forwarding from 80/443 to high ports set in `MEMOSWISH_HTTP_PUBLISH` and `MEMOSWISH_HTTPS_PUBLISH`.
2. On a fresh install run `./init.sh` and the private bootstrap command above. If you already tried it locally, keep the same project, volumes, `.env` and password file, and run `dc down` in local mode. Your owner and decks carry over.
3. Set `MEMOSWISH_DOMAIN=learn.example.com` in `.env`, replacing the example hostname. Select the public manifest explicitly so Compose omits the local port override. Reuse this selection in every maintenance shell.

```sh
export COMPOSE_FILE=compose.yaml:public.yaml
dc config >/dev/null
dc up -d
dc exec -T memoswishd curl --noproxy '*' --retry 15 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8788/readyz
curl -sS -o /dev/null -w '%{http_code}\n' https://learn.example.com/v1/decks
```

Expect `ok` internally and **401** from outside once Caddy has obtained a certificate. Enter `https://learn.example.com` in the Android app and sign in. A GET on the public root returns 404. Caddy proxies only business routes, terminates TLS and renews certificates in `caddy_data`. It shares a network namespace with the daemon so the upstream and health listener stay on container loopback. The daemon trusts only that peer's normalized client-IP header. Caddy overwrites incoming forwarding headers. Password login uses the legacy profile without email recovery. MCP OAuth uses the same HTTPS origin. Keep server, engine and proxy images updated.

Contributors can run the [local HTTPS rehearsal](TESTING.md).

### Share a hostname with an existing site

Set `MEMOSWISH_BASE_PATH=/memoswish` in `.env` before starting the public overlay. Use a server image that supports path mounts. Leave the variable empty to serve at the hostname root. A nested path is supported, and the startup scripts remove an optional trailing slash.

For root deployments, the daemon keeps the OAuth URLs from the rendered `config/public.toml` and any operator-supplied environment overrides. With a mount path, the entrypoint derives the issuer, base URL and resource from the domain and mount.

Enter `https://learn.example.com/memoswish` in the app and use `https://learn.example.com/memoswish/mcp` for MCP clients. Request `/memoswish/v1/decks` for the external 401 check above. The bundled Caddy strips the mount before proxying the business routes. Check discovery at the two exact hostname-root paths:

```sh
curl -fsS https://learn.example.com/.well-known/oauth-authorization-server/memoswish
curl -fsS https://learn.example.com/.well-known/oauth-protected-resource/memoswish/mcp
```

The first response reports the issuer `https://learn.example.com/memoswish`. The second reports the resource `https://learn.example.com/memoswish/mcp`. Reserve the mount prefix and both discovery paths for Memoswish in every case variant. For example, `/Memoswish` and `/memoswish` match the same Caddy path rules. [Caddy path matching](https://caddyserver.com/docs/caddyfile/matchers#path)

To serve another site through the bundled Caddy, add its fallback `handle` after `import memoswish_routes`. Same-origin applications share a browser trust boundary. The private readiness probe stays on container loopback. For native deployment and OIDC callback settings, see the [single-instance guide (Chinese)](../../docs/operations/self-hosted.md#与已有站点共用域名).

## Optional PostgreSQL

Run `./init.sh` in the fresh installation, then choose this backend **before bootstrap**. Keep the same manifest selection for bootstrap, startup, backup and upgrades. Adding a PostgreSQL volume to an existing SQLite installation does not migrate its contents. For a local installation:

```sh
export COMPOSE_FILE=compose.yaml:compose.override.yaml:postgres.yaml
project=$(./backup.sh project-name)
dc() { "$ENGINE" compose -p "${project:?}" --profile postgres "$@"; }
dc --profile bootstrap run --rm bootstrap owner@example.com
dc up -d
dc exec -T postgres pg_isready -h 127.0.0.1 -U memoswish -d memoswish
```

For public HTTPS select `COMPOSE_FILE=compose.yaml:public.yaml:postgres.yaml` instead, keeping `--profile postgres`. The overlay waits for PostgreSQL. At startup PostgreSQL reads its read-only password secret and writes a mode-0400 pgpass file owned by UID 10001. The daemon mounts that volume read-only. Port 5432 stays private. `pgdata` holds PostgreSQL 17, while `data` still holds assets. After initialization the database role retains its password. To rotate it, generate a new 64-character hex password with `openssl rand -hex 32`, update the database role and the host password file together, then recreate the containers.

## Cold backup and restore

Run from a dedicated installation directory. Keep all writers down until backup finishes. The helper uses GNU tar in the release image, GNU tar and coreutils on the host and the engine selected by `ENGINE`. In each maintenance shell, define the same `dc` function (including the PostgreSQL profile if selected). From the active installation, `project-name` reads the exported `COMPOSE_PROJECT_NAME` or the literal, unquoted entry in its `.env`. Use the same selection as at startup. Both Compose and the volume helper take the resulting name.

```sh
project=$(./backup.sh project-name) && dc down &&
  ./backup.sh backup "$project" /secure/backups/memoswish-backup && dc up -d
```

The destination must be new, outside this directory, with an existing private parent. The backup includes the entire install directory (`.env`, configs and manifests), SQLite with its journals or cold PostgreSQL files, assets, and any Caddy data/config volumes. It preserves numeric ownership. Require a successful exit and verify `SHA256SUMS`. Encrypt the backup for off-host storage. Never publish it or use `down -v` on a live installation.

Restore a trusted backup to a **fresh project** on a compatible host using the same image versions, CPU architecture and PostgreSQL major. Start on loopback for validation. In a new shell, select your engine and define `dc` as above. Set `b` to the snapshot you intend to restore and `target` to an unused project name each time.

```sh
b=/secure/backups/memoswish-backup
target=memoswish-restored
(cd "$b" && sha256sum -c SHA256SUMS) &&
  mkdir -m 700 "../$target" && tar --no-overwrite-dir -xzpf "$b/install.tgz" -C "../$target" &&
  cd "../$target" && unset COMPOSE_PROJECT_NAME &&
  sed -i "s/^COMPOSE_PROJECT_NAME=.*/COMPOSE_PROJECT_NAME=$target/" .env &&
  project=$(./backup.sh project-name) && ./backup.sh restore "$project" "$b"
```

Choose a free local port and the original backend. For SQLite export `COMPOSE_FILE=compose.yaml:compose.override.yaml`; for PostgreSQL use the local selection and profile above. Run `dc up -d`, verify readiness, sign in and open a known deck and asset. Replay any deletion/revocation suppressions recorded after the snapshot before reopening access. Keep the source stopped during cutover. Restore refuses existing target volumes. After a partial restore, retry with a new project name.

## Upgrade and rollback

1. Record the current server tag and immutable image digest and retain that image. Schedule Caddy and PostgreSQL updates separately. Record a known deck ID and save a valid workspace header (`Authorization: Bearer …`) in a mode-0600 file outside the installation for the private read below. Pause local writers and scheduled jobs. In the production project, with its usual manifest selection and database profile, stop the stack and wait for shutdown before taking the snapshot. Choose a new backup directory for each upgrade. Keep client access closed until you have validated and chosen a version.

```sh
workspace_header=/secure/workspace-header
live_files=${COMPOSE_FILE:-compose.yaml:compose.override.yaml}
b=/secure/backups/memoswish-before-upgrade
project=$(./backup.sh project-name) && dc down && ./backup.sh backup "$project" "$b" && (cd "$b" && sha256sum -c SHA256SUMS)
```

2. After the checksum check succeeds, change `MEMOSWISH_VERSION` in `.env`. Use `TAG@sha256:DIGEST` to pin a published manifest digest.
3. The following selection adds the maintenance manifest to public HTTPS. It keeps the production daemon configuration and network namespace while HTTP serves 503 and HTTPS has no listener. Local installations use the base manifest with all ports unpublished. Keep your existing `dc` function and database profile.

```sh
case ":$live_files:" in
    *:public.yaml:*) export COMPOSE_FILE="$live_files:maintenance.yaml" ;;
    *:postgres.yaml:*) export COMPOSE_FILE=compose.yaml:postgres.yaml ;;
    *) export COMPOSE_FILE=compose.yaml ;;
esac
dc pull memoswishd
dc up -d
dc exec -T memoswishd curl --noproxy '*' --retry 15 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8788/readyz
dc exec -T memoswishd curl --noproxy '*' -fsS -H @- -H 'X-Real-IP: 127.0.0.1' http://127.0.0.1:8787/v1/decks < "$workspace_header"
```

4. Check that the response contains the original deck ID. Check logs and existing assets. **If you commit to the upgrade**, run `dc down` in maintenance mode, then `export COMPOSE_FILE="$live_files"` and `dc up -d` to reopen writes. Once reopened, a later rollback must account for newly acknowledged writes.
5. **If validation fails**, keep ingress closed and run `dc down`. Follow the restore procedure above with `b` set to this upgrade snapshot and a fresh target name. In the restored directory, pin `MEMOSWISH_VERSION` to the recorded previous tag and digest. Keep the source down and repeat the private validation in step 3 on the restored project. Verify the known deck and replay applicable deletion or revocation records. Once you commit to the restored version, reopen the original public bindings from this project as in step 4.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No connection or readiness still failing | `dc ps`, `dc logs --tail=80 memoswishd` and the in-container readiness probe. Check disk space, volume ownership and project name. UID 10001 must be able to traverse the mounted `config/` and read its files. Keep `.env` private. |
| Bootstrap fails | Stop any daemon using this data volume. Use a valid email and a strong, single-line password. If registration succeeded earlier, sign in with the original account. |
| HTTPS fails or returns 502 | Check `dc logs --tail=80 caddy`, public A/AAAA, port forwarding and daemon readiness. Keep the ACME state volume on upgrade. |
| Public registration returns 403 | Registration is closed as configured. Sign in with the privately created owner. |
| Loopback works on the host only | Use the emulator or USB address above, or the public HTTPS URL on a remote phone. |

Use `dc logs -f memoswishd` for live logs and configure retention in your engine. The install directory, volumes and backups contain secrets. Redact credentials and tokens before sharing diagnostics.

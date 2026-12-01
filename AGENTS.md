# FreeMoCap SDK — Agent Guidance

Follow the containing workspace's `AGENTS.md` for Git policy, code comments policy, and continuity/skills.

## Ownership

Reusable client, streaming, server, playback UI, and Tauri desktop packages extracted from FreeMoCap's machinery. Application branding, domain routes, and lifecycle resources remain consumer-supplied; the SDK does not redefine sub-skelly domain logic.

| Package | Directory | Public interface |
| --- | --- | --- |
| `@freemocap/client` | `packages/client` | HTTP client, self-describing WebSocket transport, image & recording decoding |
| `@freemocap/ui` | `packages/ui` | `PlaybackWorkspace`, 3D viewport/workers, `@freemocap/ui/styles.css` |
| `freemocap-sdk-stream` | `packages/stream` | Lightweight `freemocap_sdk.stream` CBOR frame encoding (`cbor2` + NumPy only) |
| `freemocap-sdk-server` | `packages/server` | `freemocap_sdk.server` FastAPI composition + PyInstaller `bundle` extra |
| `freemocap-desktop` | `packages/desktop` | Rust `BackendProcess` startup, readiness, and shutdown for Tauri |

## Key invariants

- **Public exports only:** Consumers import built package entry points (`dist/` or installed wheel), never private `src/` or sibling Core paths. Keep `packages/stream` free of FastAPI/application server dependencies.
- **Self-describing transport & stable controls:** Preserve self-describing CBOR messages and stable client recovery (errors are diagnostics only; never turn errors into "Retry" labels or disabled controls; current server observations supersede stale state).
- **Packaging acceptance:** Tarball/wheel builds (`npm pack`, `python -m freemocap_sdk.bundle`) must include declarations, CSS, and offscreen workers without relying on sibling checkouts.

## References

See [README.md](README.md), [PACKAGES.md](PACKAGES.md), [RECORDING_CONTRACT.md](RECORDING_CONTRACT.md), [POINT_CLOUD_PLAYBACK.md](POINT_CLOUD_PLAYBACK.md), and [CITATIONS.md](CITATIONS.md).

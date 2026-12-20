# adsb-receiver-api

The ADS-B over HTTP receiver: accepts position reports from the Transponder and serves each callsign's track from memory.

Last reviewed: 2026-10-20

This repo is part of MyPreflight. The knowledge base lives in the product repo, [mypreflight/product](https://github.com/mypreflight/product). It is the primary source of truth for product decisions, standards and architecture. Read it by URL before working here:

- Start: https://raw.githubusercontent.com/mypreflight/product/main/CLAUDE.md
- Standards: https://raw.githubusercontent.com/mypreflight/product/main/technology/backend/standards.md
- Architecture: https://raw.githubusercontent.com/mypreflight/product/main/technology/backend/architecture.md

If this file or the code contradicts the knowledge base, the knowledge base takes precedence. Flag the conflict; don't silently change either side.

## Repo-specific notes

Keep this short. Anything shared between repos belongs in the knowledge base.

- Run locally: `cp .env.dist .env`, then `docker compose up -d --build`. Never run `npm` on the host; use `docker compose exec app …`.
- Test: `docker compose exec app npm run test` (Jest, beside the code) and `docker compose exec app npm run test:functional` (cucumber-js, `features/`).
- Versions: title every PR as a [Conventional Commit](https://www.conventionalcommits.org/en/v1.0.0/) (`feat: …`, `fix(scope): …`, `feat!: …`) and never edit `version` in `package.json`. The `version` check sets it on the PR from `main` and the title: `feat` raises the minor version, a `!` before the colon the major version, and every other type (`build`, `chore`, `ci`, `docs`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`) the patch version. Any other title fails the check. It commits to the PR branch, and after each merge to `main` the `update-pull-requests` workflow merges `main` into every open PR, so pull before you push. PRs are squashed under their title.
- Deploy: merging to `main` tags the version, pushes the production image to GitHub Container Registry and deploys it to ECS on AWS through the OpenTofu stack in `infra/`. ECS starts the new task before it stops the old one, so for a minute or two the old and the new receiver both run, each with its own memory, and the Cloudflare tunnel sends each request to either. The API and the web app's live track merge every answer into what they already hold, so the overlap doesn't show; a new reader of tracks must merge too. The web app's diversion forms take the last point of one answer, which during the overlap can be a few seconds old. Positions the old task took after the API's last read are lost with it.
- No database by design: positions live in a cache store keyed by callsign, and the receiver restarts empty. Don't add persistence without a decision in the knowledge base.
- The cache store can't list its keys, so `LatestPositions` (`src/providers/store/`) indexes each callsign's latest report in the process, for `GET /api/v1/position`. Latest means the latest `date`, so a report older than the one held never replaces it, and `receivedAt` is the receiver's clock, which is what `maxAgeSeconds` filters on. During a deploy's overlap the two tasks hold different latest reports, so a reader of the list keeps whichever report it holds with the later `date`.
- Tokens: `CLIENT_TOKEN` ships inside every installed Transponder, so it proves nothing about the caller and never unlocks a read. Every read, a callsign's track as much as the list, takes `READER_TOKEN`, which the API holds as `ADSB_API_TOKEN`, or `ADMIN_TOKEN`. A new secret has to exist on the `production` environment before the deploy that reads it, because its OpenTofu variable refuses an empty value.
- The position payload is what the Transponder in the field sends. Don't make breaking changes to it.

When your change alters product behaviour, also open a PR to the knowledge base updating the matching file.

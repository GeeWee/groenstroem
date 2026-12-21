# Groenstroem

Kampagneside NRGI

## Development

Requires [pnpm](https://pnpm.io) and, for the candidate import, [uv](https://docs.astral.sh/uv/).

```sh
pnpm install
```

| Command        | What it does                                                  |
| -------------- | ------------------------------------------------------------- |
| `pnpm dev`     | Starts the Vite dev server with live reload.                  |
| `pnpm build`   | Builds the static site into `dist/`.                          |
| `pnpm preview` | Serves the contents of `dist/` to check the production build. |
| `pnpm format`  | Formats all files with Prettier.                              |

## Candidates

The candidate lists are generated from `candidates.ods`, which is not committed
because it contains internal notes. Place it in the project root and run:

```sh
uv run scripts/import_candidates.py
```

The script:

- reads the district sheets (`Distrikt A`, `Distrikt B (m. overlap)`, `Distrikt C`, `Distrikt D`) and keeps only first-priority candidates,
- looks each candidate up in `Alle kandidater` to get their title and profile URL,
- downloads each candidate's picture from their profile page into `public/candidates/`, cropped to a small square WebP without metadata,
- writes the public fields (name, title, picture, profile link) and each district's number of votes to `src/data/candidates.json`.

Commit the regenerated `src/data/candidates.json` and `public/candidates/`.

The short text under each candidate lives in `src/data/candidate-descriptions.json`,
keyed by candidate name. It is edited by hand and the import script never
touches it. Each text is 2–3 sentences picked from the candidate's own
description. If a candidate has no entry, the build prints a warning.
At build time `candidates-plugin.js` renders the JSON into `index.html` where the
`<!-- candidates -->` marker is.

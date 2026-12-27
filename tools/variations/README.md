# Screen variations

Makes pictures of several layouts for one screen, so the operator can pick. It never runs in the app and nothing here ships to a phone.

- `specs.js`: the screens and their variations. Write new ones here.
- `parts/`: the pieces a variation may use, in the app's look.
- `catalog.js`: what each piece accepts. A mistake in a variation stops the run.

To make the pictures, from the repo root:

    npm run build
    cd tools/variations
    npm install --ignore-scripts
    npm run pictures

The pictures land in `tools/variations/out`. The page he picks is then built the usual way, in `src/routes`.

Use it only where the layout is a real choice (operator, 24 Dec 2026). It uses json-render (Apache-2.0), with no AI model and no network.

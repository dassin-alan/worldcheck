# WorldCheck

[简体中文](README.zh-CN.md) · [Controller](src/core.ts) · [Regression tests](tests/routes.test.mjs)

Can a tall visitor reach the studio after a canopy moves? Replay a walk across Quay 01, a synthetic campus with a plaza, stairs, a ramp and a bridge. A circular body collides with solid proxies while its feet follow the support surface. The viewer and CLI consume the same recorded samples.

## Run locally

Use Node 24 and npm.

~~~sh
npm ci --ignore-scripts
npm test
node dist/cli.js clear
node dist/cli.js low-canopy tall --trace
~~~

Open the generated `dist/index.html` offline. Choose **low-canopy**, then change the walker from tall to small. Compare both directions. Green shows completed travel, red marks first contact and translucent orange exposes a hidden collider. Use Rotate view to inspect the site. No server needed.

The CLI evaluates 12 routes in both directions, returns 0 for clear and 2 for a blocked run. The last example deliberately fails. Optional profiles are `small`, `standard` and `tall`. Try `lintel`, `step`, `pinch`, `gap`, `barrier`, `steep` and `low-canopy`. The report gives tick, collider ID and XYZ. Full traces include the input signature. Compare regenerated results with `compare` to distinguish identical inputs from a changed revision.

## Bring your own layout

Pass a local JSON file instead of a variant. Coordinates are in metres. XZ locates the footprint center, Y is vertical. Here is a minimal input.

~~~json
{"site":{"revision":"v1","floors":[{"id":"court","x":0,"z":0,"width":6,"depth":4,"bottom":-0.2,"height":0.2,"color":15592426}],"solids":[]},"routes":[{"id":"cross","points":[[-2,0],[2,0]]}]}
~~~

An optional floor `rise` increases linearly along X. Solids are axis-aligned boxes. Each 1/60 s tick advances up to 3 cm. The support probe samples the center, checks grade and vertical displacement, then tests the upright disk against obstacles. Initial overlaps count. Overhangs above half height are classified as headroom failures. Thin gaps below the sampling interval, arbitrary meshes, sliding and dynamic rigid bodies are outside this model. Test the target game separately.

## Provenance

Original geometry and synthetic routes. The build uses TypeScript, esbuild and Three.js. The offline file includes the Three.js license. jsdom tests interactions without a GPU. Browser usability still needs human review.

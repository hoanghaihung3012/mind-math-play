# Mind Math Play

Type a formula and hear its graph. As the variable sweeps its range, the function's value becomes pitch: low values play at 100 Hz and high values at 2000 Hz.

The homepage opens interactive experiences for functions, Fourier drawings, symbol morphing, seasonal math, physics and arcade games. Pages are built with plain HTML, CSS and JavaScript. The Function Sound graph is a [p5.js](https://p5js.org) sketch that uses animation helpers from [Manim.js](https://github.com/JazonJiao/Manim.js). Fourier Transform Drawing uses [D3](https://d3js.org), TopoJSON and Natural Earth geometry from `world-atlas`. Math Symbol Bands also uses D3 to trace glyph outlines for canvas morphing, while Suika Math uses [Matter.js](https://brm.io/matter-js/) for rigid-body physics and compound symbol shapes.

## Features

- Two graph types: `y = f(x)` and polar `r(θ)`
- A typed formula is shown as typeset math. Supported input: `+ - * / ^ !`, implicit multiplication (`2x`, `x sin x`), `|abs|`, `sin^2(x)`, `sum(n, 0, 3, ...)`, and the constants `pi`, `e`, `tau` and `phi`
- Range bounds can be expressions (`-2pi`, `pi/2`)
- Built-in presets, random functions, play/stop, loop, and dragging across the graph to play it by hand
- Sound settings for length and tone (bright or soft), plus `.wav` export
- A share link stored in the URL hash, and a dark/light theme
- An interactive D3 globe with searchable country selection and smooth rotation
- Discrete Fourier reconstruction of country outlines with adjustable circles, speed and detail
- SpectrumVerse52 casts for Bands 1–17, Band α, Informational 1, the Band 1 remake and the Set Brackets recommendation, with 55 searchable characters and customizable, antialiased morph loops
- Eight Christmas math functions synchronized to a generated public-domain holiday tune
- Four original arrangements of public-domain Christmas carols, selectable in the player
- Six playable arcade modes: Suika Math, Math 2048, Slash the Proof, Sigma Sling, Vector Drift and Orbit Keeper
- Matter.js rigid bodies, polygon clipping, custom vector forces and N-body gravity power the games
- Canvas games support pointer/touch controls, keyboard controls where relevant, sound effects and saved high scores

## Run locally

Manim.js is included as a git submodule. Clone with:

```sh
git clone --recursive git@github.com:hoanghaihung3012/mind-math-play.git
# or, in an existing clone:
git submodule update --init
```

Serve the folder over HTTP. ES modules don't load from `file://`.

```sh
npm start            # npx serve on http://localhost:5173
# or
python3 -m http.server 5173
```

Run the focused morph geometry tests with `npm test` (Node's built-in test runner).

## Symbol band reference

Character names, glyph spellings and band titles follow the [Math Symbols Band episode list](https://math-symbols-band.fandom.com/wiki/Episodes) and [character reference](https://math-symbols-band.fandom.com/wiki/Characters) for [SpectrumVerse52](https://www.youtube.com/@SpectrumVerse52). Presets use each band's featured cast; original and flashback characters are also available in the library for customization. Band 7 uses Partial (`∂`) from the 1–16 compilation, while the original Function Symbol (`f(x)`) remains selectable.

ALL BANDS plays each band's loop in order, preserving returning characters and the correct band color. Shuffle customizes the loops; Reset restores the reference casts. Multi-character designs such as `log`, `^^` and `s(n)` are fitted to the canvas without clipping. STIX Two Math and Noto Sans Yi provide the mathematical and stylized glyphs.

## Project layout

```
index.html                       site entrypoint
home/                            homepage styles and language switch
function-sound/                  Function Sound page, UI, graph and audio
fourier-drawing/                 Fourier country drawing page
symbol-bands/                    symbol library and morphing studio
christmas-math/                   Christmas graph page and audio controls
math-games/                       physics-based math arcade and Suika Math
shared/css/base.css              shared base styles
shared/js/parser.js              shared formula parser and MathML renderer
assets/images/                   logos and illustrations
assets/audio/                    music tracks
assets/data/                     local map geometry
scripts/generate_christmas_tracks.py reproducible synth fallback
vendor/Manim.js                  git submodule (JazonJiao/Manim.js)
vendor/d3                        local D3 and TopoJSON runtime
vendor/matter.min.js             local Matter.js rigid-body runtime
```

## Deploy

Live site: https://hoanghaihung3012.github.io/mind-math-play/

GitHub Pages deploys automatically on every push to `main` using
[the Pages workflow](.github/workflows/pages.yml). It checks out the pinned
Manim.js submodule and publishes only the site's runtime files. No build or
package installation is required.

In the repository's **Settings > Pages**, select **GitHub Actions** as the source.
The workflow can also be run manually from the **Actions** tab.

The site is fully static and can also be hosted on Netlify or similar hosts
that check out submodules.

# Mind Math Play

Type a formula and hear its graph. As the variable sweeps its range, the function's value becomes pitch: low values play at 100 Hz and high values at 2000 Hz.

The homepage opens four playable experiences: Function Sound, Fourier Transform Drawing, Math Symbol Bands and Math in Christmas. Pages support English and Vietnamese, with the selected language saved locally. Built with plain HTML, CSS and JavaScript. The Function Sound graph is a [p5.js](https://p5js.org) sketch that uses animation helpers from [Manim.js](https://github.com/JazonJiao/Manim.js). Fourier Transform Drawing uses [D3](https://d3js.org), TopoJSON and Natural Earth geometry from `world-atlas`. Math Symbol Bands also uses D3 to trace glyph outlines for canvas morphing.

## Features

- Two graph types: `y = f(x)` and polar `r(θ)`
- A typed formula is shown as typeset math. Supported input: `+ - * / ^ !`, implicit multiplication (`2x`, `x sin x`), `|abs|`, `sin^2(x)`, `sum(n, 0, 3, ...)`, and the constants `pi`, `e`, `tau` and `phi`
- Range bounds can be expressions (`-2pi`, `pi/2`)
- Built-in presets, random functions, play/stop, loop, and dragging across the graph to play it by hand
- Sound settings for length and tone (bright or soft), plus `.wav` export
- A share link stored in the URL hash, and a dark/light theme
- An interactive D3 globe with searchable country selection and smooth rotation
- Discrete Fourier reconstruction of country outlines with adjustable circles, speed and detail
- Four customizable symbol bands with smooth, antialiased contour morphing loops, soft glow, and pause/speed controls that preserve the current shape
- Eight Christmas math functions synchronized to a generated public-domain holiday tune
- Four original arrangements of public-domain Christmas carols, selectable in the player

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

## Project layout

```
index.html                       site entrypoint
home/                            homepage styles and language switch
function-sound/                  Function Sound page, UI, graph and audio
fourier-drawing/                 Fourier country drawing page
symbol-bands/                    symbol library and morphing studio
christmas-math/                   Christmas graph page and audio controls
shared/css/base.css              shared base styles
shared/js/parser.js              shared formula parser and MathML renderer
assets/images/                   logos and illustrations
assets/audio/                    music tracks
assets/data/                     local map geometry
scripts/generate_christmas_tracks.py reproducible synth fallback
vendor/Manim.js                  git submodule (JazonJiao/Manim.js)
vendor/d3                        local D3 and TopoJSON runtime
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

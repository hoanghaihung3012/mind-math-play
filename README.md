# Mind Math Play · Function Sound

Type a formula and hear its graph. As the variable sweeps its range, the function's value becomes pitch: low values play at 100 Hz and high values at 2000 Hz.

Built with plain HTML, CSS and JavaScript. The graph is a [p5.js](https://p5js.org) sketch that uses the animation helpers from [Manim.js](https://github.com/JazonJiao/Manim.js): `Arrow` for the growing axes, `Timer2` for the eased curve draw-in, and `frames()`.

## Features

- Two graph types: `y = f(x)` and polar `r(θ)`
- A typed formula is shown as typeset math. Supported input: `+ - * / ^ !`, implicit multiplication (`2x`, `x sin x`), `|abs|`, `sin^2(x)`, `sum(n, 0, 3, ...)`, and the constants `pi`, `e`, `tau` and `phi`
- Range bounds can be expressions (`-2pi`, `pi/2`)
- Built-in presets, random functions, play/stop, loop, and dragging across the graph to play it by hand
- Sound settings for length and tone (bright or soft), plus `.wav` export
- A share link stored in the URL hash, and a dark/light theme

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

## Project layout

```
index.html          page markup; loads p5 + Manim.js, then js/app.js
css/style.css       theme tokens and the responsive layout (phone / desktop)
js/parser.js        formula -> AST -> closure (no eval), plus MathML output
js/sound.js         sampling, pitch mapping, sweep rendering and WAV export
js/graph.js         p5 sketch: grid, Manim.js axes, gradient curve, playhead, scrubbing
js/app.js           UI state, presets, audio playback, share and theme
vendor/Manim.js     git submodule (JazonJiao/Manim.js)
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

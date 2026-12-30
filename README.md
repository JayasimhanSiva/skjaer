# SKJÆR Field

A concept website for a speaker you leave outside. One day on a rock by the sea, from first light to midnight, told as one unbroken camera journey.

**See it live: https://jayasimhansiva.github.io/skjaer/**

[![SKJÆR Field at dawn](preview/dawn.jpg)](https://jayasimhansiva.github.io/skjaer/)

| Rain | Midnight |
|---|---|
| ![Rain on the metal](preview/rain.jpg) | ![The speaker at midnight](preview/night.jpg) |

Scroll slowly: the camera moves from hour to hour without a cut. Whoever prefers finished still pictures can stop the camera, in the menu or with [`?motion=less`](https://jayasimhansiva.github.io/skjaer/?motion=less) in the address. If the device asks for less movement, the first screen offers it, too.

## How it is made

- React 19 and Vite, prerendered to HTML, so words and pictures are there before any script runs
- GSAP and Lenis for scroll and motion, WebGL shaders for light, water and rain
- Speaker, rock and sea modelled and rendered in Blender
- Separate pictures and films for wide and upright screens, in sizes from phone to 4K
- A slow line gets a lighter set of the camera moves, and a file that does not come is asked for again
- The camera can be stopped at any time; no tracking and no requests to other websites

## Run it

```
npm install
npm run dev        # http://localhost:5104
npm run build      # writes the page to dist/
npm run preview    # serves the published page from docs/
```

| Folder | What is in it |
|---|---|
| `src/hours/` | the hours of the day: `index.jsx` (words and stills), `live.js` (what moves), `style.css` |
| `src/core/` | scroll, clock, the picture loader, the camera films and WebGL |
| `src/ui/` | header, menu and bag |
| `docs/` | the published page with its pictures, films and fonts |

## Please note

SKJÆR is a design concept, not a real company. Nothing is for sale, and prices and terms are samples. Licences of fonts and material: [CREDITS.md](CREDITS.md).

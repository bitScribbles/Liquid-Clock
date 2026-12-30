# Liquid Clock

A liquid analog clock by bitScribbles: two hands (or the time in digits) over living liquid, moving sand or starlight, with a surge every minute, a spin on the hour, a gathering at midnight and bubbles at New Year. Drag a finger to stir it.

Live at https://liquidclock.bitscribbles.com

## How it's built
Plain files, no build step, served as they are from `main` by a Cloudflare Worker:
- `index.html` — everything: WebGL for the liquid, a 2D canvas for the hands, face and digits, the settings panel and About.
- `sand.js` — the sand (Material → Sand): the grains' movement and drawing, in WebGL 2 on its own canvas. `index.html` tells it the time and the colours.
- `stars.js` — Starlight (Material → Starlight): the sky, the blades of light that light it, the minute's redrawing, the small events and the jump, in WebGL on its own canvas.
- `bubbles.js` — New Year in the liquid: the bubbles, the tune's timing, and playing its sound (`new-year.mp3`, made by `design/new-year-sound.py`; the sand's is `new-year-sand.mp3`, by `design/new-year-sand-sound.py`, and what the sand does is `SNY` in `index.html`; Starlight's is `new-year-stars.mp3`, by `design/new-year-stars-sound.py` with the orchestra in `design/new_year_orchestra.py`, and its picture is in `stars.js`).
- `clocks.js` — choosing a clock: the Clocks tab, the maker (material, face, colour, motion) and My clocks, up to six whole clocks in this browser's `lc.clocks`. `pictures/` has the three materials as they come.
- `reminders.js` — Nudges: the list in Settings, the words on the clock, and telling [Float](https://bitscribbles.com/upnext.html#float) (bitScribbles' server) when to send each. The words never leave the browser.
- `count.js` — the monthly count: what it sends, where it asks first, and its notice and switch.
- `sw.js` — the service worker that lets the clock open offline, and writes a nudge's notification when Float's push arrives. Bump `CACHE` with each release.
- `manifest.json` and the icons (`icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png`, `favicon.png`), made by `design/make-icons.py` from `design/liquid-icon.svg`.
- `share.png` — the picture a link to the clock shows when it's sent to someone (the `og:` lines in `index.html`).
- `fonts/` — the brand fonts, self-hosted (SIL Open Font License, see `fonts/OFL.txt`).
- `lib/gpu-io.min.js` — Amanda Ghassaei's [gpu-io](https://github.com/amandaghassaei/gpu-io) (MIT, `lib/gpu-io-LICENSE.txt`), the published build, unchanged. It runs the fluid (Stir) in the clock's own WebGL context.

## Working on it
- Changes go on a branch and a pull request; merging to `main` publishes.
- Bump `VERSION` in `index.html` **and** `CACHE` in `sw.js` on the branch, with an entry in `CHANGELOG.md`. The last number is for fixes, the middle one for features.
- Checks: `cd checks && npm install` once, then `python3 checks/check.py`, `python3 checks/sand.py`, `python3 checks/wave.py`, `python3 checks/stars.py`, `python3 checks/seconds.py`, `python3 checks/clocks.py`, `python3 checks/reminders.py`, `python3 checks/count.py`, `python3 checks/newyear.py`, `python3 checks/newyear_sand.py`, `python3 checks/newyear_stars.py`, `python3 checks/update.py` and `python3 checks/embed.py` (they can run together) from the repo root (needs Python Playwright with Chromium).
- Previews in the address: `?t=23:59:30` to fake a time (midnight), `?hour` for the minute before the next hour (the spin), `?newyear` for the last minute of the year.
- `?embed` is the clock as a guest in another page: the Liquid Clock card on [bitscribbles.com/apps](https://bitscribbles.com/apps) uses it, so changing what it listens for or answers means changing that page too (see "guest" in `index.html`).

## Licence
MIT — see `LICENSE`. The names "Liquid Clock" and "bitScribbles" and the logos aren't covered by it (said in `LICENSE` too, from 1.15.0).

The fonts are under the SIL Open Font License (`fonts/OFL.txt`, linked from About → Credits). The liquid background's domain warping follows Inigo Quilez's article (https://iquilezles.org/articles/warp/), credited in About. The fluid runs on gpu-io by Amanda Ghassaei (MIT, `lib/gpu-io-LICENSE.txt`), also credited in About. The sand is our own code. There's no other outside code. New Year's sound is our own, playing a traditional tune; Starlight's orchestra is made with the MuseScore General instruments (MIT, `lib/musescore-general-LICENSE.txt`), credited in About.

# Changelog

One entry per version. The version is `VERSION` in `index.html`; it shows in About and in the feedback email's subject.

## 1.42.0 — unreleased
The clock counts that it's used (Hugh; the same as Metronome 1.11.0).
- **Once a month, each device adds one to a total** kept by Float: how many devices, how many new, in which countries. It sends the app's name, the time zone (only its country is kept) and whether it's the first time. No id, nothing about the person or their clocks. `count.js`.
- **A notice says so first**, over the bottom of the clock, with OK and Don't count me; nothing is sent on the day it's first shown unless someone taps OK. **In Europe it asks first**, as it does when the place isn't known or the browser asks sites not to share (Global Privacy Control).
- **The switch is in Settings**, under Counting devices, with what a count sends. About's privacy words changed to match.
- The clock shown inside another page (`?embed`) never counts. `checks/count.py`.

## 1.41.1 — 30 December 2026
- **Starlight's hilts simply cross.** The black disc where they meet is gone (Hugh, for a fan of Starlight who didn't like it). The centre still opens Clocks. The material's starting picture is retaken without it.
- `checks/seconds.py` settles the sand itself before counting grains, as it failed now and then when few frames were drawn.

## 1.41.0 — 30 December 2026
Help, and a shorter About (Hugh: "maybe we need a dedicated Help section to describe how all the new settings work. Then we could probably shorten About?").
- **Help** is a fourth tab: fourteen questions in three groups (Making a clock, What it does, On your phone or desk), each opening to a few lines, and a way to ask.
- **About** keeps sharing, What's new, how the clock began, privacy, feedback, the disclaimer, and the credits and licences, folded away word for word. It's about a quarter as long. The long descriptions of how each material moves are gone.
- **What a nudge sends** moved from About to Settings, under Nudges, unchanged: people see it before they turn one on. About points there.
- On the narrowest screens the tabs sit closer together, and take a second row with large text.

## 1.40.1 — 30 December 2026
Four fixes from a cold review of 1.40.0 (Hugh: "Please."), and three from Hugh's own use of it.
- **Deleting never loses a clock.** Deleting the saved clock that was showing wrote it over an unsaved one in the same material. Now the material goes on as it was left, and Undo brings the deleted clock back, showing.
- **New Year's sound says when:** "On New Year's Eve, open the clock and touch it once". See it says so when Sound is off, and when it ends, or the centre is touched, it goes back to Moments.
- **"Start a new one" is new.** A material starts afresh once its look is saved. A look that hasn't been saved is still remembered.
- **Black pictures.** In Sand and Starlight, a clock's small picture came out black whenever it was taken in a frame the calm clock skips (it draws every other one). The picture now has a frame drawn for it. Pictures already saved black are found when the app opens and drawn from the clock's colours instead, until the clock is next worn and gets a real one; the clock itself isn't touched.
- **Touch has a switch,** kept with each clock like Parallax and Deep. Off, only the centre does anything. On for everyone to begin with.
- **Midnight has a switch,** yours rather than a clock's, like On the hour. Off, twelve passes like any other hour, and the day's mix or sky waits until the clock is next opened rather than jumping. New Year isn't affected. See it still shows it, and On the hour's now does too when that is off.
- **"Touch and depth"** in place of "Every day", the other half of Motion.
- **Sideways,** the first Clocks screen no longer breaks "Liquid" across two lines.

## 1.40.0 — 30 December 2026
A new way to choose a clock: material, face, colour, motion (Hugh: "how the user chooses the clock they want to experience", and of the study, "let's build this").
- **One window, three tabs.** The centre opens Clocks, Settings and About. Clocks has the three materials, each as it was left.
- **A material opens on the clock itself,** with four steps and only what that material has. **Face:** Hands, Digits or Stacked, and their details. **Colour:** the material's palettes, then one part at a time, by tapping it on the clock or its name; colours that suit it, a mixer for any other, and Surprise me. **Motion:** Every day (touch, Parallax, Deep) and Moments (On the hour, Midnight, New Year), each with See it. Undo goes back a step at a time.
- **New Year's sound is beside New Year,** under Moments, and no longer in Settings.
- **My clocks** keeps up to six whole clocks, each with a name and a picture. One tap puts one on, and another changes it. Changes to a saved clock wait for Save. Edit renames and deletes, with Undo.
- **Settings** is what belongs to the person: 24-hour time and Nudges.
- **Nothing is lost.** Each material keeps the palette and options it had. Palettes already made become clocks, in the material they were used in. What was showing stays. The form with nine colours is gone.
- **Starlight:** the hour, the minute and the seconds each have a colour of their own (Hugh: "Changing the hand colour doesn't seem to have much effect": it had none). A clock made from Twin suns keeps both its blades' colours. Black as the tips colour no longer spoils the picture.
- `clocks.js`, `pictures/` (the materials as they come), `checks/clocks.py`.

## 1.39.1 — 29 December 2026
A more ominous midnight in Starlight (Hugh: "can that planet look a bit more ominous?").
- **A dark world in place of the black hole,** at midnight and at New Year: nearly black, lit from behind with a thin bright edge, its rings tilted. Cracks of light, in the colour of the blades, spread over it as twelve comes nearer. They stay faint behind the countdown's numbers.
- **Fixed: a seam in its rings,** on the left, where their texture didn't meet itself.

## 1.39.0 — 29 December 2026
Seconds as dots, for Digits and Stacked (Hugh, on the study: "Glide! Build it.").
- **Dots:** sixty faint dots stand round the time, a little larger every five, as on the face of the hands. One brightens each second, and they dim again in a quick sweep as the minute turns. In the sand they're small heaps that turn pale; in Starlight, small stars.
- **Glide** is the name for the dot that travels round, as before, and it's still what everyone starts with.
- **Settings:** Seconds is now Off, Glide or Dots in place of a switch. Each material remembers its own.

## 1.38.0 — 29 December 2026
New Year in Starlight, with an orchestra (Hugh, on the study: "Open the PR").
- **The last minute of the year:** the markings drift off as stars, one a second, while a black hole slowly opens at the centre. For the last ten seconds stars rush in and make each number inside it.
- **Midnight:** a star explodes out of the black hole and a new sky opens. The stars gather into the new year and are joined up, as a constellation.
- **Auld Lang Syne:** each note sets off a far-off starburst and brings back a marking. The bursts are small for the horn, larger with the strings, and largest with everyone. After a minute the ordinary clock is back.
- **Its own sound,** `new-year-stars.mp3`: a low hum that builds, bells for the countdown, everything drawn in, then a blast in two blows ("Big blast"), and an orchestra that grows from one horn ("Lone horn"). The players are the MuseScore General instruments (MIT; credited in About). It's fetched only with New Year sound on and the material Starlight.
- **Fixed: New Year in the sand could play without moving the sand.** On a slow connection an update could arrive in halves, a new page with the old `sand.js`, which knows nothing of New Year. The clock now starts again by itself when a new version takes over: at once if it hasn't been touched, or else the next time it's out of sight.
- **New Year sound** and **See New Year now** show for every material. Tapping doesn't jump to hyperspace during New Year. With reduce motion the stars fly much less, and midnight's flash is softer.
- The clock on the website keeps its ordinary midnight.

## 1.37.0 — 29 December 2026
New Year in the sand, with gongs (Hugh, on the study: "Gong! Build it.").
- **The last minute of the year:** the markings crumble one a second, and the plate trembles more and more. From ten, each number is a heap of sand. A blow from under the plate throws it flat, and it gathers into the next.
- **Midnight:** the hammer falls by itself. Its lava runs out to the edges and back, with the new year standing white-hot in it.
- **Auld Lang Syne:** each note sounds the plate and shakes the sand into a new pattern, a higher note drawing finer lines, and brings back a marking. After a minute the ordinary clock is back.
- **Its own sound,** `new-year-sand.mp3`: thumps, a hiss of grains, a rumble for the lava, and the tune on tuned gongs. It uses the same New Year sound switch, and is fetched only with that on and the material Sand.
- **New Year sound** and **See New Year now** show for Liquid and Sand. Tapping doesn't bring the hammer down during New Year. With reduce motion the sand is thrown much less, and there's no lava.
- Starlight and the clock on the website keep their ordinary midnight.

## 1.36.0 — 29 December 2026
A bubbly New Year in the liquid (Hugh: "Bubbles for the effect, and bubbles for the countdown and auld lang syne tune."; on the sound, "With the Quantum Tree Carol of the Bells sounded so much better.").
- **The last minute of the year:** the markings float off as bubbles, one a second. From ten, bubbles gather into each number inside a big one, which pops at midnight and lets the new year's colours out.
- **Auld Lang Syne:** its verse and chorus have 56 notes, and each one's bubble puts back a marking. The last chord brings 12, 3, 6 and 9. The year stands in bubbles meanwhile. After a minute the ordinary clock is back.
- **Hands, Digits and Stacked** all have it. In digits the time comes apart into the bubbles and forms again from them, and the 60 markings stand round it. Cut-out opens to the whole liquid for the two minutes, then closes again. With reduce motion there are fewer, slower bubbles.
- **New Year sound** (Settings → Moments, off to start): soft pops, and bells after the Quantum Tree's. It's a recording, `new-year.mp3`, fetched only by a clock with the switch on, and then kept for offline. The clock needs one touch after opening before it may play; if it had none, "Tap for the sound" shows, and the tune joins in at the right place.
- **See New Year now**, beside it, plays the two minutes at any time, then goes back to the real time. Nudges wait meanwhile.
- Liquid only. Sand, Starlight and the clock on the website keep their ordinary midnight.

## 1.35.0 — 29 December 2026
Lights is taken out (Hugh: it "will feel like Christmas, but won't really be relevant for the rest of the year").
- **Material** is Liquid, Sand or Starlight again. Lights, its other side and its five palettes (Fairy lights, Candlelight, Holly, Sherbet and Frost) are gone, with `lights.js`. The code is in the history, last at 1.34.0.
- **A clock left on Lights** opens on the liquid, with the palette and options it had before. One of the five palettes in use with another material gives way to that material's first palette. Palettes of your own stay, including any started from one of the five.
- Its What's new entry is gone too, and nothing takes its place, so no dot appears for this.

## 1.34.0 — 29 December 2026
Material centred, and the Home Screen how-to where people can find it (Hugh: "Materials section should be centered on devices. And it needs 'add to Home Screen' how-to videos like the others.").
- **Material:** the four choices fill the row under "Made of", so they sit centred on a phone, a tablet and a computer.
- **Add to your Home Screen** is a row in the card at the top of Settings (in a browser tab) and of About (always, so an installed clock can show someone else how). It opens the steps with the video already playing. The videos were in the welcome and behind About's How to install, both easy to miss, and never in the installed clock.
- The videos are still for an iPhone in Safari 27 or later, or in Chrome. Other devices get their own written steps.

## 1.33.0 — 29 December 2026
Share Liquid Clock (Hugh: sharing the apps wasn't simple to find).
- **First in Settings and in About:** one tap opens the device's share sheet with a short line and the clock's address; where there's no share sheet, the link is copied.
- **Show a code**, under it: the address as a QR code for someone beside you, with Copy link.
- **Links have a preview.** A link sent to someone now shows a picture of the clock, its name and a line about it (`share.png`, not cached offline).

## 1.32.1 — 26 December 2026
Lights: a drag turns the lights off (Hugh: "Dragging should turn the lights off though.").
- **Drag over the bulbs and they go out,** in the hands or digits, the dial and the strings, and the wall goes dark with them. Three to five seconds after your finger has passed, they flicker back on one by one, so the time is never gone for long. They still swing. With reduce motion they fade out and in.
- The other side is unchanged: the vines draw back from your finger, and dead bulbs glimmer near it.

## 1.32.0 — 26 December 2026
Lights, a fourth material with two sides (Hugh, from ideas for Stranger Things: "Stranger Things 1.", and of the study, "Build it").
- **Material → Lights:** the hands or digits are coloured bulbs on old wallpaper, which they light. Strings of them hang above and below. The seconds are small bulbs round the dial that light one after another. Bold and Fine, Digits and Stacked, face markings, 24-hour time and the seconds all work.
- **Tap, away from the centre,** to cross over. The bulbs flicker out, and the wall burns away from under your finger. On the other side the same clock is made of vines, with ash in the air and red lightning in the clouds. Tap again and the wall grows back and the bulbs come on. One at a time, and none in the minute either side of midnight.
- **Drag** to set the bulbs swinging. Over there, the vines draw back from your finger, and dead bulbs glimmer near it.
- **On the hour** the wall slowly cracks open through the minute before, twelve bulbs flare in turn, and it heals through the minute after (off with Spin on the hour). **At midnight** the clock crosses by itself, twelve seconds before, and comes home ten seconds into the new day.
- **Five palettes** in a Lights group: Fairy lights, Candlelight, Holly, Sherbet and Frost. They work with the other materials, and every other palette works with Lights: its brightest colours become the bulbs, and its swirl tints the paper.
- Parallax lifts the lights off the wall. Deep and Cut-out don't apply. Lights keeps its own palette and options, as the others do.
- Lightning never comes more than once every two seconds. With reduce motion it's a slow glow, the two sides fade into each other, and nothing flickers.
- Battery: 30 pictures a second while calm. A phone that can't keep up gets a softer picture.

## 1.31.1 — 24 December 2026
Starlight's explosion is one of its stars (Hugh: "Explosion should just be a star somewhere on the screen. Random, really.").
- **Any star you can see can explode,** wherever it is on the screen, even behind the hands or digits, which stay on top. It swells for a second, then goes in a flash with sparks and a small cloud of fire that cools and fades. Each is a different size, and that star is gone afterwards. It used to be a larger cloud in a place kept clear of the time.

## 1.31.0 — 24 December 2026
Starlight's sky answers the clock (Hugh: "starlight seems to be missing something", and of the study, "Build it.").
- **The clock lights the sky.** The gas near the hands or digits glows in their colours, bends round them, and curls behind the hands and the seconds' comet. Planets catch the light, and the comet's as it passes.
- **Each new minute is redrawn, pixel by pixel.** With digits, the old ones' pixels go out by chance while the new ones' light up, over about five seconds; digits that don't change stay still. The minute hand is redrawn from its hilt to its tip in about four, a short stretch at a time, so it can always be read. A soft swell of light drifts out through the gas. (A wipe and a ring came first, and were too mechanical.)
- **Small things happen between taps,** about every two minutes, clear of the time: a shooting star, five small ships passing through and, about four times an hour, an explosion that lights the gas and planets round it. None in a jump, at midnight or while the hour turns.
- With reduce motion the minute simply changes and nothing passes by; the light stays.
- `STARS.event('star' | 'ships' | 'boom')` plays one, for checking.

## 1.30.1 — 23 December 2026
Sand on larger screens (Hugh: "on a larger screen the second hand looks a bit disconnected from the rest of the sand. Can it be more organic?").
- **The seconds are part of the sand now.** They were a solid, pale tadpole in an empty groove. Now it's a loose little heap that draws the sand beside it in behind, with a trail that wanders, thins and turns to the plate's own colours. The sand wanders back after it has passed. The same with digits, and on every screen.
- **No more ribs.** On big screens the tightest ridges slowly grew even ribs, like a spring. The blur that measures how steep the sand is turned the finest ripples upside down, so they grew instead of settling; its new weights can't.

## 1.30.0 — 23 December 2026
Starlight, a third material (Hugh: "I want a third material but I want it to be linked to a movie or film I love … Star Wars!", and of the study, "I love it all").
- **Material → Starlight:** deep space, with drifting stars, glowing gas, and a world in most skies: a planet, twin suns, a ringed planet or a moonrise. The hands are blades of light with small metal hilts; Digits and Stacked glow the same way. The seconds are a comet. Bold and Fine, face markings, 24-hour time and the seconds all work.
- **Tap, away from the centre:** a jump to hyperspace from under your finger, to arrive under another sky five seconds later. One at a time, and none in the minute either side of midnight. Drag to look around.
- **On the hour** the stars wheel round the clock one way, then back. **At midnight** a black hole draws them in, holds for four seconds, then lets them go under the new day's sky. Each day has its own, from twenty-five chosen by eye.
- **Five palettes** in a Starlight group: Deep blue, Twin suns, Forest moon, Dark red and Violet. They work with the liquid and sand, and every other palette works with Starlight: its background is taken down to night and its tips colour lights the blades.
- Parallax lets you look around as you tilt. Deep and Cut-out stay with the liquid (and Deep with sand). Starlight keeps its own palette and options, as Sand does.
- With reduce motion, a tap fades to the next sky, the stars barely drift and the hour turns gently.
- Battery: 30 pictures a second while calm, and the gas is redrawn only every fourth. A phone that can't keep up gets a softer sky.
- `?embed` accepts `{lc:{mat:'stars'}}`. New `stars.js` and `checks/stars.py`.

## 1.29.0 — 23 December 2026
A tidal wave for the liquid (Hugh, on the sand's hammer blow: "I love it! Can we do some similar with the liquid? Tap to tidal wave?").
- **Tap the liquid, away from the centre:** a foaming crest rolls out from under your finger to the edges, the sea holds, then draws back: five seconds in all, as with the hammer blow. It leaves the colours in a new mix, which stays until the next wave or until the clock is opened again.
- The clock rides the wave, bending with the water, and turns white under it so the time stays clear in every palette, with digits and with Cut-out.
- One wave at a time, and none while midnight has the colours. The centre still opens Settings, a drag still stirs, and the tap that closes Settings or a nudge doesn't raise a wave. With reduce motion there's no wave: the new mix fades in.
- How: `tideAt()` and `tideStep()` time it; `TIDE` draws the sea over the finished liquid and clock, in its own shader, so nothing costs more when there's no wave. Not on the card on bitscribbles.com. New `checks/wave.py`.

## 1.28.0 — 22 December 2026
A hammer blow for Sand (Hugh: "a dramatic smash on an anvil created a dramatic effect of spreading lava to the edges of a volcano … and back, and that changed the pattern. Can we mimic something similar with a tap?").
- **Tap the sand, away from the centre:** the sand is thrown out from under your finger, lava runs to the edges, holds, then draws back: five seconds in all (Hugh, after seeing it at under three: "Slow it down a bit. 5 seconds?"). The sand settles into the next pattern behind it. The time turns white-hot in the lava, so it stays clear in every palette, and springs back if it's knocked.
- One blow at a time (so it can't flash quickly), and none while midnight has the sand. The centre still opens Settings, a drag still stirs, and the tap that closes Settings or a nudge isn't a blow. With reduce motion there's no lava: the pattern simply changes.
- How: `strike()` in `sand.js`; `LAVA` gives the lava's reach to all three shaders. Not on the card on bitscribbles.com.

## 1.27.1 — 22 December 2026
- **`?embed`: the page around the clock can pass on drags** (Hugh, on his iPhone in Safari and Chrome: "Still no stir"). On a real iPhone, drags on the clock in its frame on bitscribbles.com didn't stir it. We couldn't reproduce that in Chromium. The page now catches the drags itself and sends each step as `{lc:{stir:[x0,y0,x1,y1,seconds]}}`, in the frame's own pixels.

## 1.27.0 — 22 December 2026
The clock can run inside another page, for the Liquid Clock card on bitscribbles.com/apps (Hugh: "Perfect! Let's build it"). Nothing changes for anyone using the clock itself.
- **`?embed`:** only the clock, with no settings, welcome, nudges, wake lock or offline copy. It neither reads nor saves settings, so a visitor's own clock is left alone.
- A drag on it stirs and never scrolls the page around it.
- The page around it sends `{lc:{mat,clock,run}}`: liquid or sand; hands, digits or stacked; run or pause. The clock answers `loaded`, `ready` (it's drawing) and `mat` (which material it's showing, as the sand needs WebGL 2). Its hands sweep round from ten past ten, where the site's still picture has them.
- New `checks/embed.py`.

## 1.26.1 — 22 December 2026
- **Focus ring cut off on the left** (Hugh, on his iPhone: "The left edge of the box gets cut off"): the scrolling part of Settings and About clipped it. It now has the same room on the left as on the right, so the ring is whole round everything there.
- Nudges: the time sits at the left of its box on iPhone, like the words above it (iPhone centres it by itself).

## 1.26.0 — 22 December 2026
Nudges (Hugh: "now that we have Float could we have that trigger a reminder"; the name is his too, as in Clear Tracker and Notelets).
- **Nudges**, a new section in Settings: up to 20 reminders in your own words, each once, daily or on chosen days, with a switch. A once turns itself off afterwards.
- They arrive as notifications, with the clock closed too, sent by Float (needs Float 0.10.0). On iPhone and iPad only from the Home Screen app; in the browser there, Settings says so and shows how to install.
- **On the clock:** if it's open, the words also appear on it until touched. This part needs no server or permission.
- **Private:** Float gets each one's time and days, the push address and the time zone, never the words. About says so.
- Not an alarm: silent mode or a Focus can quiet it, and Settings says so. (Hugh ruled out a sounding alarm on the web, as it would need a touch first.)
- New `reminders.js`, a push handler in `sw.js`, and `checks/reminders.py`.

## 1.25.1 — 22 December 2026
- **Motion on iPhone and iPad** (Hugh: "I need to turn them off and on again"): with Parallax or Deep on, the first touch after opening now brings up the phone's own question. It was asked at the start of a touch, which iPhone refuses. The question itself still comes each time the app is opened afresh: iPhone doesn't remember the answer for a web app.

## 1.25.0 — 22 December 2026
Parallax and Deep for Sand (Hugh: "What about parallax, deep, and cut out?").
- **Parallax:** as you tilt, the light swings across the sand, higher heaps shift further than the plate, and the time shifts furthest.
- **Deep:** steeper light, longer shadows that also fall on the sand behind, more and larger glints, and a slightly brighter plate in dark palettes so the shadows show. The light follows the tilt here too.
- Both are only in the drawing (`draw()` in `sand.js`); the grains themselves don't move for them. Both start off, and each material keeps its own (`STYLE.kept`). Cut-out stays with the liquid.

## 1.24.1 — 22 December 2026
The time sits in the sand, and two fixes for the Home Screen app held upright (all from Hugh's iPad).
- **Sand, Digits and Stacked:** no more dark block around the time. The sand used to keep out of a box round the figures; now a still line runs round their own outline, close in, and the pattern's lines run into it (`outline()` in `sand.js`). Hands already had this shape of margin and are unchanged.
- **Settings was half off the left edge.** The panel was drawn half its width to the left of where it belonged, with its blur left behind in the right place. It's now centred by its margins, has no transform once open, and its background is solid rather than 97% with a blur behind.
- **A black strip along the bottom.** An upright Home Screen app opens one status bar short of the screen ([WebKit 301108](https://bugs.webkit.org/show_bug.cgi?id=301108)); the page now asks for the screen's full height there, so the clock should fill it.
- Palette swatches in a row line up when one has a two-line name.

## 1.24.0 — 21 December 2026
The clock moves with the liquid (Hugh, after trying the sand: "The clock and hands move with the sand. That isn't the same with the liquid").
- **Stir carries the clock too:** the hands, second hand, markings, digits and Cut-out's windows bend and swirl with the liquid, then flow back into place about three seconds after the finger lifts. Only a finger moves them: the hourly spin and midnight leave the time where it is.
- How: the fluid keeps a second map, for the clock, that heals sooner than the colours' (`cmap`, `FL.clockOn()`). While it's in use the clock's canvas is laid on in WebGL, read through that map (`lay`); the rest of the time it's its own canvas on top, as before. The liquid is still drawn at half size. Parallax's shadow fades while the hands are bent.

## 1.23.0 — 21 December 2026
Sand (Hugh: "more like the sands from the Rings of Power … as an option", after the show's opening titles).
- **Material**, a new section in Settings: the clock is made of **Liquid** or **Sand**. Liquid is unchanged and stays the default. Parallax, Deep and Cut-out are for the liquid and are put away with Sand. Each keeps its own palette, second hand and face markings (`STYLE.kept`).
- **The sand** (`sand.js`): 170,000 real grains on a phone, moved and drawn on the GPU (WebGL 2, its own canvas, made only when chosen). They gather where a humming plate would be still, in a new pattern each minute, with light, shadows and heaps that slide. The hands, digits or stacked digits are heaps of paler sand with a clear margin; the ring and the seconds (a runner with a trail) follow Face markings, Second hand and Seconds. When a digit changes, only that part of the sand moves.
- **Its moments:** the plate trembles as each minute ends; on the hour the pattern winds round the clock and back; at midnight every grain is drawn into one heap, held for 4 s, then spread into the new day's pattern. Drag to stir.
- **Seven palettes in a new Sand group:** Golden sand, Gold and silver, Autumn wood, Under the mountain, Island sea, Ash and ember, Wild meadow. They work with the liquid too, and every palette works with the sand.
- 30 fps while calm, as the liquid; a device that can't keep up gets fewer, larger grains. Calmer with reduce motion. Without WebGL 2 the clock stays liquid and Settings says so.
- Checks: `checks/sand.py`, beside `check.py`.

## 1.22.1 — 21 December 2026

- Fix: the screen could still dim on iPhone. The clock asked it to stay on only once, as the first finger landed, and never again if the phone refused. It now asks as a touch ends, asks again on every touch while the screen isn't being kept on, and again if the phone drops the request or the page comes back.
- About, "Keeping it on display", says whether the screen is being kept on right now.

## 1.22.0 — 16 December 2026

- Digits: the seconds are the **dot with its wake** again (as 1.16–1.20), in place of 1.21.0's drop. Hugh preferred the dot. Everything else in 1.21.0 stays (bold markings, Your own).

## 1.21.0 — 15 December 2026

- Digits: the seconds marker is a **drop** (round at the front, its tail drawn out behind, along the path) instead of a dot with a wake; in Cut-out it's a window. Hugh: "just a drop … I don't want to diminish the swirling colours".
- **Face markings follow the Hands weight:** with Bold hands, bars for every five minutes (longer at 12, 3, 6, 9), bigger minute dots and Space Grotesk 700 numerals. Fine hands keep the fine markings.
- **Your own:** Colours has two groups, Originals and Your own. Your own holds up to three palettes, each with a name (a text field above its colours) and a two-tap Remove. A new one starts from the palette in use. Saved in `lc.mine`; an older Custom palette (`lc.custom`) carries over as the first. (Hugh dropped the seasonal palettes: they don't suit blended colours.)

## 1.20.0 — 15 December 2026

- Digits: a **24-hour time** switch under Clock. It starts from the region, as before, but phones and laptops don't share their own 24-hour setting with web pages, so it can now be set by hand. (Hugh: the digits showed 12 hours on a phone set to 24.)
- The seconds dot on the Digits and Stacked tiles in Settings is the colour of the numbers, as on the clock, so it isn't mistaken for the teal What's new dot.

## 1.19.0 — 10 December 2026
What's new (Hugh, after Clear Tracker 1.9.0).
- **What's new** card at the top of About: the latest version, its date and a few plain lines, with **Earlier updates** for the ones before (1.18.0, 1.15.0, 1.14.0). Entries live in `WHATS_NEW` in `index.html`; add one for each release people will notice.
- **A quiet cue after an update** (Hugh's pick, A): a small teal dot breathes at the centre of the clock, where you touch, and a dot sits on the About tab, until About has been opened (`lc.seen`). Held still with reduce motion. The centre button's label says there's something new. New people, who get the welcome, never see it; fixes without an entry don't show it.

## 1.18.0 — 10 December 2026
From Hugh's first look on his iPhone.
- **Digits and Stacked flip** when a figure changes, like a split-flap clock: the old top half folds down, then the new bottom half folds over the old (0.6 s; only the figures that change). Not with reduce motion.
- **Cut-out: the seconds dot is a window too**, showing the liquid like the numbers (was a solid dot in the tips colour).
- The Digits tile's dot no longer sits on the numbers; the tiles' numbers are now upright Space Grotesk text (they were slanted on iPhone).

## 1.17.0 — 10 December 2026
Cut-out (Hugh's pick from the digits mock-ups, "could that work with analog as well?").
- **Cut-out**, a switch under Liquid: the palette's background covers the screen and the liquid shows only through the clock. With hands, they're drawn wide (Bold or Fine), with the second hand and a dotted ring as windows too when they're on. With Digits or Stacked, through the numbers; the seconds dot glows in the tips colour.
- With Parallax, the windows shift one way and the liquid behind them the other. No shadow under cut-out hands.

## 1.16.0 — 10 December 2026
Digits, and a tidier Settings (Hugh's idea).
- **Digits and Stacked**: under Clock, pick Hands, Digits (10:24 on one line) or Stacked (the hour over the minutes). The numbers are drawn like the hands, a soft edge that takes on the liquid's colours and a crisper core, and they ripple with it. Bold or Fine.
- **Seconds** (digits only, on by default): a dot glides round the time once a minute, with a faint wake; 15 s is straight right and 30 s straight down, as on a dial. The liquid churns round the time and lights up at the dot.
- 12 or 24 hours follows the phone's region.
- **Settings, rethought**: Clock comes first, as three picture tiles, with only the chosen clock's options below. Then Colours, Liquid and Moments. Anything that was Off or On is now a switch with a one-line hint; On the hour becomes "Spin on the hour". Saved choices carry over.
- Parallax with digits shifts the time over the liquid (no shadow under the numbers yet).

## 1.15.0 — 23 November 2026
A tidier clock (Hugh's clean-up).
- **Paris dawn is gone** (Hugh: "no one understood anyway … I guess I'm a super fan"), with its rounds, light, white and orange screens, the next-dawn time in About and the `?dawn` preview.
- **Drops are gone**: On the hour is Spin or Off (anyone who had Drop gets Spin).
- **New Year** plays as an ordinary midnight for now; its own moment, made from the liquid, is still to be designed (it used to be built from drops). The `?newyear` preview is gone.
- **Edges: Ink is gone** (Hugh: too ugly to be usable), and with it Seine's maroon outlines.
- **Parallax and Deep are two settings** under Liquid, each Off or On (was one Depth setting: Off, Parallax, Deep). Deep no longer needs Parallax. Either asks for motion access. Saved choices carry over.
- **Midnight's knot is bigger**, so the hands at 12 cover less of it.
- `?hour` now starts a minute before the next hour (not midnight), so the whole spin shows.
- Tidied: the old midnight churn, the white, orange and black screens, the unused "Touch the centre" hint, and the shader's drop code (lighter on the GPU).
- LICENSE says the names and logos aren't covered, and names the fonts' and gpu-io's own licences.

## 1.14.0 — 23 November 2026
- **Stir** (Hugh found the fluid simulations; gpu-io was the pick). Drag a finger across the liquid and the colours swirl after it, then slowly settle. A small, real fluid moves the clock's own colours, like marbling. Drags that start on the settings or the welcome screens don't stir. When nothing is moving, the fluid rests and costs nothing.
- **On the hour: Spin, now with real fluid.** The same turn (counterclockwise from the centre out to the minute ring before the hour, clockwise from the edge back in after), but the liquid itself turns, so the colours wind into a spiral instead of the picture twisting.
- **Midnight: gather and release** (Hugh's idea). Through the last minute, all the colour is drawn, spiralling counterclockwise, into a small knot at the centre, leaving the clock bare. At 12:00 everything stops dead for 4 seconds (the hands keep going). Then the knot lets go and the colours spin slowly back out, filling the screen by about 12:00:30 and settling by one minute past, in **a new mix for the new day**: each day has its own arrangement, with the colours in different roles. No more drops or black at an ordinary midnight, and no more churn building through the ten minutes before. With reduce motion, it spirals half as much.
- New Year keeps its own: the volleys of ink, the countdown, the black and the colour breaking through.
- About: How it moves describes Stir and the new midnight. Credits: the fluid runs on [gpu-io](https://github.com/amandaghassaei/gpu-io) by Amanda Ghassaei (MIT licence, in `lib/gpu-io-LICENSE.txt` and linked from About), following Jos Stam's Stable Fluids.
- `lib/gpu-io.min.js` is gpu-io's published build, unchanged, and is cached for offline use.

## 1.13.0 — 19 November 2026
- **On the hour: Spin** (Hugh's idea, now the default). Through the minute before each hour, the liquid starts turning counterclockwise around the hands: small at the centre at first, then growing out to the minute ring, winding the colours into a spiral. Through the minute after, it unwinds clockwise, from the edge back to the centre, and the clock is calm again by one minute past. Not at midnight, which keeps its own build. The minute surge is gentler while it turns. With reduce motion, it turns half as far.
- Settings → Moments: **On the hour** is now Spin, Drop (the 1.12 drop) or Off (was Hourly bursts, On or Off). Anyone who had it On gets Spin; Off stays Off.
- About describes the spin, and the drop as the alternative.

## 1.12.0 — 17 November 2026
- **Bursts, reworked** (Hugh: more like a liquid blob or bubble that grows and bursts; smaller; then slower, more viscous, like paint or pudding, with no sharp edges).
  - Each burst now starts as a **drop** that swells slowly in the liquid (3 to 5 seconds for the hourly one), wobbling and glossy, pushing the swirl aside.
  - Then it **bursts like thick paint**: a rounded body throws out a few heavy, round droplets, joined to it by gooey necks while they're close. No spikes or sharp splinters. The swirl takes it back as before.
  - **Smaller:** the hourly drop goes from small at 1 am to about a third of the screen by 11 pm (it used to reach more than half). Midnight's run-up, the dawn volleys, the countdown and New Year's colour are all smaller too. The two floods (midnight's ink, dawn's light) still cover the screen.
  - **Shades and overlap, like Paris dawn, but spread out:** drops land in groups around the screen, sometimes one on its own, sometimes two or three overlapping. Ink comes in black, aubergine and indigo (on dark palettes, cream, pale grey and bone); New Year's colour in shades of one palette colour per group.
  - Midnight's eight great drops swell through the last two and a half seconds and burst at 12:00; at dawn, one great drop of light swells in the middle for three seconds before it bursts into the white.
- About: How it moves describes the drops.

## 1.11.1 — 16 November 2026
- Settings: the selected palette's teal ring is no longer cut off at the edge of the panel (Hugh's iPhone, Seine in the first column). The palette grid has room for the ring on every side.
- About: "Made by bitScribbles", without the ™ (a remnant from the first apps).
- About: the GitHub link points to the code's new home, `bitScribbles/Liquid-Clock`.

## 1.11.0 — 14 November 2026
- **Settings, regrouped** by what each row changes. The first tab is now **Settings** (was Colours).
  - **Colours:** the presets and Custom.
  - **Clock:** Hands, Second hand, Face.
  - **Liquid:** Edges, Depth.
  - **Moments:** Hourly bursts (On or Off).
- **Custom colours, named for what they colour**, in three groups:
  - **Liquid:** Background, Swirl, Swirl blend, Blooms.
  - **Details:** Fleck 1–3.
  - **Hands:** Hands, Tips and second hand.
  - They were Background, Colour 1, Colour 2, Accent, Highlight, Hands and Spatter 1–3.
- **Up to the phone standard** (brand guide, 12 November 2026):
  - every control is at least 44 px to tap (tabs, Done, the Style rows, colour pickers, About's buttons)
  - text follows the phone's text size (iPhone Larger Text, up to 200%; the browser's own size elsewhere), as in Clear Tracker; the settings tabs stop at 130%
  - rows, the presets and the pickers wrap, so nothing runs off a 320 px screen at 200%
  - the panels are a touch less see-through, so the purple labels and teal links keep 4.5:1 even over the brightest liquid.
- **About:** the studio line follows the brand guide ("Every one starts as a scribble."); How it moves and Private by design say where each setting now lives.
- **Checks:** 80, with new ones for tap sizes, the grouping and 200% text at 390 and 320 px.

## 1.10.0 — 14 November 2026
- **Bursts**: anti-fireworks for the clock's big moments. Bursts of ink punch into the liquid, with ragged, spiked edges and flung droplets, and as each fades the swirl smears it into marbling and takes it back. On dark palettes the ink is light.
  - **Every hour:** one burst, somewhere different each time (and each day). It's small at 1 am and grows every hour, building towards midnight's great bursts; bigger ones linger a little longer. A new Style setting, **Hours** (Burst or Off), turns it off.
  - **Midnight:** the ten-minute swirl build stays. Through the last minute, bursts of ink come faster and faster; at 12:00 eight great ones flood the screen, and the black arrives with them (over about a second, rather than a cut). The way back is unchanged.
  - **Paris dawn:** light instead of ink. Each of the three rounds brings a volley of bursts in sun orange, gold and warm white; at sunrise one great burst of light floods into the warm white, then the orange wash as before.
  - **New Year's midnight:** the last ten seconds count down in ink, one burst a second, each bigger. After the flood to black, colour breaks through: bursts in the palette's own colours on black for about half a minute, the only time all year they aren't ink or light. Then the clock comes back, and a few faint colour stains linger through the first hour.
  - With Reduce Motion: fewer, smaller bursts.
  - Battery: full speed only while a burst is fresh.
- Previews: `?hour` (5 s before the next hour) and `?newyear` (75 s before the next New Year), alongside `?t=` and `?dawn`.
- Fix: the hands' shadow under Depth, and the bursts, use edge maths that every GPU handles the same way.
- About: How it moves describes the bursts.

## 1.9.0 — 14 November 2026
- **Welcome**, on the first visit only: two short screens, in the settings panel's look.
  - **1 of 2:** what Liquid Clock is, and that touching the centre of the clock opens colours, style and About. It replaces the one-time "Touch the centre" whisper.
  - **2 of 2**, in a browser tab only: how to add it to the Home Screen or Dock, with steps for the device and browser detected, as in Clear Tracker. iPhone Safari 27+ gets ≡ → Share → View More → Add to Home Screen; Safari 26 and earlier get ⋯; Chrome on iPhone, Share in the address bar; plus iPad, Android, Mac Safari (Add to Dock), Chrome and Edge on computers (with an Install button where the browser offers one), and Firefox. "Not right? Change" corrects the guess, remembered on that device.
  - **Show me how:** on iPhone, a short video of the steps beside the written ones (Safari 27+ and Chrome), closed until tapped. It plays muted, looping and inline, is fetched whole and played from memory, and is never kept offline. With reduced motion, it starts still, with play controls.
  - Installed, the welcome is just screen 1. People who've already used the clock don't see it.
- About: Keeping it on display has a **How to install** button that opens the install screen, in place of the old one-line iPhone and Android steps.
- New files: `clips/install-iphone-safari.mp4` and `clips/install-iphone-chrome.mp4`, about 0.5 MB each, with a still each. The service worker leaves `clips/` alone.

## 1.8.0 — 13 November 2026
- **Seconds**, a new Style setting: Off or On. Off is the default.
  - On adds a thin second hand in the palette's highlight colour, with a small counterweight behind the centre. It sweeps smoothly rather than ticking, and ripples a little like the other hands.
  - It leaves a faint wake in the liquid as it goes round, and with Depth on it casts a shadow too.
  - The hand follows Hands: it's finer with Fine.
- About: How it moves describes Seconds.

## 1.7.0 — 9 November 2026
- **Depth**, a new Style setting: Off, Parallax or Deep. Off is the default, so nothing changes until it's chosen.
  - **Parallax:** the hands float above the liquid with a soft shadow. Tilt the phone and the hands, their shadow and the liquid shift against each other. The hands move least, so the time stays easy to read.
  - **Deep:** Parallax plus lit liquid. The colours become a raised, glossy surface, like thick enamel paint, lit from a light that moves as you tilt.
  - **iPhone:** choosing Parallax or Deep asks for motion access. If it's refused, or the device has no tilt sensor, the picture drifts slowly on its own. On a computer, the mouse stands in for tilt.
  - The resting angle settles to however the phone is held, so a phone on a stand sits centred.
  - With Reduce Motion on, Depth holds still: the shadow and lighting stay, without movement, and a note under the setting says why.
  - Tilt is read only to move the picture and never leaves the phone. Private by design now says so.
- About: How it moves describes Depth.

## 1.6.6 — 4 November 2026
- About: **Contribute** now opens bitscribbles.com's Take part page (`takepart.html`), where Contribute lives now. The button keeps the site's wording, "Contribute".

## 1.6.5 — 3 November 2026
- About: "Buy me a coffee" is replaced by **Contribute**, which opens the Contribute section of the `<upNext/>` page on bitscribbles.com (`upnext.html#contribute`). A line above it says the clock is free, with no ads and no paid version, and that contributing helps fund what bitScribbles makes next. Nothing loads from elsewhere unless it's tapped.

## 1.6.4 — 26 October 2026
- **bitScribbles Studio Ltd.** Liquid Clock now belongs to bitScribbles Studio Ltd., incorporated in British Columbia on 26 October 2026 (BC1613702). The LICENSE names the company, About's copyright line reads "© 2026 bitScribbles Studio Ltd.", and "Made by bitScribbles™" now links to bitscribbles.com.

## 1.6.3 — 21 October 2026
- Fix: in the settings panel, scrolling down to the lower palettes or choosing Custom could push the tabs and Done off the top of the screen on iPhone, especially sideways. The tabs and Done now stay fixed at the top of the panel and only the content below them scrolls. The panel is also sized to the screen space you can actually see (Safari's toolbars no longer count against it).

## 1.6.2 — 20 October 2026
- **bitScribbles™.** About's "Made by bitScribbles" heading carries the ™ sign, now that the trademark search came back clear.

## 1.6.1 — 19 October 2026
- **Credits in full.** About links to the fonts' licence (SIL Open Font License, `fonts/OFL.txt`, now saved for offline use too) and credits Inigo Quilez's article on domain warping, which the liquid background follows. It also says there's no other outside code.

## 1.6.0 — 9 October 2026
A review to tighten loose ends, as done for Metronome.
- Works offline once opened: a service worker keeps the clock, icons and fonts (network first, saved copy after 3 seconds or with no connection).
- About: the origin is told right. The clock that inspired it is glimpsed during the hour-long run across Paris that leads up to the final duel, not in the final act. The intro no longer promises "big hands" and "nothing else", now that Fine hands and Markings exist. It also mentions offline use and reduce motion.
- Respects Reduce Motion: the liquid's surges and the midnight and dawn churn run at a third of their strength. The blackout and the dawn light still fade in and out, slowly.
- Battery: the clock draws at 30 frames a second while calm (most of the time), full speed only for the midnight build, the dawn rounds, the fades and just after a touch, and 10 a second while white, orange or black covers the screen.
- Keyboard: the closed settings panel is no longer reachable with Tab. The Style heading sits at the right level for screen readers.
- Manifest in the family format: "Liquid Clock by bitScribbles", scope, and Ink for the splash and theme colours. Adds the standard `mobile-web-app-capable` tag.
- Tidy: an unused shader function removed, and comments brought up to date.
- `checks/check.py`: browser checks for the centre tap, the panel, keyboard, persistence, the midnight and dawn timelines, Paris sunrise, reduce motion, offline and accessibility (axe). Tooling lives in `checks/`, so the repo root stays plain files.

## 1.5.1 — 8 October 2026
- New app icon, in the family of the other bitScribbles apps: a purple tile with a white clock face, purple liquid rising in its lower half, and deep-purple hands at 10:10. Purple is Liquid Clock's colour, as amber is Metronome's and teal is Clear Tracker's.
- Full icon set: Home Screen (192, 512), a maskable icon for Android, an Apple touch icon and a favicon. Made by `design/make-icons.py` from `design/liquid-icon.svg`.

## 1.5.0 — 8 October 2026
- Midnight: after its ten-minute build of full-screen swirls, at 12:00 everything cuts to black (hands and liquid hidden), holds for about five seconds, then slowly returns to the calm clock over a minute. The swirling dies away under the black.
- Paris dawn, now about a minute: the white holds for about four seconds, then a long wash of orange morning light fades out slowly, and the calm clock is fully back at about sixty seconds.
- Face markings: the numerals 12, 3, 6 and 9 now sit inside the dotted ring, in Space Grotesk (from the bitScribbles brand), and the ring is complete.

## 1.4.0 — 8 October 2026
Inspired by a frame of the film's clock (our own take, not a copy).
- New preset, Seine: sky-blue water with white patches, red blooms, ochre flecks and maroon depths.
- New Style controls under the palettes, remembered like the colours:
  - Edges: Soft (as before) or Ink, a thin dark line along every colour edge, like marbled paper. Each palette has an ink colour; Seine's is maroon.
  - Hands: Bold (as before) or Fine, thin and dark.
  - Face: Plain (as before) or Markings, a dotted minute ring with 12, 3, 6 and 9.
- If a browser can't draw the ink lines, the clock simply stays soft.

## 1.3.2 — 7 October 2026
- Dawn blast: the screen burns warm white (hands and swirls hidden), gives way to orange morning light at about two seconds, and returns to the regular clock by ten seconds. The blast's churn now dies away while the screen is still white, so the fade reveals the calm clock, not full-screen swirls.

## 1.3.1 — 7 October 2026
- The dawn blast is a full whiteout: warm white covers the whole screen, hands included, within half a second of sunrise, holds for a second, then fades back to the flowing clock over about ten seconds.

## 1.3.0 — 7 October 2026
- New preset, Ballerina: rose and blush veins on snow white, with fire orange as the accent, hot pink at the hand tips, deep rose hands, and spatters of ice blue, gold and flame.
- Dawn in Paris, wherever you are: at sunrise in Paris (worked out for each day, shown in About in your local time), the liquid builds three times, at five, three and one minute before, each round cut short, then breaks in a flash of warm light at the moment of sunrise and settles over the next minute or so.
- Fix: at the height of the midnight flood the liquid broke into a blocky grid. The ripple warp now stays near the hands, and big events churn through the noise itself, so the whole screen moves like liquid.
- `?dawn` in the address previews the run-up to the next Paris dawn.

## 1.2.1 — 7 October 2026
- About: the disclaimer now signs off with "The hour is always closer than you think. Tick tock."

## 1.2.0 — 7 October 2026
- The settings panel now wears the bitScribbles brand, dark only: the ink-to-purple gradient, Teal for the selected tab, selected palette, Done and Send feedback, Purple for section labels and the secondary button.
- Brand type: Space Grotesk for the title, Inter for text, JetBrains Mono for labels and the version, and the "by <bit/>Scribbles" byline in Caveat, as in Metronome. The fonts are served from the app's own `fonts/` folder (about 150 KB, SIL Open Font License), so nothing loads from elsewhere.
- The clock face keeps its film look; only the first-visit hint on the clock stays in the serif.

## 1.1.0 — 6 October 2026
- Settings open with a touch at the centre of the clock. The gold coin button is gone; nothing else on screen is a button. A touch at the centre also stirs the liquid.
- First visit only: a faint "Touch the centre" hint along the bottom edge, then never again.
- New About page beside Colours: how the clock moves, keeping it on display (iPhone and Android), made by bitScribbles, privacy, disclaimer, support (feedback email, Buy me a coffee) and credits.
- Screen wake lock asked for on the first touch with pointer events (Safari on iPhone doesn't send clicks on the canvas), and asked again when the page comes back into view.
- Escape closes the panel; the centre target can be reached with the keyboard.
- LICENSE copyright now reads "Hugh Lindsay (Huge Enterprises)", matching the other bitScribbles apps.

## 1.0.0 — 5 October 2026
- Liquid analog clock: churn around the hands, the minute surge, the midnight flood.
- Six colour presets (Marquis, Sacré-Cœur, High Table, Osaka Neon, Continental, Berlin) and a custom palette, remembered in the browser.
- Installable from the Home Screen (manifest and icons). `?t=23:58` previews a time.

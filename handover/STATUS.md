# Garam Tawa

Published from main, docs, at https://tanzir71.github.io/garam-tawa/. The original research, reference renders and working handover stay in the local project. The public repo includes the implementation, assets, credits and this log.

## 1 · City and cart

Built static Vite site, isometric renderer with the supplied palette, shaders, district props, instanced buildings, baked map, lamps, tracks, crossings, left-side traffic, line 5 and walkers. Start at the Esplanade tram depot. Drive with arrows or WASD, drag left on touch, brake and lean, press E within 4 m of any pitch. College Street book stalls are home. The queue gathers without sales. Build and opening the canopy worked without console errors.

Simplifications so far include basic lane following, approximate walker avoidance, a north-up local chart and straight-line distance to home. Full hazard costs, routing, character poses and detail levels come later. The optional yellow-line round will start switched off. About Me is project-specific and the GitHub profile is unchanged.

Next up is the cooking reference, evening sales and full resume.

## 2 · Cook and sell at the cart

Played the supplied tawa page first. Two dishes can request input almost together and the early hint vanishes quickly. Kept the timing, extended the hint and made Space start the first waiting order on an empty griddle. Ported the mission dependencies together since cooking uses the generator and ledger. The fixed 16–19 shift includes three recipes, orders, tips, gas, stock, pause, receipts, past runs, two autosave slots and a full mid-shift resume. Queue members use the cart sockets. For now eating and approach poses are simple. Build and play check passed.

Next up is the planning board, van and monthly settlement.

## 3 · Plan shifts, buy stock, set prices and settle monthly goals

The morning board offers calm, fair and custom plans at all 60 pitches. Added opening and packing time, morning market, adjustable hours, van travel on a two-metre grid, late shifts, low stock, receipts, months and three marks. The van uses the supplied cycle van model. New runs pick the first pitch of a district as home. The chart can set another destination. Lighting switches by time, with interpolation to follow. Build and a new run through the market to opening passed.

Next up is the ten bold jobs, their crowds and helper.

## 4 · Take big jobs and work with a helper

All ten seeded big plans now appear in their seasons. Timed orders pay on delivery or at the deadline with the supplied partial payout. Switch order priority during play. T calls customers, the helper brings 10 portions at shop prices in 40 s and can be hired after a big shift. Added job-specific props and crowds. The market can scale purchases down to leave a van fare. Build and boarding the van for a big shift passed. Crowd poses and event dressing are simplified, with spectator groups instead of a full football match.

Next up is weather, street events, optional rounds and the rival.

## 5 · Weather, the neighbouring stall and an optional yellow line round

The seeded weather now changes ground, visibility, canopy, umbrella crowd and speed. Power cuts leave a pool of light at the cart. Added the cheaper stall and a perfect-plate recovery, price reasons, alerts, gusts, change delays, rising prices, a chalk edge and one invented clerk with a 20-second warning. The round defaults off and has a Pause switch. The round and gust interruptions freeze cooking, protecting food during the time penalty. Build and the price board play check passed.

Next up is workshop, regulars and district details.

## 6 · Fit cart parts and meet six regulars across the seasons

Added the workshop, visible fittings, eight griddle slots and a separate wok with upgrades. The six regulars visit home at their supplied hours. Good service advances each story. The chart shows reputation by district. Added line 25, landmarks, boats, animals and hand-pulled traffic. Seasons affect the market day, customers, fatigue and spoilage. Landmark positions, animals and match play are simplified. The build and opening the workshop from a shift passed.

Next up is sound, accessibility, phone controls, share cards, offline play and detail levels.

## 7 · Add sound, touch layouts, settings, offline play and share cards

Checked Suno in the built-in browser. The account was out of credits for the month, so the four themes and all effects are original Web Audio synthesis with no external samples. Quiet gaps, changing melodies, cooking cues, settings, gamepad inputs, keyboard remapping, Evening stroll, accessible ready shapes, save backup, score PNG and credits are integrated. The service worker precaches the static subfolder in the background. Added three geometry levels for common objects. Some small phone panels scroll. Build and opening a shift and Settings passed.

Next up is final milestone testing and fixes.

## 8 · Play checks, balance and publication

Built the TypeScript port of the mission suite. Fixed a tram approaching on the opposing track, added corner checks for braking, tightened the camera framing, adjusted mobile menus and cooking controls, and fixed offline cache matching and storage fallback. The title, canonical URL, social preview and VideoGame metadata describe the Kolkata street food cart game. The repository has a project description, homepage, topics, controls and a short About me section.

### Results

- The production build and strict TypeScript checks passed. The initial title load measured 3.82 to 3.83 MB across the tested browsers before the background offline download.
- All nine simulation and map checks passed. All 60 pitches were connected. Five-minute samples of projected open terrain for 10 stalls and 10 journeys at two aspect ratios had minimum averages of 85% at stalls and 74.8% on routes. These estimates use map data and camera projection. They do not measure occlusion by each object or menu.
- The mission suite checked 4,320 plans and 49,032 simulated days and reported “all good”. Staying at home paid a median eight months. The full strategy reached the original 40-month cap and the extended 50-month cap. At 1.3 times base prices without a reason, 24% of regular-price buyers still bought in Hatibagan and 81% on Park Street.
- Tested the timer floors for all dishes, flame settings and hand speeds, the 20-second round warning and the three-second protection against surprise bumps. The College Street tram passed in the first minute. An automated Space-only cook served 16 plates in the first two game hours on a fixed seed.
- Played 60 seconds each at 1440 × 810 with keys and 844 × 390 with touch. Reloading restored the same active food, queue, arrivals, clock and ledger. A second test restored a full queue mid-cook. Checked the link hit area across the screens at both sizes and checked the exported score PNG.
- Chrome, Edge, Firefox and Playwright WebKit opened, played and paused. Chrome resumed offline. Edge played with storage blocked and warned about saves. The rainy festival scene with a power cut reached 71 draw calls and 136,131 triangles in the phone-sized samples.
- The README lists commands to reproduce these checks. Tests and dev-only scene controls stay out of the static site.

### Scope and remaining checks

The public build uses original synthesized music because the requested music service had no remaining credits. The optional clerk starts off. Traffic, pedestrian responses, the match and landmark staging are simplified. The camera and traffic checks sample specific routes and cases. They cannot guarantee every possible encounter or a frame free of allocations. Some English labels remain in the screen code. The supplied Bangla names are retained.

All eight software milestones are published. Physical Android and iPhone performance, native Safari, device audio, first-time human play balance and review of the signs by a Kolkata Bangla reader still need hands-on verification. Browser emulation and automated cooks cover only part of those checks.

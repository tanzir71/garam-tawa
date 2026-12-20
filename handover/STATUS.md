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

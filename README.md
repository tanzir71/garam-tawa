# Garam Tawa · Kolkata street food cart game

[Play Garam Tawa in your browser](https://tanzir71.github.io/garam-tawa/)

Run a food cart at one of 60 spots across 15 Kolkata districts. Stay near the book stalls on College Street, catch the lunch rush in B.B.D. Bagh or feed the crowd after a match on the Maidan. Choose your hours, buy ingredients, set prices and cook kathi rolls, chowmein and pav bhaji to order.

Every eight game days, pay the monthly goal from the cash tin. Miss it three times and the run ends. Your score is what you earned after costs.

## Your first shift

Choose **New run**, keep the College Street spot and take the calm plan. The market suggests a shopping list. Select **Go to your spot**, then **Raise canopy**. Once a customer arrives, press **Space** to start the order. Press again each time the cooking tile turns mint and shows an action. On a phone, tap the street for the same action.

Use **WASD** or the **arrow keys** to push and turn, **Shift** to lean in and **Space** to brake. Press **E** near a chalk mark to open or pack up. On a phone, drag on the left and tap the controls on the right.

To cook several orders at once, use **1** for a roll, **2** for chowmein and **3** for pav bhaji. **F** changes the flame, **Q** opens the price board and **Esc** pauses the shift.

## About me

I'm [Tanzir Rahman](https://tanziro.com/). I make browser games about places and the everyday work people do there. In Garam Tawa I wanted the trip to the stall to matter as much as the cooking. When the tram arrives, do you wait for it, take the long way round or spend part of the morning’s budget on a van?

## Saves and offline play

The game keeps two rotating saves in this browser. You can resume a shift with food still on the griddle. The Past runs menu exports a backup and imports finished runs. Once the first download finishes, the game works offline. The music and street sounds are synthesised in the browser.

## Development

Use Node 22.12+ and run `npm ci` followed by `npm run dev`. The game uses TypeScript, Three.js and a fixed 60 Hz simulation. Run `npm run build` to type-check and generate the static `docs/` site. GitHub Pages serves this directory on `main`.

- `npm test` runs the simulation checks and the 49,032-day economy suite.
- Start `npm run preview -- --port 4197`, then run `npm run test:browser` in another terminal for the desktop and phone playthroughs. Install Chromium with `npx playwright install chromium` if needed.
- With that preview running, `npm run test:compat` checks Chrome, Edge, Firefox and WebKit, including offline resume in Chrome and blocked storage in Edge. This uses installed Chrome and Edge plus `npx playwright install firefox webkit`.
- Start `npm run dev -- --port 5197` and run `npm run test:streets` to check the cooking queue, autosave, weather, the optional yellow line round, receipts and the share card. The script uses development-only scene controls. Screenshots go to `.qa/`.

## Map and credits

The streets are shortened and small lanes are left out. The people and stalls are fictional. [Map data](public/world/) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database Licence. [Credits and licences](handover/credits.md).

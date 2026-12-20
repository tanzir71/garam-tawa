# Garam Tawa · Kolkata street food cart game

[Play Garam Tawa in your browser](https://tanzir71.github.io/garam-tawa/)

Push a cart through Esplanade, follow the tram tracks toward College Street and open at one of 60 chalked spots across Kolkata. This first build lets you explore the streets and put up the canopy.

Use **WASD** or the **arrow keys** to push and turn, **Shift** to lean in and **Space** to brake. Press **E** near a chalk mark to open or pack up. On a phone, drag on the left and tap the controls on the right.

## About me

I'm [Tanzir Rahman](https://tanziro.com/). I make browser games about places and the everyday work people do there. For Garam Tawa, I wanted the trip to a stall to be part of the game. A tram crossing, the width of a footpath and the distance between two markets all change how you move through the city.

## Development

Use Node 22.12+ and run `npm ci` followed by `npm run dev`. The game uses TypeScript, Three.js and a fixed 60 Hz simulation. Run `npm run build` to type-check and generate the static `docs/` site. GitHub Pages serves this directory on `main`.

## Map and credits

The streets are shortened and small lanes are left out. The people and stalls are fictional. [Map data](public/world/) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database Licence. [Credits and licences](handover/credits.md).


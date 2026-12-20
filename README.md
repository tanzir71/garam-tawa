# Garam Tawa · Kolkata street food cart game

[Play Garam Tawa in your browser](https://tanzir71.github.io/garam-tawa/)

Push a cart through Esplanade, follow the tram tracks toward College Street and open at one of 60 chalked spots across Kolkata. Choose your hours, shop for ingredients and cook kathi rolls, chowmein and pav bhaji to order. Set prices as the crowd changes. Pay the monthly goal every eight days and see how long you can keep the cart.

Use **WASD** or the **arrow keys** to push and turn, **Shift** to lean in and **Space** to brake. Press **E** near a chalk mark to open or pack up. On a phone, drag on the left and tap the controls on the right.

Press **1**, **2** or **3** to start a dish, **Space** when the griddle shows a cooking action, **F** for flame, **Q** for prices and **Esc** for pause. Saves stay in the browser.

## About me

I'm [Tanzir Rahman](https://tanziro.com/). I make browser games about places and the everyday work people do there. For Garam Tawa, I wanted the trip to a stall to be part of the game. A tram crossing, the width of a footpath and the distance between two markets all change how you move through the city.

## Development

Use Node 22.12+ and run 
pm ci` followed by 
pm run dev`. The game uses TypeScript, Three.js and a fixed 60 Hz simulation. Run 
pm run build` to type-check and generate the static `docs/` site. GitHub Pages serves this directory on `main`.

## Map and credits

The streets are shortened and small lanes are left out. The people and stalls are fictional. [Map data](public/world/) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database Licence. [Credits and licences](handover/credits.md).



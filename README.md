# Blokkies

’n 3D-bouspeletjie met blokkies vir die iPad. Werk sonder internet sodra dit een keer gelaai is.

- `js/world.js` – die blokkies, kleure en stapelreëls (geen grafika)
- `js/plans.js` – die bouplanne, geteken in lae van letters
- `js/shapes.js` – die 3D-vorm van elke blokkie en maat
- `js/scene.js` – lig, wêrelde, teken
- `js/sound.js` – klanke
- `js/game.js` – skerms, vingers, Speel, Kaboem, Film, stoor

Toets die reëls en planne: `node tools/test.mjs`

**Met elke verandering:** verhoog `VERSION` in `sw.js`, anders kry die iPads nie die nuwe weergawe nie.

3D-biblioteek: three.js (MIT). Lettertipe: Fredoka (OFL).

# SilverLens

[Open SilverLens](https://nitrogensulfide.github.io/SilverLens/) · An unofficial Silver Palace inventory scanner by Blue Natto.

Open **Inventory → Enhancement Materials** at default UI scale. Take a full-screen 16:9 screenshot with the top row fully visible, then choose, paste or drop the PNG or JPEG onto the page. Review the rows, edit mistakes, add missed items or remove extras, and export a CSV. A new scan replaces the current one.

## Prototype limits

- One screenshot at a time. The scanner checks five rows of nine slots. Use 4K if available. The minimum accepted resolution is 1280 × 720.
- Eleven materials have names. The catalog covers The Science of All Things I–III, Paper/Steel/Gold bookmarks, Standard Polymerised Solution, Threads of the Narrative, Twin Argent Strands, Everburning Chainsword and Embryo in a Bottle. See the [fan catalog](https://silverpalace.life/database/items/enhancement-materials/) for item descriptions.
- Include at least one recognized item with a readable count. Unknown items can be skipped or confused with similar icons. A match is an estimate. Check every quantity, particularly 7 and 9, whose templates are approximations.
- Tested on five 4K Steam inventory captures of the same items in two orders, including a reference capture. Resized PNGs simulate smaller displays. Native lower-resolution layouts and late-game inventories need more testing.

## How it works

The browser draws a local bitmap on a canvas. The scanner compares block colour averages to numeric fingerprints in model.json, then segments each white count into digits and compares normalized masks. Screenshots and edits stay in memory. No account, analytics, saved inventory or upload service. CSV downloads are local.

Serve the repository root over HTTP, for example with `python -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/. No build step or third-party runtime dependencies.

Unofficial fan project. Silver Palace and its game assets belong to their respective owners.

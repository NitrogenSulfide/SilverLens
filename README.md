# SilverLens Alpha

[Open SilverLens](https://nitrogensulfide.github.io/SilverLens/) · An unofficial Silver Palace inventory scanner by Blue Natto.

Open **Inventory → Enhancement Materials** at default UI scale. Take a full-screen 16:9 screenshot with the top row fully visible, then choose, paste or drop the PNG or JPEG onto the page. Review the rows, edit mistakes, add missed items or remove extras, and export a CSV. A successful new scan replaces the current inventory, including manual entries.

## Farming stages

Open **Farming stages & Vitality** or follow a stage link in the calculator to highlight a material in the relevant tiers. Ounce and Insight link to Funds Gathering and Combat Training respectively. Of 58 upgrade materials, 33 appear in previews and 25 have other source hints from the client.

The [stage data](farming.json) covers 156 tiers in 26 groups. Vitality costs come from the dungeon type table. Reward previews use RewardShow from P_DropTable_System. Null means unspecified. Ounce amounts differ from S_DropTable in 50 of 59 comparable entries. Treat the amounts as previews only. SilverLens does not estimate runs from these values.

## Upgrade calculator

Choose **Compare upgrades** after scanning, or open **Upgrade calculator** to start with manual counts. Select one character and an upgrade group, then pick a step or use the whole group. The calculator adds up requirements before subtracting the reviewed inventory. Changing the selection never spends your items.

- Edit **Owned** in the calculator or correct an inventory row. Both views update together. Enter Ounce manually. Expand **Insight books** to check all four volume counts. Their combined INS contributes to level costs.
- A dash means unknown. Missing amounts assume zero for unknown counts. Duplicate names and incomplete rows are excluded until corrected. Confirm shared icons and use catalog names for manual entries.
- **Export comparison CSV** saves required, owned and missing amounts for your selection. The original inventory CSV still contains material and quantity only.

The [Global snapshot](costs.json) covers 21 characters with complete templates on 14 December 2026. It uses the same item IDs as the scanner where available.

Both rarity curves are identical. Each level row gives the INS and Ounce for reaching the next level. Breaks raise caps without adding levels. Skill ranks represent paid steps in the client tables. The combined estimate excludes a separate fifth skill node until its gameplay role is confirmed. Attribute costs are separate from skill costs. Figures are derived from client tables and may differ from actual charges, especially when spending partial EXP books.

## Alpha limits

- One screenshot at a time. The scanner checks five rows of nine slots. Use 4K if available. The minimum accepted resolution is 1280 × 720.
- 588 local icon fingerprints. 473 have one catalog name, 56 have multiple possible names, and 59 are unlabeled. Names come from English item and coffee tables in the Global client, supplemented by the [fan item catalog](https://silverpalace.life/database/items/). Select a suggestion or type a correction when a name is missing. Some labels cover items in other tabs, whose layouts have not been tested.
- Include at least one recognized item with a readable count. Unknown items can be skipped or confused with similar icons. A match is an estimate. Check every quantity, particularly 7 and 9, whose templates are approximations.
- Tested on five 4K Steam inventory captures of the same 12 items in two orders, including a reference capture. Resized PNGs simulate smaller displays. Native lower-resolution layouts and late-game inventories need more testing.

## Item identity

The catalog uses the icon path recorded in the game tables. A numeric suffix on an image filename can point to a different item. The optional itemId field is present only for direct, one-to-one item mappings. A single display name can cover several IDs or rarities. Shared icons require a choice. The CSV format remains Material,Quantity.

## How it works

The browser draws a local bitmap on a canvas. The scanner removes the vertical background gradient, projects block colour averages into 256 signed values, compares them with the reference fingerprints in model.json by cosine similarity, then segments each white count into digits and compares normalized masks. Screenshots and edits stay in memory. No account, analytics, saved inventory or upload service. CSV downloads are local.

Serve the repository root over HTTP, for example with `python -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/. No build step or third-party runtime dependencies.

Run the catalog and cost checks with `node --test scanner.test.mjs costs.test.mjs planner.test.mjs`. No game files are needed.

Unofficial fan project. Silver Palace and its game assets belong to their respective owners.

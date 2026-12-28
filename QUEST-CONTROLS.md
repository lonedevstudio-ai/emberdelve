# Emberdelve on Quest

## Controls

| Action | Default control |
| --- | --- |
| Walk | Left stick |
| Sprint | Click the left stick while moving. Click again or stop to end the sprint. |
| Turn | Right stick. Settings offers snap angles of 15°, 30°, 45°, 60° and 90°, or smooth speeds of 45, 60, 90, 120 and 150 degrees per second. |
| Crouch or stand | Click the right stick |
| Hold an item | Squeeze and keep holding the side grip on either hand. Release to let go. |
| Operate tongs, use a gate or interact with the order board | Index trigger |
| Open the smithy shop | A or X |
| Pause or resume | B or Y |
| Select a menu button | Aim and pull either index trigger |

In **Settings → Hold items with**, choosing **Index trigger** moves gameplay actions to the side grip. Menu selection stays on the index trigger. These settings are saved with each forge in this browser.

## Adjusting your hands

Pause with B or Y in the smithy or a cave. Open **Set item positions → Hand position & angles**. Move a hand beside the panel to see the preview. You can hold an item with that hand and use the other index trigger to adjust it.

- **Cycle axis** selects X (left/right), Y (down/up), Z (forward/back), pitch, yaw or roll. Position is relative to the controller. Increasing Z brings the glove back along the controller's axis.
- **Step size** switches between fine steps of 0.5 cm or 1° and coarse steps of 2 cm or 5°. Choose **Decrease** or **Increase**. Each axis allows up to 15 cm or 180° in either direction.
- **Switch hand** keeps the preview for the other hand. **Reset** restores just the selected hand. **Save both hands** stores both in the current forge in this browser. **Cancel** or B/Y discards the preview.
- The glove, held items and their contact points move together. The menu pointer stays aligned with the controller. You can still teach individual smithy tool grips under **Set item positions**.

## Gear and storage

- Reach for a hip to draw a sword or shield. Reach over a shoulder for the pick or a worn backpack. You can use each hand independently.
- To stow the sword, move the handle within 10.5 cm of a free hip. For the pick, move the handle within 12.5 cm of a shoulder. A short vibration marks a valid slot. Release there to stow. The shield still goes to its stand or a hip.
- Released elsewhere, the sword and pick fall with your hand's momentum. Grab near the handle to recover one. If you change rooms while either is loose, look on the ground just inside the new entrance. Store your loose sword before drawing a different one from the shelf.
- To keep an older sword, put it on the shelf beside the mine gate before finishing its replacement. Release the hilt over an empty slot. Grab the hilt again to take it. If you already have a sword on your hip, the two trade places. Only one sword can be equipped. On screen, click a slot.
- The five slots start empty. The plates show the grade and rank of each stored sword. Changing swords leaves your smithing progress and order stock alone.
- The blue bin starts empty. Mine a blue vein and bank the haul at the gate. Grab a crystal with either hand and release it over the blue bin to return it. On screen, click the bin to take or return one. Advanced recipes draw azurite from the bin when you take the ore.
- Take raw iron ore from the ore bin and coal from the coal bin. Return each to its own bin. You can also release both at the forge together, even with your last coal. The ore becomes an ingot when the forge accepts it.
- To store something, move it over a slot in the held backpack and let go. If you release both hands together, the item goes in before the pack returns to your back. Bring the tongs to a packed hot ingot and squeeze the action button to retrieve it.
- Loose items follow your hand as you release them. Holding still sets them down. Stick movement and turning do not add throwing speed.
- A held pack hides while paused. Keep holding to bring it back when you resume. Releases during pause are handled once play resumes.

## Verification

Run `node --test tests/*.mjs` with Node 22.18 or later. The tests include simulated XR input, turning around the headset, physical strikes, item drops, forging, inventory and sword storage.

Browser checks with simulated controllers covered both button layouts and hand arrangements, simultaneous ore and coal loading, hot metal in and out of the pack, pause on all five depths, and reloading all five sword slots. A separate layout check used 3,000 seeds per depth to check clearance at entry and between enemies and veins.

The following checks still need a physical Quest after the browser simulations.

- [ ] Enter VR looking off-centre. Check the welcome panel faces you and station labels stay in place when you begin.
- [ ] Pause in the smithy and a cave, release one hand while paused and resume with the other hand still occupied.
- [ ] Check both turn modes, sprint and crouch while holding the pick. A stationary pick should never strike from stick motion.
- [ ] Adjust each hand while holding a tool. Check the preview and the saved pose after a reload, then reset just one hand.
- [ ] Drop both weapons, catch one and pick up the other by its handle. Feel for each slot before releasing.
- [ ] Check reach at both shoulders, both hips, the bin rims and all five shelf slots. Repeat with each hold button layout.
- [ ] Try setting down the hammer, tossing a piece of coal and walking away after leaning over a bin. Check that the motion feels natural.

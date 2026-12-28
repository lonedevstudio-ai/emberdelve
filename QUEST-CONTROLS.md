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

## Gear and storage

- Reach for a hip to draw a sword or shield. Reach over a shoulder for the pick or a worn backpack. You can use each hand independently.
- Release weapons near a free hip, the pick over a shoulder or the shield at its stand. Elsewhere, weapons and the pick return to your gear. Loose tools and materials can be dropped and picked up again.
- To keep an older sword, put it on the shelf beside the mine gate before finishing its replacement. Release the hilt over an empty slot. Grab the hilt again to take it. If you already have a sword on your hip, the two trade places. Only one sword can be equipped. On screen, click a slot.
- The five slots start empty. The plates show the grade and rank of each stored sword. Changing swords leaves your smithing progress and order stock alone.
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
- [ ] Check reach at both shoulders, both hips, the bin rims and all five shelf slots. Repeat with each hold button layout.
- [ ] Try setting down the hammer, tossing a piece of coal and walking away after leaning over a bin. Check that the motion feels natural.

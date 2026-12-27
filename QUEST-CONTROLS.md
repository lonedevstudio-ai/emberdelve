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
- Take iron from the ore bin and coal from the coal bin. Return each to its own bin. The counts are on the front panels.

## Verification

Run `node --test tests/*.mjs` with Node 22.18 or later. The tests include simulated XR input, turning around the headset, physical strikes, item drops, forging, inventory and sword storage.

The following checks still need a physical Quest after the browser simulations.

- [ ] Enter VR looking off-centre. Check the welcome panel faces you and station labels stay in place when you begin.
- [ ] Pause in the smithy and a cave, release one hand while paused and resume with the other hand still occupied.
- [ ] Check both turn modes, sprint and crouch while holding the pick. A stationary pick should never strike from stick motion.
- [ ] Check reach at both shoulders, both hips, the bin rims and all five shelf slots. Repeat with each hold button layout.

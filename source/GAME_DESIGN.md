# Rush Hour: game design

> **Name.** The game is called **Rush Hour** (renamed from the working title LDN Rush on 28 November 2026). On 30 November 2026 Philip asked for other names, because "Rush Hour" is a registered trade mark for a traffic puzzle game; seven were suggested (CHANGELOG, 0.14.0) and none is chosen yet. The project folder (`ldn-rush`), the save key (`ldnrush.save.v1`) and the `LDN_` asset prefix keep the old code name so nothing already saved or exported breaks.

Version 0.2.0. This describes the game as it is built today, then what is
planned. Numbers come from `src/core/config.ts`, which is the single place to
tune them.

## The idea

An endless arcade ride through London on a BMX. Automatic forward movement,
three lanes, short sessions, a high skill ceiling through tricks and close
calls. What sets it apart from on-foot endless runners is that it is a bike in
real London rush-hour traffic: you brake, you hop, you trick, vehicles come
towards you, and nobody behind a wheel is pleased to see you. The feeling to
protect above all others is **pace**: it should always feel a little faster
than is sensible.

## The player

A young Black British London cyclist: dark curly hair, red cap, red hoodie
with a grey hood, cargo trousers, red and white trainers, navy backpack with a
Union Jack, red BMX. Since 0.4.0 the rider is a 3D model generated from the
character sheet, and since 0.6.0 his BMX is a Blender model from the BMX sheet.

## Core loop

1. The bike rides forwards on its own and gets faster with distance
   (14 m/s, 31 mph, at the start; closing on 34 m/s, 76 mph, by about 3 km.
   The HUD shows the speed in mph).
2. Rows of obstacles arrive. Each row can be dodged, hopped, ducked or ridden
   over, and at least one lane is always safe.
3. Coins mark good lines and the safe lane.
4. Tricks, clean hops and close calls build a combo that raises the score
   multiplier. Power-ups appear every 240 to 400 m.
5. Three knocks end the run. Score, distance and coins are saved.

## Moves

| Move | Rule |
| --- | --- |
| Lane change | Instant decision, quick slide (three lanes, 2.6 m apart) |
| Bunny hop | Clears anything up to about 1.0 m high. A hop pressed just before landing is remembered |
| Duck | 0.75 s crouch that fits under scaffolding. Hold to stay down |
| Fast drop | Duck in the air to come down quickly |
| Pedal faster | Hold PEDAL (or F) to ride 30% faster than the street's pace, picking up speed more than twice as quickly; distance is worth 1.5 times the points while it is held. Letting go eases back. The brake wins over it and it adds nothing during a Rush. No stamina limit yet: the cost is less time to react (0.8.0) |
| Brake | Hold to ride at half speed. Does nothing in the air. Since 0.7.0 it is a skid: the back wheel locks, the bike swings sideways and the rider puts a foot down. Looks only; the rules are unchanged |
| Ramp | Ride up it for a big launch. Hop at the lip for more height. Since 0.7.0 every ramp starts a trick by itself, in turn: Backflip 300, Superman 200, Front flip 350. They take about 0.75 s and always land (ducking to drop fast hurries them round) |
| Trick | In the air, press hop again (or the trick button). Tricks cycle: Barspin 100, Tailwhip 150, 360 spin 250. A trick needs 0.44 s; landing before it is 80% done loses it. One fits in after a ramp's own trick |
| Landing | The back end steps out and wags back into line (0.7.0). Looks only |
| Last life | The bike goes down broadside and slides to a stop (0.7.0) |

## Obstacles (all built)

| Kind | Obstacles | Answer |
| --- | --- | --- |
| Low | Traffic cones, construction barrier, fallen branch, delivery crates | Hop |
| Ground | Open drainage grate, missing manhole cover, pothole. Since 0.13.0 each is marked: yellow and black warning stripes painted round it and a warning triangle with a HOP plate floating above, visible from 120 m and fading as the rider arrives | Hop |
| Overhead | Low scaffolding | Duck |
| Solid | Skip, roadworks, bollards, market stall, stopped car, taxi, van, bus | Change lane |
| Ramp | Wooden ramp with chevrons | Ride it for air |
| Harmless | Large puddle (never marked: anything without stripes and a sign is safe to ride through) | Splash only |
| Moving | Oncoming bus, taxi, van, car in the right-hand lane | Keep out of that lane |

## Power-ups (new in 0.2.0)

Pickups float in a beam of light in a lane that is safe to ride, in the clear
stretch between two rows. Riding through one starts it; any height counts. The
first pickup of every run is always a Rush, 150 m or more from the start. The
same power-up never comes twice in a row. Active power-ups show as chips with a
shrinking timer bar under the hearts.

| Power-up | Lasts | What it does |
| --- | --- | --- |
| Rush | 4.5 s | Speed x1.42 (up to 48 m/s, 108 mph). Anything hit is knocked flying for 30 points instead of costing a heart. Wider view, lower shaking camera, orange screen edges, a trail off the back wheel, faster beat. 1.2 s of protection when it ends |
| Magnet | 10 s | Coins up to 17 m ahead fly in from every lane |
| Shield | 20 s, or until used | A blue bubble that takes one knock instead of a heart, then 1.2 s of protection |
| x2 | 12 s | Everything scores double, on top of the combo multiplier |

## Angry drivers (new in 0.2.0)

Every oncoming vehicle has a driver who leans out of the right-hand window,
shakes a fist and shouts as the rider gets close (a comic shout bubble: "OI!",
"WATCH IT!", "MOVE!", "GET OFF THE ROAD!", "USE THE CYCLE LANE!", "#@&%!"),
with two stabs on the horn. Three in four of the stopped cars, taxis, vans and
buses along the kerb do the same as the rider squeezes past, from the window
that faces the road. It is decoration and sound only: drivers never change the
rules or hit anyone. Since 0.14.0 the bubble shrinks away as the vehicle comes
alongside (it is gone at 3 m ahead of the rider), so it never covers the road
as the vehicle passes the camera.

## Pedestrians (new in 0.3.0)

Two to four people wait at every zebra crossing: commuter, shopper, tourist,
jogger, granny, builder, student or chef. They step off the kerb two to
three and a half seconds before the bike arrives. The first one from each
pavement walks into the rider's lane and stops there.

About two thirds of a second before the bike reaches them, everyone in the
road leaps to the nearest free spot that no lane runs through (a lane line, a
gutter or the kerb), then turns on the rider, shakes a fist and shouts in a
comic bubble. Each person in a group has a different line. When the bike has
gone they carry on across.

Rules:
- Pedestrians are never obstacles. They cannot be hit and cannot cost a heart,
  whatever the rider does. This was Philip's instruction ("they get out your
  way") and it keeps the fairness rules untouched.
- They also step out of the way of oncoming traffic.
- Holding the brake through a busy crossing is the polite option: nobody
  shouts, and the rider earns "Gave way" (40 points times the multiplier, and
  one step of combo). This follows the brief: reward braking, never reward a
  collision.

## Bus stops (new in 0.9.0)

Philip asked (28 November 2026): "i want to be able to run over a puddle and
spalsh pedestians waiting at a bus stop".

- Every so often one of the street's puddles is a long one (9 m) in the
  left-hand gutter beside a bus stop: a shelter on the pavement and three or
  four people waiting at the kerb just past the puddle's far end. The first
  can appear after 130 m and they are at least 150 m apart. A stop is never
  put on a zebra crossing.
- Ride through that puddle, on the ground, in the left-hand lane, and a sheet
  of water flies from the wheel over the queue. They jump, turn on the rider
  and shout (their own lines: NOT AGAIN!, MY HAIR!, THIS IS A NEW SUIT! and
  others). The camera glances at the pavement for half a second. Until
  0.13.0 time also slowed to about a third for 0.6 s; Philip asked for the
  splash not to slow the rider down, so the game now carries on at full
  speed.
- It scores 60 points a person times the multiplier, and one step of combo.
  Each queue can only be soaked once.
- It is free mischief: a puddle never costs a heart. Passing in another lane,
  or hopping the whole puddle, leaves them dry (and scores nothing).
- The waiting people never step into the road; they are scenery until soaked.

This rewards a cheeky choice of lane, not a collision, so it sits within the
brief's rule of never rewarding hitting people.

## The feeling of speed (new in 0.2.0)

Faster base speeds; a speedometer in mph; the camera drops towards the road
and the view widens as speed builds (up to 14 degrees, plus 9 in a Rush);
bright speed lines tear past the edges of the screen and thicken with speed;
the edges of the screen darken; a fine camera tremble at pace; a whoosh as
buses, vans and anything solid goes past the rider's shoulder; and music at
140 beats a minute (UK garage and ska flavoured, instrumental) that plays 6%
faster in a Rush.
Settings > Speed effects switches off the speed lines, the camera tremble and
the flickering screen edges for anyone who finds them too much; the speed
itself, the wider view and the Rush glow stay.

## Knocks

A knock costs one of three hearts, slows the bike briefly, drops the combo and
gives 1.7 s of protection. The third knock ends the run.

## Fairness rules (enforced in code and by tests)

- Obstacles come in rows. Every row leaves at least one lane that can be
  passed, and consecutive rows are far enough apart to react
  (1.35 s of travel early on, 0.82 s at 2,600 m).
- Oncoming traffic uses the right-hand lane only, in marked stretches. While a
  stretch is active the generator never forces the rider into that lane. A red
  warning and a horn come 2.4 s before a vehicle arrives.
- Zebra crossings are kept clear of obstacles.
- After a ramp, the next row is pushed beyond the landing point.
- A scripted rider must complete 6 km without a knock on eight different
  streets before the tests pass (since 0.15.0 that is six districts and six
  tunnels each), and 3 km from each of the new districts on two more.
- Nothing solid and no moving traffic is ever in a tunnel or on the lifting
  bridge; ramps stop 70 m before a tunnel and 75 m before the bridge.
- Riding straight off the lifting bridge always clears the gap.

## Scoring

| Source | Points (times the multiplier) |
| --- | --- |
| Distance | 1 per metre |
| Coin | 5 |
| Clean hop or duck | 20 |
| Close call with an oncoming vehicle | 50 |
| Trick | 100 to 250 |
| Smash during a Rush | 30 |
| Soaking a bus queue (0.9.0) | 60 for each person |
| Giving way at a busy crossing | 40 |
| Reaching the next district (0.15.0) | 500 |
| Jumping the lifting bridge (0.15.0) | 300 |
| Beating a courier (0.15.0) | 80 |

Combo: tricks add 2, close calls and clean hops add 1, every tenth coin adds 1.
Every 4 combo points raises the multiplier by one, up to x5. The combo runs out
after 6 s without a scoring move (coins top it up slightly) and is lost on a
knock.

## Difficulty

Speed rises with distance. New obstacle patterns unlock at 260 m, 750 m and
1,600 m: first single obstacles, then two-lane blocks and ramps, then full rows
that must be hopped or ducked, then mixed rows. Oncoming traffic starts at
260 m and gets more frequent. Rows are spaced by time, not distance, so the
higher speeds of 0.2.0 leave the same time to react.

## Streets

The road is generated in 40 m pieces: straights and gentle bends, never an
endless straight line. In Camden five street styles rotate: high street, lock
(market arches), terrace, canal side and market. Two set pieces appear: the
Camden railway bridge and a zebra crossing with Belisha beacons.

## Districts (new in 0.15.0)

Philip (3 December 2026) asked for more stages and approved all six ideas in
two batches. The first batch is in: three districts after Camden, joined
into one ride.

**How they join.** The ride passes through the districts in a fixed order:
Camden, The City, South Bank, Soho, then Camden again. Each is 22 pieces of
street (880 m) and then a 3-piece tunnel (120 m), so a new district starts
every 1,000 m. A tunnel is a breather: straight, no obstacles, no traffic,
one weaving line of coins. Coming out, the district's name crosses the
screen and pays 500 points (times the multiplier). The first arrival unlocks
the district; the home screen then offers "Start in" for every district
reached. Difficulty goes on rising with distance whatever the district.

| District | Light | Streets | Its own things |
| --- | --- | --- | --- |
| Camden | Afternoon, after the rain | High street, lock, terrace, canal, market | As before |
| The City | 8:59 AM, cold and blue | Towers, lanes, exchange | A coffee queue of bankers to soak; office workers sprinting across anywhere; a courier in the gutter who races you (80 points for beating them by pedalling hard); a crane's load of steel beams to duck under; taxis and vans at the kerb |
| South Bank | Sunset by the river | Riverside, undercroft, wharf | The trick stage: extra ramps; living statues that step out; pigeons that go up in your face; and the lifting bridge |
| Soho | Midnight, in the rain | Neon, theatre | Neon on a wet road; half the oncoming traffic is night buses; pedicabs at the kerb; a theatre queue to soak; Chinatown and its lion dance |

**Set pieces** are always at the same place in their district, on a dead
straight road, and the piece before them is straight too so they are seen
coming.

- *The lifting bridge* (South Bank, about 490 m in). Both leaves are up.
  All three lanes ride up the near leaf and fly the 5 m gap: 300 points
  (times the multiplier). No obstacles, ramps or traffic for 60 m before it.
- *Chinatown* (Soho, 280 to 480 m in): a gate at each end, lanterns across
  the street, and in the middle a lion dance crossing the road between two
  drummers.

**Rules kept.** Nobody on foot can cost a heart: not the bankers, the
statues or the lion (the lion only ever leaps to a pavement). Pigeons and
couriers cannot be hit. The one new way to lose a heart is the river:
riding straight off the leaf always clears the gap, but hopping early or
coming down short lands in the water, which costs a heart (unless a Rush or
Shield is running) and throws the rider out onto the far leaf.

**The title screen** stays in the chosen district with none of its people
or set pieces.

**Still to come (batch two, after Philip has played these):** Notting Hill
carnival, Westminster and the royal parks, Docklands.

## Interface

HUD after the concept board: portrait, three hearts and a combo bar top left;
coin count, pause and multiplier top right; score, distance and speed in the
middle; active power-ups under the hearts.
Touch devices get round PEDAL, BRAKE and HOP buttons (HOP turns into TRICK in
the air). Since 0.9.0 every button is in the arcade style Philip chose (sheet
21, set B): chunky, slanted, yellow with a navy outline, red while pressed.
Since 0.14.0 the buttons are pictures of Blender models (glossy plates and
domed round buttons), not CSS drawings; they behave the same. Since 0.14.1
the round touch buttons are 100 px across (84 px on a phone held sideways),
so that the words fit inside the yellow face.
The title screen (0.9.0, sheet 19 design C; since 0.9.1 he pedals in a
straight line, not a skid) shows the rider riding towards
the camera with a cab, a van and a bus on his tail (since 0.11.0 the taxi
driver, the van driver's mate and the bus driver lean out as character
models, shaking their fists), and (since 0.10.0) his
little sister standing on the back pegs, holding on behind his shoulders,
peeking past him and waving now and then (she is on the home screen only and
plays no part in a run), under the animated logo
(sheet 20 storyboard 1: it skids in, HOUR slams down, the wheel spins). The first three runs teach lane change, hop and duck one at a time.
Controller (0.12.0): left stick or D-pad changes lane, A or up hops and
tricks, B or down ducks, X tricks, RT or RB pedals, LT or LB brakes, Y or
Menu pauses. In menus the stick or D-pad moves a white highlight, A presses,
B goes back, the right stick scrolls. The reminder strip, the first-run
hints and How to play change their wording to the controller's buttons
while it is in use. On an Xbox, or with `?tv`, the interface is drawn larger
(page height over 720) and kept clear of the edges of the television, and
the home screen tells the player to hold Menu and choose "Use game
controls", without which Edge keeps the controller to itself.
Leaderboard (0.13.0): a top ten kept on the device, opened from the home
screen and shown on the game over screen beside the run. A run that makes
it asks for three initials (letters and digits), remembered for next time.
It starts with ten house scores from 1,000 (CAT) to 50,000 (BUS). Online
tables are not built: Philip chose "On each device for now".
Menus: main menu, leaderboard, how to play, settings (sound, music, speed effects, graphics, swipe length,
3D models, keyboard controls, reset progress), pause, game over (now with
top speed and smashes).

## Not in the prototype yet

Planned in the brief and not built: sharp corners, T-junctions and crossroads;
traffic travelling the same way, turning or stopping; pedestrians away from
the crossings; other cyclists; wheelie, manual and 180 spin; slow-motion
power-up; daily challenges; character and bike unlock screens (districts
unlock by being reached since 0.15.0);
customisation; recorded sound effects; separate menu and Rush music.
Coins are already banked into a wallet and unlock tables exist in the save
file, so progress made now will count later.

## Open design questions for Philip

1. Should a tap anywhere stay as a trick input, or is the button enough?
2. Is three hearts the right length of run, or should runs end on the first
   hit with vehicles (as in the classic runners)?
3. Pedestrians now always jump clear and can never cost a heart. Is that
   right, or should riding straight at someone ever cost something?

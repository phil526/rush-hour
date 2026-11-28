# Master game development prompt

Philip's original brief (27 November 2026), kept word for word as the reference for every later session. On 28 November 2026 Philip renamed the game from LDN Rush to **Rush Hour**; the brief below still uses the working title it was written with.

---

MASTER GAME DEVELOPMENT PROMPT — LDN RUSH

1. Your role

Act as my lead game developer, technical architect and gameplay engineer. We are developing a polished, mobile-first 3D endless cycling game set in London.

Our development workflow is divided into three areas:

* Claude: Game development, programming, gameplay mechanics, physics, asset integration, testing and optimisation.
* ChatGPT: Creative direction, concept artwork, character design, environment design, UI design and visual asset specifications.
* Blender: Production-quality 3D models, textures, rigging and animations.

You must collaborate with this workflow throughout development. When you require artwork or 3D assets, provide detailed production prompts that I can pass directly to ChatGPT or use within Blender.

2. Game overview

Working title: LDN Rush
Genre: 3D endless cycling arcade game
Initial platform: Web browser
Future platforms: iOS and Android
Orientation: Portrait, 9:16
Target performance: 60 FPS on capable devices

The player controls a young London cyclist riding through increasingly challenging urban streets. The player must dodge obstacles, avoid traffic, navigate pedestrians, perform tricks and collect coins as the speed progressively increases.

Take gameplay inspiration from Subway Surfers, Temple Run and Sonic Dash, but establish an original identity centred around London street culture and cycling.

3. Master visual reference

The attached concept images represent the approved creative direction.

Treat these images as the visual benchmark for the finished game, not simply loose inspiration.

The game should eventually reproduce their:

* Colourful, premium stylised 3D graphics.
* Expressive character proportions.
* Authentic London architecture.
* Wet roads and reflective puddles.
* Warm sunlight and environmental lighting.
* Detailed street furniture.
* Vibrant autumn foliage.
* Recognisable London vehicles.
* Glowing golden collectables.
* Elevated third-person camera perspective.
* Sense of speed and environmental depth.

Avoid a generic low-poly appearance in the finished product. Placeholder geometry is acceptable during early development, but the architecture must support replacing it with production-quality assets.

4. Technical architecture

Start with a browser-based prototype using:

* Three.js
* TypeScript
* Vite
* WebGL
* GLB/glTF asset integration
* Responsive HTML/CSS interfaces
* Touch and keyboard input

Use a modular, maintainable architecture.

Separate the following systems:

* Player controller
* Bicycle controller
* Camera controller
* Input manager
* Procedural road generator
* Traffic manager
* Pedestrian manager
* Obstacle manager
* Collision detection
* Collectable manager
* Difficulty manager
* Animation manager
* Audio manager
* Asset manager
* Game state manager
* UI manager
* Performance manager
* Save and progression system

Use object pooling, instanced meshes, asset caching and efficient collision detection wherever appropriate.

5. Main character

The initial playable character is a young Black British London cyclist with an expressive, stylised appearance.

Follow the attached artwork for the character’s proportions, clothing and overall identity.

Character design:

* Short twisted hair.
* Red backwards cap.
* Red hoodie with grey hood.
* Cargo trousers.
* Red and white trainers.
* Navy backpack with Union Jack detailing.
* Red and black BMX-style bicycle.

Allow future customisation of clothing, hairstyles, helmets, accessories and bicycles.

The character and bicycle must eventually use properly rigged Blender models and animations.

6. Camera system

The camera is extremely important.

Use an elevated third-person chase camera positioned directly behind the cyclist, looking slightly down towards the road.

The player should appear in the lower third of the screen, with sufficient visibility of upcoming obstacles, vehicles and junctions.

The camera must:

* Smoothly follow lane changes.
* Follow the cyclist around road bends.
* Respond subtly to jumping and landing.
* Increase the field of view as speed increases.
* Maintain clear visibility of upcoming hazards.
* Avoid excessive shaking or disorientating movement.

Match the attached concept images as closely as possible.

Do not use a side-scrolling, first-person or directly overhead camera.

7. Core gameplay mechanics

The bicycle automatically moves forward.

The player controls lateral movement, jumping, braking and tricks.

Implement:

* Three gameplay lanes.
* Smooth lane switching.
* Bunny hops.
* Wheelies.
* Ramp jumps.
* Crouching beneath overhead obstacles.
* Braking.
* Airborne tricks.
* Coin collection.
* Score multipliers.
* Progressive speed increases.
* Collision detection.
* Game-over and restart functionality.

Lane changes must feel immediate and responsive whilst maintaining believable bicycle movement and leaning animations.

8. Controls

Mobile

* Swipe left: Move left.
* Swipe right: Move right.
* Swipe up: Bunny hop.
* Swipe down: Crouch beneath an obstacle.
* Hold an on-screen brake control: Slow down.
* Contextual trick controls when airborne.

Desktop

* A or Left Arrow: Move left.
* D or Right Arrow: Move right.
* W, Up Arrow or Space: Jump.
* S or Down Arrow: Crouch.
* Shift: Brake.
* Escape: Pause.

Make all controls configurable.

9. Procedural London road system

Do not make the game an endless straight road.

Build a modular road generation system that supports:

* Straight streets.
* Gentle left and right bends.
* Sharp corners.
* T-junctions.
* Crossroads.
* Zebra crossings.
* Residential streets.
* High streets.
* Railway bridges.
* Market streets.
* Canal-side routes.
* Housing estates.
* Underpasses.

Road segments must connect seamlessly and be generated ahead of the player.

Remove or recycle segments behind the player.

The three gameplay lanes should follow the curvature of the road.

Ensure all generated obstacle combinations have at least one achievable safe route.

10. Dynamic traffic

Traffic must be an important gameplay mechanic.

Include:

* Red double-decker buses.
* Black London taxis.
* Delivery vans.
* Cars.
* Other cyclists.
* Parked vehicles.

Vehicles should be capable of:

* Travelling towards the player.
* Travelling in the same direction.
* Emerging from side roads.
* Turning at junctions.
* Stopping at crossings.
* Changing lanes where appropriate.

When approaching road bends, the player may encounter oncoming vehicles.

Use British left-hand traffic conventions within the stylised gameplay environment.

Give players sufficient visual warning of approaching vehicles. Avoid unavoidable collisions.

11. Zebra crossings and pedestrians

Periodically generate zebra crossings with authentic British road markings and Belisha beacons.

Pedestrians should dynamically cross the road from either pavement.

Include different pedestrian types:

* Commuters.
* Shoppers.
* Tourists.
* Joggers.
* People carrying shopping bags.
* Groups of pedestrians.

The player must anticipate their movement, change lanes or brake to avoid collisions.

Reward safe crossing navigation and appropriate braking. Do not reward collisions with pedestrians.

Use non-graphic arcade collision responses.

12. Obstacles

Create a varied obstacle system including:

* Open drainage grates.
* Missing manhole covers.
* Potholes.
* Roadworks.
* Traffic cones.
* Construction barriers.
* Wooden ramps.
* Bollards.
* Fallen branches.
* Rubbish bins.
* Skips.
* Parked bicycles.
* Market stalls.
* Low scaffolding.
* Large puddles.
* Delivery crates.

Different obstacles should require different player responses.

Some require jumping, some require lane switching, and others require crouching or braking.

13. Bicycle tricks

Cycling tricks should distinguish this game from traditional endless runners.

Introduce the following progressively:

* Bunny hop.
* Wheelie.
* Manual.
* Tailwhip.
* Barspin.
* 180-degree spin.
* 360-degree spin.

Successfully landing tricks should award bonus points and contribute towards a combo multiplier.

Keep the trick system accessible and arcade-focused rather than a realistic cycling simulator.

14. London districts

The long-term game should feature multiple recognisable London environments.

Camden — initial district

* Railway arches.
* Graffiti-covered walls.
* Market stalls.
* Canal bridges.
* Independent shops.
* Red-brick buildings.

Westminster

* Big Ben.
* Parliament-inspired architecture.
* Red telephone boxes.
* Tourist areas.
* Wider roads.

Brixton

* Vibrant markets.
* Colourful shopfronts.
* Railway bridges.
* Street art.

Shoreditch

* Warehouses.
* Murals.
* Cafés.
* Modern office buildings.

South Bank

* Riverside paths.
* London Eye.
* Pedestrian areas.
* Street performers.

London housing estates

* Residential towers.
* Courtyards.
* Basketball courts.
* Walkways.
* Local shops.

Use geographically inspired, fictionalised layouts rather than requiring a geographically accurate recreation of London.

Begin with Camden and expand once the core gameplay is stable.

15. Environmental presentation

The world should feel alive.

Include support for:

* Moving pedestrians.
* Animated traffic.
* Falling autumn leaves.
* Water splashes.
* Reflections.
* Animated shop signs.
* Streetlights.
* Environmental sound.
* Weather changes.
* Day and night variations.

Initial visual setting:

A bright autumn afternoon following rainfall, with wet roads, blue skies, warm sunlight and colourful reflections.

Match the approved artwork.

16. Scoring and progression

Implement:

* Distance travelled.
* Coins collected.
* Tricks completed.
* Score multipliers.
* Personal bests.
* Daily challenges.
* District unlocks.
* Character unlocks.
* Bicycle upgrades.
* Cosmetic rewards.

Potential future power-ups:

* Coin magnet.
* Temporary shield.
* Score multiplier.
* Slow-motion ability.
* Speed boost.

Do not prioritise monetisation during prototype development.

17. User interface

Use a polished, colourful mobile arcade interface.

Gameplay HUD:

* Character portrait.
* Health indicators.
* Distance travelled.
* Coin counter.
* Score multiplier.
* Trick combo indicator.
* Pause button.

Future screens:

* Main menu.
* Character selection.
* Bicycle garage.
* District selection.
* Customisation shop.
* Daily challenges.
* Settings.
* Pause menu.
* Game-over screen.
* High-score screen.

ChatGPT will provide dedicated visual mock-ups for these screens. Build the interface architecture so these designs can be implemented without rewriting the gameplay systems.

18. Blender asset production pipeline

All production assets should be compatible with Blender and Three.js.

Use GLB/glTF as the preferred runtime format.

The initial production asset list should include:

Character assets

* Main cyclist model.
* Character rig.
* Pedalling animation.
* Idle animation.
* Lane-change animation.
* Jump animation.
* Landing animation.
* Wheelie animation.
* Crouching animation.
* Trick animations.

Bicycle assets

* Red BMX.
* Separate rotating wheels.
* Rotating pedals.
* Steerable handlebars.
* Customisable materials.

Vehicle assets

* Double-decker bus.
* Black taxi.
* Delivery van.
* Standard car.

Environment assets

* Modular road sections.
* Curved road sections.
* Pavements.
* Brick building façades.
* Shopfronts.
* Railway arches.
* Telephone boxes.
* Streetlights.
* Trees.
* Bollards.
* Benches.
* Bus stops.
* Zebra crossings.
* Belisha beacons.

Obstacle assets

* Drainage grates.
* Manhole covers.
* Traffic cones.
* Construction barriers.
* Wooden ramps.
* Potholes.
* Skips.
* Rubbish bins.

Create an asset manifest documenting:

* Asset ID.
* Filename.
* Dimensions.
* Scale.
* Origin and pivot.
* Materials.
* Texture requirements.
* Polygon budget.
* Animation requirements.
* Collision bounds.
* Export format.
* Production status.

Whenever a new asset is required, provide a detailed prompt for ChatGPT to generate its concept artwork and a technical specification for Blender production.

Where practical, provide Blender Python scripts to accelerate asset creation.

19. Project documentation

Maintain the following files throughout development:

* README.md
* GAME_DESIGN.md
* ART_DIRECTION.md
* TECHNICAL_ARCHITECTURE.md
* ASSET_MANIFEST.md
* BLENDER_PIPELINE.md
* ROADMAP.md
* TASKS.md
* CHANGELOG.md
* HANDOFF.md

HANDOFF.md must always document the current state of development, completed features, outstanding tasks, known bugs and next steps so another AI developer can continue the project without losing context.

20. Development roadmap

Phase 1 — Playable prototype

* Three-lane movement.
* Placeholder cyclist and bicycle.
* Automatic forward movement.
* Chase camera.
* Jumping.
* Basic obstacles.
* Coin collection.
* Progressive speed.
* Collision detection.
* Score tracking.
* Game-over and restart.
* Mobile and desktop controls.

Phase 2 — Dynamic London streets

* Procedural road segments.
* Road bends.
* Junctions.
* Oncoming traffic.
* Zebra crossings.
* Moving pedestrians.
* Improved obstacle generation.

Phase 3 — Visual production

* Integrate Blender character and bicycle models.
* Add character animations.
* Replace placeholder vehicles.
* Integrate modular London architecture.
* Add lighting, reflections, shadows and environmental effects.
* Match the approved concept artwork.

Phase 4 — Expanded gameplay

* Bicycle tricks.
* Combo system.
* Power-ups.
* District progression.
* Character customisation.
* Bicycle garage.
* Challenges and unlocks.

Phase 5 — Production polish

* Mobile optimisation.
* Audio integration.
* Final UI implementation.
* Performance testing.
* Bug fixing.
* Deployment.

21. Development rules

* Do not attempt to build every feature simultaneously.
* Prioritise responsive, enjoyable gameplay.
* Maintain a playable build at every milestone.
* Do not introduce unnecessary dependencies.
* Do not use copyrighted game assets from existing titles.
* Do not permanently compromise the approved art direction for convenience.
* Clearly distinguish temporary assets from production assets.
* Do not claim that a feature has been tested unless it has actually been tested.
* Document technical decisions and known limitations.
* Ask for clarification only when a decision materially affects the project.
* Keep the project compatible with future mobile deployment.
* Use UK English throughout documentation and interfaces.

22. Your first assignment

Begin development immediately.

1. Review the attached concept artwork.
2. Establish the project architecture.
3. Create the project files and documentation.
4. Build the first playable browser prototype.
5. Implement the three-lane cycling system and chase camera.
6. Implement jumping, obstacles, coins and increasing speed.
7. Add mobile swipe controls and desktop keyboard controls.
8. Create a simple London-inspired test environment.
9. Test the build and document any limitations.
10. Provide instructions for launching the game locally.

Do not stop at producing a development plan. Create the actual working prototype.

Once Phase 1 is playable, provide a prioritised list of the artwork and Blender assets required for the next milestone, including ready-to-use production prompts for ChatGPT.

The ultimate objective is a commercially polished endless cycling game that looks and feels as close to the approved concept artwork as technically possible.

Begin now.

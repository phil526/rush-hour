// Central tuning values. Everything gameplay-related that is likely to be
// adjusted during play-testing lives here so it can be changed in one place.

export const VERSION = '0.15.0';
export const GAME_NAME = 'Rush Hour';

export const CFG = {
  road: {
    laneWidth: 2.6,        // metres between lane centres
    halfWidth: 4.5,        // carriageway half width (kerb to centre)
    pavement: 3.6,         // pavement depth each side
    chunkLength: 40,       // metres per road segment
    chunksAhead: 7,        // segments kept in front of the rider
    chunksBehind: 1,
    bendRadius: 115,       // metres, gentle bends used in Phase 1
    maxHeading: 0.95,      // radians; keeps the road heading roughly "up the screen"
    kerbHeight: 0.14,
  },
  speed: {
    start: 14,             // m/s at the start of a run (31 mph)
    max: 34,               // m/s top speed (76 mph: it is an arcade game)
    rampDistance: 1100,    // metres; larger = slower build-up
    accel: 9,
    brakeFactor: 0.5,      // fraction of cruising speed while braking
    brakeDecel: 24,
    hurtFactor: 0.6,       // speed kept straight after a knock
    pedalFactor: 1.3,      // cruising speed is multiplied by this while the pedal button is held
    pedalAccel: 2.2,       // and the bike picks up speed this many times quicker
    coastDecel: 7,         // m/s2 easing back to cruising speed when the pedal button is let go
  },
  player: {
    halfWidth: 0.32,
    halfLength: 0.6,
    height: 1.7,
    crouchHeight: 0.98,
    laneSnap: 15,          // 1/s; higher = snappier lane changes
    jumpVelocity: 7.9,
    gravity: 22,
    fastFallGravity: 60,
    crouchTime: 0.75,
    jumpBuffer: 0.14,
    hearts: 3,
    invulnerable: 1.7,
    rampLaunch: 10.4,      // upward speed leaving a ramp
    rampMinSpeed: 12,
  },
  tricks: {
    duration: 0.44,
    list: [
      { id: 'barspin', label: 'Barspin', points: 100 },
      { id: 'tailwhip', label: 'Tailwhip', points: 150 },
      { id: 'spin360', label: '360 spin', points: 250 },
    ],
    /** Done automatically off a ramp, one after another. They take longer than a hop trick, and a ramp gives the air for it. */
    ramp: [
      { id: 'backflip', label: 'Backflip', points: 300, duration: 0.78 },
      { id: 'superman', label: 'Superman', points: 200, duration: 0.72 },
      { id: 'frontflip', label: 'Front flip', points: 350, duration: 0.78 },
    ],
  },
  score: {
    perMetre: 1,
    pedalBonus: 1.5,       // distance points are multiplied by this while pedalling hard
    coin: 5,
    nearMiss: 50,
    cleanHop: 20,
    comboTime: 6,          // seconds a combo stays alive without a new event
    comboPerLevel: 4,      // combo events needed per multiplier step
    maxMultiplier: 5,
  },
  spawn: {
    ahead: 270,            // metres ahead of the rider that the street is populated
    firstRow: 70,
    gapTimeEasy: 1.35,     // seconds between obstacle rows at the start
    gapTimeHard: 0.82,
    hardDistance: 2600,
    coinSpacing: 2.2,
    coinHeight: 0.95,
  },
  powerups: {
    first: 150,            // metres before the first pickup can appear
    spacing: [240, 400] as [number, number],
    rushTime: 4.5,
    rushSpeed: 1.42,       // speed multiplier during a rush
    rushGrace: 1.2,        // seconds of protection after a rush or a broken shield
    magnetTime: 10,
    magnetReach: 17,       // metres ahead that coins are pulled from
    shieldTime: 20,
    doubleTime: 12,
    smash: 30,             // points for each thing knocked aside during a rush
  },
  pedestrians: {
    perCrossing: [2, 4] as [number, number],
    pace: [1.5, 2.2] as [number, number],          // walking speed, m/s
    stepOut: [2.0, 3.6] as [number, number],       // seconds before the rider arrives that they step off the kerb
    shoutTime: 2.4,        // seconds away that the shouting starts
    dodgeTime: 0.65,       // seconds away that they leap clear
    scurry: 6.5,            // m/s while leaping clear
    giveWay: 40,           // points for braking through a busy crossing
  },
  busStops: {
    first: 130,            // metres before the first bus stop can appear
    minGap: 150,           // metres between bus stops
    queue: [3, 4] as [number, number],   // people waiting
    puddle: 9,             // length of the puddle in the gutter, metres (the obstacle `gutter`)
    ahead: 7.5,            // the queue stands this far beyond the puddle's middle (just past its far end), so it is still in view when the wave hits
    soak: 60,              // points for each person soaked
    wave: 0.6,             // seconds the sheet of water takes to reach the queue (looks only)
    glance: 0.5,           // seconds the camera looks across at the queue
    // Philip (29 November 2026): soaking the queue must not slow the rider down. Until 0.13.0 the game dropped into
    // slow motion for 0.6 s as the wave landed. A time above 0 here brings that back.
    slowTime: 0,           // seconds of slow motion as the wave lands (0 = none)
    slowScale: 0.3,        // how slow, when there is any
  },
  traffic: {
    firstZone: 260,
    zoneLength: [320, 520] as [number, number],
    quietLength: [240, 420] as [number, number],
    spawnDistance: 250,
    speed: [9, 12.5] as [number, number],
    interval: [1.5, 3.8] as [number, number],
  },
  camera: {
    back: 5.0,
    height: 3.4,
    lookAhead: 9.6,
    lookHeight: 1.0,
    fov: 60,               // vertical field of view in portrait
    fovLandscape: 50, backLandscape: 7.2, heightLandscape: 3.2,
    fovSpeedBoost: 14,
    fovRushBoost: 9,
    lateralFollow: 0.62,
  },
  districts: {
    bonus: 500,            // points for reaching the next district
    bridgeJump: 300,       // points for the jump over the lifting bridge
    courier: 80,           // points for beating a courier
  },
  fog: { near: 70, far: 265 },
};

export const LANE_X = [-CFG.road.laneWidth, 0, CFG.road.laneWidth];

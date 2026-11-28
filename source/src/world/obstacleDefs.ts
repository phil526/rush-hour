// Obstacle catalogue. Sizes are gameplay collision boxes in metres; the
// visuals for each id are looked up separately by the asset manager, so a
// placeholder mesh can be swapped for a Blender model without touching rules.

export type ObstacleResponse = 'jump' | 'duck' | 'avoid' | 'ramp' | 'none';

export interface ObstacleDef {
  id: string;
  label: string;
  response: ObstacleResponse;
  length: number;   // along the road
  width: number;    // across the lane
  yMin: number;     // collision band, metres above the road
  yMax: number;
  kerbOnly?: boolean;   // parked things belong in an outside lane
}

const def = (id: string, label: string, response: ObstacleResponse, length: number, width: number, yMin: number, yMax: number, kerbOnly = false): ObstacleDef =>
  ({ id, label, response, length, width, yMin, yMax, kerbOnly });

export const OBSTACLES: Record<string, ObstacleDef> = {
  // hop over
  cones: def('cones', 'Traffic cones', 'jump', 0.5, 2.2, 0, 0.72),
  barrier: def('barrier', 'Construction barrier', 'jump', 0.5, 2.3, 0, 0.95),
  branch: def('branch', 'Fallen branch', 'jump', 0.8, 2.3, 0, 0.5),
  crates: def('crates', 'Delivery crates', 'jump', 0.9, 1.9, 0, 0.8),
  drain: def('drain', 'Open drainage grate', 'jump', 1.5, 1.9, 0, 0.12),
  manhole: def('manhole', 'Missing manhole cover', 'jump', 1.2, 1.3, 0, 0.12),
  pothole: def('pothole', 'Pothole', 'jump', 1.3, 1.7, 0, 0.12),
  // duck under
  scaffold: def('scaffold', 'Low scaffolding', 'duck', 1.2, 2.5, 1.2, 3.0),
  // steer round
  skip: def('skip', 'Skip', 'avoid', 3.4, 1.9, 0, 1.5),
  roadworks: def('roadworks', 'Roadworks', 'avoid', 3.6, 2.3, 0, 1.3),
  bollards: def('bollards', 'Bollards', 'avoid', 0.45, 2.2, 0, 1.05),
  stall: def('stall', 'Market stall', 'avoid', 2.6, 2.3, 0, 2.5, true),
  car: def('car', 'Parked car', 'avoid', 4.1, 1.8, 0, 1.5, true),
  taxi: def('taxi', 'Parked taxi', 'avoid', 4.6, 1.85, 0, 1.8, true),
  van: def('van', 'Delivery van', 'avoid', 5.4, 2.05, 0, 2.3, true),
  bus: def('bus', 'Double-decker bus', 'avoid', 10.5, 2.5, 0, 4.4, true),
  // launch
  ramp: def('ramp', 'Wooden ramp', 'ramp', 3.2, 2.3, 0, 0.95),
  // cosmetic
  puddle: def('puddle', 'Large puddle', 'none', 2.8, 2.1, 0, 0.02),
  // the long puddle in the gutter by a bus stop: ride through it and the queue gets soaked
  gutter: def('gutter', 'Kerbside puddle', 'none', 9, 2.3, 0, 0.02),
};

export const LOW_IDS = ['cones', 'barrier', 'branch', 'crates'];
export const GROUND_IDS = ['drain', 'manhole', 'pothole'];
export const FULL_KERB_IDS = ['car', 'car', 'taxi', 'van', 'bus', 'skip', 'stall', 'roadworks'];
export const FULL_CENTRE_IDS = ['skip', 'roadworks', 'bollards'];
export const AFTER_RAMP_IDS = ['skip', 'barrier', 'crates', 'roadworks'];

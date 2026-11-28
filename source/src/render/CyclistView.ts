// The rider and his BMX.
//
// The bike is a Blender model in four parts (frame, steer, crank and a wheel
// used twice: assets/models/ldn_vehicle_bmx.glb, built by
// tools/blender/make_bmx.py from art sheet 02) which this file moves. The
// bike made of simple shapes below is the fallback when the model has not
// loaded or 3D models are switched off. The rider is a real 3D model when it has loaded (RiderModel.ts: a skinned mesh
// generated from the ChatGPT character sheet, posed here with IK), and a
// code-made placeholder until then, or when Settings > 3D models is Off, or
// if the model fails to load. Both are driven by the same numbers: where the
// hips are, how far he leans, and where the pedals and grips are.
//
// A Blender-made rider (ASSET_MANIFEST.md: LDN_Character_Rider) can replace
// the generated one without changes here, as long as its skeleton uses the
// usual humanoid bone names. The view reads only PlayerController,
// BicycleController and AnimationManager.

import * as THREE from 'three';
import type { BicycleController } from '../world/BicycleController';
import type { PlayerController } from '../world/PlayerController';
import type { AnimationManager } from './AnimationManager';
import { GeoBuilder } from './geo';
import { SKIN, SKIN_L, buildRiderHead } from './riderHead';
import { RiderModel, type RiderPose } from './RiderModel';

/** Hip-to-ankle length the model is scaled to: a boy of about 1.6 m on a 20 inch BMX. */
const MODEL_LEG = 0.69;
/** The same for his little sister on the back pegs: about 1.4 m, a little taller than life so that her face clears his shoulder. */
const PASSENGER_LEG = 0.54;
/** How she stands there: hips relative to the rear axle, lean forward and out to the side, and where her hands hold relative to his shoulders. */
const PASSENGER = { hipX: 0.1, hipZ: 0.07, lean: 0.58, side: 0.34, holdX: 0.78, holdY: 0.05, holdZ: 0.17 };

const RED = 0xd0262c, RED_D = 0xa81d23, BLACK = 0x17181c, HOOD = 0x9aa0a8, HOOD_D = 0x7d838c, CARGO = 0x6f6a55, CARGO_D = 0x5c5744, NAVY = 0x1f2f5c, NAVY_D = 0x16234a, WHITE = 0xf4f1ea, SILVER = 0xb9bcc4;
const CUFF = 0xe9e6e0;

const REAR = new THREE.Vector3(0, 0.26, 0.47);
const FRONT = new THREE.Vector3(0, 0.26, -0.5);
const BB = new THREE.Vector3(0, 0.29, 0.08);
const HEAD_Z = -0.38;
const CRANK = 0.15;
/** Height of the point a flip turns about: roughly the middle of bike and rider together. */
const FLIP_PIVOT = 0.78;

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
const xAxis = new THREE.Vector3(), yAxis = new THREE.Vector3(), zAxis = new THREE.Vector3();
const basis = new THREE.Matrix4();

/** Solve a two-bone chain: returns the middle joint in `out`. */
function solveJoint(root: THREE.Vector3, target: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, out: THREE.Vector3): void {
  d.subVectors(target, root);
  const dist = Math.min(Math.max(d.length(), 0.001), l1 + l2 - 0.001);
  d.normalize();
  const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  c.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  out.copy(root).addScaledVector(d, along).addScaledVector(c, h);
}

/** Aim a limb group (origin at its start, length along +Y) from one point to another. */
function aim(limb: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void {
  yAxis.subVectors(to, from).normalize();
  xAxis.set(1, 0, 0);
  zAxis.crossVectors(xAxis, yAxis).normalize();
  xAxis.crossVectors(yAxis, zAxis).normalize();
  basis.makeBasis(xAxis, yAxis, zAxis);
  limb.quaternion.setFromRotationMatrix(basis);
  limb.position.copy(from);
}

export class CyclistView {
  readonly root = new THREE.Group();
  private lean = new THREE.Group();
  private frame = new THREE.Group();
  private steer = new THREE.Group();
  private rider = new THREE.Group();
  private body = new THREE.Group();
  /** The generated 3D rider (see RiderModel.ts). Null until it has loaded; the placeholder shows meanwhile. */
  model: RiderModel | null = null;
  /** Settings can switch back to the placeholder. */
  useModel = true;
  private pose: RiderPose = {
    hip: new THREE.Vector3(), lean: 0, ankles: [new THREE.Vector3(), new THREE.Vector3()], footPitch: [0, 0],
    grips: [new THREE.Vector3(), new THREE.Vector3()], headYaw: 0, headPitch: 0, headRoll: 0,
  };
  /** His little sister, who stands on the back pegs on the home screen. Null until that model has loaded (or if the build has none). */
  passenger: RiderModel | null = null;
  private passengerPose: RiderPose = {
    hip: new THREE.Vector3(), lean: 0, ankles: [new THREE.Vector3(), new THREE.Vector3()], footPitch: [0, 0],
    grips: [new THREE.Vector3(), new THREE.Vector3()], headYaw: 0, headPitch: 0, headRoll: 0, roll: 0, wave: [0, 0],
  };
  private codeBike: THREE.Mesh[] = [];
  private modelBike: THREE.Mesh[] = [];
  private codeWheel!: THREE.BufferGeometry;
  private bikeMaterial!: THREE.Material;
  /** True when the Blender BMX is what is on screen. */
  bikeModelShown = false;
  private rearWheel: THREE.Mesh;
  private frontWheel: THREE.Mesh;
  private crank = new THREE.Group();
  private torso = new THREE.Group();
  private head = new THREE.Group();
  private lids!: THREE.Mesh;
  private look = 0;
  private limbs: { thigh: THREE.Group; shin: THREE.Group; foot: THREE.Group; upper: THREE.Group; fore: THREE.Group; hand: THREE.Mesh }[] = [];
  private hip = new THREE.Vector3(); private knee = new THREE.Vector3(); private ankle = new THREE.Vector3();
  private shoulder = new THREE.Vector3(); private elbow = new THREE.Vector3(); private grip = new THREE.Vector3(); private pole = new THREE.Vector3();

  constructor(material: THREE.Material, flagTexture: THREE.Texture) {
    const mesh = (g: GeoBuilder) => { const m = new THREE.Mesh(g.build(), material); m.castShadow = true; return m; };
    this.root.add(this.lean);
    this.lean.add(this.frame, this.steer, this.rider);

    // ---- wheels (shared geometry)
    const wg = new GeoBuilder();
    const tyre = new THREE.TorusGeometry(0.225, 0.04, 8, 20);
    tyre.rotateY(Math.PI / 2);
    wg.add(tyre, new THREE.Matrix4(), BLACK);
    const rim = new THREE.TorusGeometry(0.185, 0.012, 5, 18);
    rim.rotateY(Math.PI / 2);
    wg.add(rim, new THREE.Matrix4(), SILVER);
    for (let i = 0; i < 4; i++) wg.box(0.012, 0.37, 0.012, 0, 0, 0, SILVER, 0, (i * Math.PI) / 4);
    wg.cyl(0.03, 0.03, 0.1, 0, 0, 0, SILVER, 6, 0, Math.PI / 2);
    wg.cyl(0.028, 0.028, 0.34, 0, 0, 0, RED, 8, 0, Math.PI / 2);          // red pegs
    const wheelGeo = wg.build();
    this.codeWheel = wheelGeo;
    this.bikeMaterial = material;
    this.rearWheel = new THREE.Mesh(wheelGeo, material);
    this.frontWheel = new THREE.Mesh(wheelGeo, material);
    this.rearWheel.castShadow = this.frontWheel.castShadow = true;

    // ---- frame: pivots about the head tube for tailwhips
    this.frame.position.set(0, 0, HEAD_Z);
    const fz = -HEAD_Z;      // shift so frame-local z = bike z - HEAD_Z
    const fg = new GeoBuilder();
    const seatTop: [number, number, number] = [0, 0.66, 0.25 + fz];
    fg.tube(seatTop, [0, 0.78, -0.35 + fz], 0.024, RED);                          // top tube
    fg.tube([0, 0.62, -0.38 + fz], [BB.x, BB.y, BB.z + fz], 0.028, RED);           // down tube
    fg.tube(seatTop, [BB.x, BB.y, BB.z + fz], 0.024, RED);                        // seat tube
    for (const sx of [-0.05, 0.05]) {
      fg.tube([sx, BB.y, BB.z + fz], [sx, REAR.y, REAR.z + fz], 0.016, RED);       // chain stays
      fg.tube([sx, 0.64, 0.25 + fz], [sx, REAR.y, REAR.z + fz], 0.014, RED);       // seat stays
    }
    fg.tube([0, 0.6, -0.4 + fz], [0, 0.82, -0.36 + fz], 0.03, RED);                // head tube
    fg.tube([0, 0.66, 0.25 + fz], [0, 0.74, 0.27 + fz], 0.016, BLACK);             // seat post
    fg.box(0.14, 0.05, 0.27, 0, 0.765, 0.28 + fz, BLACK);                          // saddle
    fg.box(0.1, 0.035, 0.1, 0, 0.775, 0.17 + fz, BLACK);
    fg.cyl(0.085, 0.085, 0.012, 0.055, BB.y, BB.z + fz, BLACK, 12, 0, Math.PI / 2); // chainring
    this.codeBike.push(mesh(fg));
    this.frame.add(this.codeBike[0]);
    this.rearWheel.position.set(0, REAR.y, REAR.z + fz);
    this.frame.add(this.rearWheel);
    // cranks and pedals
    this.crank.position.set(0, BB.y, BB.z + fz);
    const cg = new GeoBuilder();
    for (const s of [-1, 1]) {
      cg.box(0.02, 0.03, CRANK, s * 0.075, 0, (s * CRANK) / 2, SILVER);
      cg.box(0.11, 0.025, 0.08, s * 0.14, 0, s * CRANK, RED);
    }
    this.codeBike.push(mesh(cg));
    this.crank.add(this.codeBike[1]);
    this.frame.add(this.crank);

    // ---- steering assembly: fork, front wheel, bars
    this.steer.position.set(0, 0, HEAD_Z);
    const sg = new GeoBuilder();
    for (const sx of [-0.055, 0.055]) sg.tube([sx, 0.62, -0.02], [sx, FRONT.y, FRONT.z - HEAD_Z], 0.018, BLACK);
    sg.tube([0, 0.82, 0.02], [0, 0.9, 0.0], 0.022, BLACK);                          // stem
    for (const sx of [-1, 1]) {
      sg.tube([sx * 0.07, 0.9, 0.0], [sx * 0.15, 1.05, 0.02], 0.016, BLACK);       // riser
      sg.tube([sx * 0.15, 1.05, 0.02], [sx * 0.34, 1.05, 0.04], 0.016, BLACK);     // bar
      sg.tube([sx * 0.24, 1.05, 0.03], [sx * 0.36, 1.05, 0.045], 0.022, 0x2a2a2e); // grip
    }
    sg.tube([-0.07, 0.9, 0], [0.07, 0.9, 0], 0.018, BLACK);
    sg.tube([-0.13, 1.0, 0.015], [0.13, 1.0, 0.015], 0.012, BLACK);                 // cross brace
    this.codeBike.push(mesh(sg));
    this.steer.add(this.codeBike[2]);
    this.frontWheel.position.set(0, FRONT.y, FRONT.z - HEAD_Z);
    this.steer.add(this.frontWheel);

    // ---- rider: the code-made placeholder body lives in `body`; the 3D model (when loaded) sits beside it
    this.lean.add(this.rider);
    this.rider.add(this.body);
    const tg = new GeoBuilder();
    // hoodie: a soft body rather than a box, darker towards the hem
    tg.ball(0.2, 0, 0.17, 0, RED, 1.0, 2, 0.22, 0.98, 0.66);                        // waist
    tg.ball(0.21, 0, 0.35, -0.005, RED, 0.95, 2, 0.12, 1.0, 0.68);                  // chest
    for (const sx of [-1, 1]) tg.ball(0.088, sx * 0.185, 0.44, 0, RED, 1, 2, 0.1);  // shoulders
    tg.ball(0.2, 0, 0.05, 0, RED_D, 0.3, 2, 0, 0.99, 0.68);                         // ribbed hem
    tg.ball(0.196, 0, 0.0, 0, 0xe9e6e0, 0.34, 2, 0, 0.99, 0.67);                    // long white T-shirt showing below it
    tg.ball(0.11, 0, 0.14, -0.1, RED_D, 0.5, 1, 0, 1, 0.38);                        // front pocket
    for (const sx of [-1, 1]) {                                                     // drawstrings
      tg.tube([sx * 0.05, 0.455, -0.14], [sx * 0.058, 0.3, -0.152], 0.0085, WHITE);
      tg.cyl(0.011, 0.011, 0.035, sx * 0.058, 0.285, -0.152, 0xd9d6cf, 6);
    }
    // big soft grey hood, as on the sheet: a thick collar round the neck that opens at the front, and the hood lying on the shoulders
    const collar = new THREE.TorusGeometry(0.118, 0.058, 10, 20);
    collar.rotateX(Math.PI / 2 - 0.34);
    tg.add(collar, new THREE.Matrix4().makeTranslation(0, 0.492, 0.016), HOOD, undefined, 0.25);
    tg.ball(0.17, 0, 0.47, 0.12, HOOD, 0.8, 2, 0.25, 1.25, 0.85);
    tg.ball(0.13, 0, 0.4, 0.165, HOOD_D, 0.75, 2, 0, 1.15, 0.6);
    for (const sx of [-1, 1]) tg.ell(0.07, 0.05, 0.075, sx * 0.13, 0.475, 0.05, HOOD, 0, 0, sx * -0.3, 2, 0.2);
    // navy backpack with rounded ends, a zipped pocket and side pockets
    tg.box(0.29, 0.3, 0.13, 0, 0.26, 0.2, NAVY);
    tg.cyl(0.065, 0.065, 0.29, 0, 0.41, 0.2, NAVY, 10, 0, Math.PI / 2);
    tg.cyl(0.065, 0.065, 0.29, 0, 0.11, 0.2, NAVY_D, 10, 0, Math.PI / 2);
    tg.box(0.2, 0.12, 0.04, 0, 0.14, 0.26, NAVY_D);
    tg.box(0.21, 0.012, 0.045, 0, 0.207, 0.26, SILVER);
    for (const sx of [-1, 1]) {
      tg.ball(0.05, sx * 0.15, 0.17, 0.2, NAVY_D, 1.5, 1, 0, 0.7, 1);
      tg.box(0.045, 0.36, 0.03, sx * 0.115, 0.31, -0.125, NAVY, 0, 0.06);           // shoulder straps
      tg.box(0.05, 0.03, 0.035, sx * 0.115, 0.24, -0.133, SILVER);                  // strap buckles
    }
    tg.tube([-0.04, 0.46, 0.2], [0, 0.5, 0.2], 0.009, BLACK); tg.tube([0, 0.5, 0.2], [0.04, 0.46, 0.2], 0.009, BLACK); // grab handle
    this.torso.add(mesh(tg));
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshBasicMaterial({ map: flagTexture }));
    flag.position.set(0, 0.34, 0.2675);
    this.torso.add(flag);
    this.body.add(this.torso);

    // ---- head: modelled after the ChatGPT character sheet (see riderHead.ts)
    const built = buildRiderHead(material);
    this.head.add(built.group);
    this.lids = built.lids;
    this.head.scale.setScalar(1.2);                              // the sheet gives him a big head, and it reads better on a phone
    this.body.add(this.head);

    for (const s of [-1, 1]) {
      // limbs taper from joint to joint, with a rounded joint at each end
      const limbGroup = (len: number, r0: number, r1: number, col: number, extra?: (g: GeoBuilder) => void, endJoint = true) => {
        const g = new GeoBuilder();
        g.cyl(r1, r0, len, 0, len / 2, 0, col, 10);
        g.ball(r0, 0, 0, 0, col, 1, 1);
        if (endJoint) g.ball(r1, 0, len, 0, col, 1, 1);
        extra?.(g);
        const grp = new THREE.Group();
        grp.add(mesh(g));
        this.body.add(grp);
        return grp;
      };
      const thigh = limbGroup(0.4, 0.096, 0.084, CARGO, g => {                      // baggy cargo trousers
        g.box(0.035, 0.13, 0.12, s * 0.08, 0.25, 0, CARGO_D);                       // cargo pocket
        g.box(0.04, 0.035, 0.125, s * 0.082, 0.3, 0, 0x7c7762);                     // and its flap
      });
      const shin = limbGroup(0.34, 0.084, 0.09, CARGO, g => {
        const roll = new THREE.TorusGeometry(0.078, 0.03, 8, 14); roll.rotateX(Math.PI / 2);
        g.add(roll, new THREE.Matrix4().makeTranslation(0, 0.315, 0), CARGO_D);     // rolled-up cuff
        g.cyl(0.05, 0.056, 0.11, 0, 0.39, 0, WHITE, 8);                             // sock
      });
      const foot = new THREE.Group();
      const sh = new GeoBuilder();
      sh.ell(0.058, 0.052, 0.135, 0, 0.066, -0.03, RED, 0, 0, 0, 2, 0.15);          // upper
      sh.box(0.118, 0.028, 0.25, 0, 0.016, -0.03, WHITE);                           // sole
      sh.ell(0.059, 0.014, 0.05, 0, 0.016, -0.15, WHITE, 0, 0, 0, 1);
      sh.ell(0.059, 0.014, 0.045, 0, 0.016, 0.09, WHITE, 0, 0, 0, 1);
      sh.ell(0.054, 0.04, 0.052, 0, 0.056, -0.128, WHITE, 0, 0, 0, 1);              // toe cap
      sh.box(0.121, 0.022, 0.1, 0, 0.062, 0.0, WHITE, 0, -0.5);                     // side stripe
      sh.ell(0.05, 0.035, 0.05, 0, 0.1, 0.035, RED_D, 0, 0, 0, 1);                  // padded collar
      sh.box(0.045, 0.012, 0.09, 0, 0.112, -0.05, WHITE, 0, 0.35);                  // laces
      foot.add(mesh(sh));
      this.body.add(foot);
      const upper = limbGroup(0.27, 0.066, 0.058, RED);
      const fore = limbGroup(0.27, 0.058, 0.052, RED, g => {
        g.cyl(0.058, 0.061, 0.06, 0, 0.225, 0, CUFF, 10);                           // white cuff, as on the sheet
        g.cyl(0.047, 0.047, 0.022, 0, 0.263, 0, BLACK, 10);                         // wristband
      }, false);
      const hd = new GeoBuilder();
      hd.ell(0.058, 0.044, 0.052, 0, 0, 0, SKIN, 0, 0, 0, 2);                       // fist round the grip
      for (let i = 0; i < 4; i++) hd.ball(0.017, s * (-0.036 + i * 0.024), 0.018, -0.042, SKIN_L, 1, 1);   // knuckles
      hd.ell(0.018, 0.018, 0.03, s * -0.05, -0.012, -0.02, SKIN, 0, 0, 0, 1);       // thumb
      const hand = mesh(hd);
      this.body.add(hand);
      this.limbs.push({ thigh, shin, foot, upper, fore, hand });
    }
  }

  /** Swap the placeholder for the loaded model. Returns false (and keeps the placeholder) if its skeleton is not usable. */
  setModel(scene: THREE.Object3D, texture: THREE.Texture | null): boolean {
    const model = new RiderModel(scene, texture, MODEL_LEG);
    if (!model.ok) return false;
    this.model = model;
    this.rider.add(model.group);
    return true;
  }

  /** Give the rider his passenger. Returns false if the model's skeleton is not usable (then nobody rides on the back). */
  setPassenger(scene: THREE.Object3D, texture: THREE.Texture | null): boolean {
    const model = new RiderModel(scene, texture, PASSENGER_LEG);
    if (!model.ok) return false;
    this.passenger = model;
    model.group.visible = false;
    this.rider.add(model.group);
    return true;
  }

  /** True when the passenger is on the back of the bike and on screen. */
  get passengerShown(): boolean { return !!this.passenger && this.passenger.group.visible; }

  /**
   * The passenger (the rider's little sister) rides "backie" style: standing on the rear axle pegs, holding on to the
   * top of his backpack just behind his shoulders, leaning out to one side to see past him. She is only there on the
   * home screen: in a run she would stand between the camera and the rider.
   */
  private ridePassenger(rider: RiderModel, show: boolean, time: number): void {
    const pm = this.passenger;
    if (!pm) return;
    pm.group.visible = show;
    if (!show) return;
    const P = this.passengerPose;
    const bob = Math.sin(time * 2.1) * 0.5 + 0.5;                 // her knees give a little with the road
    const ankleY = REAR.y + 0.03 + pm.ankleHeight;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1;
      P.ankles[i].set(s * 0.15, ankleY, REAR.z + 0.045);
      P.footPitch[i] = 0.04;
    }
    const side = PASSENGER.side + Math.sin(time * 0.35) * 0.05;   // leans towards the camera's side, and sways with it
    P.hip.set(PASSENGER.hipX, ankleY + (pm.thigh + pm.shin) * (0.94 - bob * 0.02), REAR.z + PASSENGER.hipZ);
    P.lean = PASSENGER.lean;
    P.roll = -side;
    // hands on the top of his backpack, just behind his shoulders (her arms are too short to reach right over them)
    rider.joint('lUpper', a); rider.joint('rUpper', b);
    P.grips[0].set(a.x * PASSENGER.holdX, a.y + PASSENGER.holdY, a.z + PASSENGER.holdZ);
    P.grips[1].set(b.x * PASSENGER.holdX, b.y + PASSENGER.holdY, b.z + PASSENGER.holdZ);
    // every so often the outside arm comes up in a wave
    const beat = time % 9;
    const up = Math.min(1, Math.max(0, Math.min(beat - 5.2, 8.2 - beat) * 3));
    P.wave![0] = 0; P.wave![1] = up;
    if (up > 0) P.grips[1].x += Math.sin(time * 9) * 0.05 * up;
    P.headYaw = -0.3 - Math.sin(time * 0.35) * 0.12 + Math.sin(time * 0.8) * 0.05;
    P.headPitch = 0.04 + Math.sin(time * 0.7) * 0.03;
    P.headRoll = -side * 0.35;
    pm.pose(P);
  }

  /** Swap the code-made bike for the Blender one, or back again with null. The parts share the code bike's hard points. */
  setBike(parts: { frame: THREE.BufferGeometry; steer: THREE.BufferGeometry; crank: THREE.BufferGeometry; wheel: THREE.BufferGeometry } | null): void {
    if (parts && !this.modelBike.length) {
      const groups = [this.frame, this.crank, this.steer], geos = [parts.frame, parts.crank, parts.steer];
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(geos[i], this.bikeMaterial);
        m.castShadow = true;
        groups[i].add(m);
        this.modelBike.push(m);
      }
    }
    const on = !!parts;
    for (const m of this.codeBike) m.visible = !on;
    for (const m of this.modelBike) m.visible = on;
    this.rearWheel.geometry = this.frontWheel.geometry = parts ? parts.wheel : this.codeWheel;
    this.bikeModelShown = on;
  }

  /** True when the 3D model is what is on screen. */
  get modelShown(): boolean { return !!this.model && this.useModel; }

  /** `menu` = the start screen is showing, so he turns to look at the camera; `time` drives the blink. */
  update(p: PlayerController, bike: BicycleController, anim: AnimationManager, menu = false, time = 0, dt = 0.016): void {
    this.root.visible = anim.visible;

    // whole-bike attitude
    // A skid turns the bike about its front wheel (the back end steps out) and tips it into the slide;
    // a flip turns it about the middle of bike and rider, not about the ground.
    const yaw = -bike.spin - bike.slide, flip = bike.flip;
    // pedalling hard: the bike rocks from side to side under him, in time with the cranks
    const rock = Math.sin(bike.crankAngle) * 0.11 * bike.sprint;
    const roll = -bike.lean - bike.slide * 0.42 * (1 - anim.crash) - anim.crash * 1.35 * bike.skidDir + rock;
    this.lean.rotation.set(bike.pitch + flip, yaw, roll, 'YXZ');
    this.lean.position.set(
      -FRONT.z * Math.sin(-bike.slide),
      anim.crash * 0.12 + FLIP_PIVOT * (1 - Math.cos(flip)),
      FRONT.z * (1 - Math.cos(bike.slide)) - FLIP_PIVOT * Math.sin(flip));
    this.lean.scale.y = 1 - anim.squash * 0.1;
    this.rearWheel.rotation.x = -bike.rearAngle;
    this.frontWheel.rotation.x = -bike.wheelAngle;
    this.frame.rotation.y = bike.whip;
    this.steer.rotation.y = -bike.steer * 1.4 + bike.barspin;
    this.crank.rotation.x = -bike.crankAngle;

    // rider body
    const sup = bike.superman, flipTuck = Math.abs(Math.sin(bike.flip / 2));
    const crouch = Math.max(anim.crouch, flipTuck * 0.45), stand = Math.max(anim.stand * (1 - anim.tuck * 0.4), bike.sprint * 0.8) * (1 - sup);
    const hipY = 0.86 + stand * 0.13 - crouch * 0.1 + sup * 0.2, hipZ = 0.26 - stand * 0.06 + crouch * 0.06 + sup * 0.12;
    const spine = -0.56 - crouch * 0.62 + stand * 0.12 - sup * 0.6;
    // a foot off the pedal: the inside foot dabs the road in a brake skid; both legs fly out behind in a superman
    const dab = bike.footDown, dabSide = bike.slide >= 0 ? 1 : -1;
    const dabY = -0.4 * Math.tan(Math.min(0.5, Math.abs(roll)));
    this.torso.position.set(0, hipY, hipZ);
    this.torso.rotation.x = spine;
    const neckY = hipY + Math.cos(spine) * 0.52, neckZ = hipZ + Math.sin(spine) * 0.52;
    this.look += ((menu ? 1 : 0) - this.look) * Math.min(1, dt * 4);
    const look = this.look;
    this.head.position.set(0, neckY + 0.215 - crouch * 0.03, neckZ - 0.03);
    this.head.rotation.x = crouch * 0.35 + look * (0.05 + Math.sin(time * 0.9) * 0.03);
    this.head.rotation.y = bike.lean * -0.5 - look * (0.36 + Math.sin(time * 0.35) * 0.12);
    this.head.rotation.z = look * Math.sin(time * 0.6) * 0.04;
    const blink = (time + 0.7) % 3.6;
    this.lids.visible = blink < 0.12 || (blink > 0.3 && blink < 0.38 && Math.floor(time / 3.6) % 3 === 0);

    const model = this.modelShown ? this.model : null;
    this.body.visible = !model;
    if (this.model) this.model.group.visible = !!model;
    if (model) {
      // the same riding position, expressed as targets for the model's skeleton
      const P = this.pose;
      P.hip.set(0, 0.885 + stand * 0.13 - crouch * 0.1 + sup * 0.2, 0.25 - stand * 0.07 + crouch * 0.12 + sup * 0.12);
      P.lean = 0.84 + crouch * 0.3 - stand * 0.18 + sup * 0.5;
      const st = bike.barspin ? 0 : -bike.steer * 1.4;
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1;
        const phase = bike.crankAngle + (s > 0 ? 0 : Math.PI);
        const pedalY = BB.y + Math.sin(phase) * CRANK, pedalZ = BB.z + Math.cos(phase) * CRANK;
        P.ankles[i].set(s * 0.14, pedalY + 0.014 + model.ankleHeight + anim.tuck * 0.22, pedalZ + 0.075 + anim.tuck * 0.05 * s);
        P.footPitch[i] = Math.sin(phase) * 0.22 * (1 - anim.stand);
        if (sup > 0.001) {
          c.set(s * 0.5, P.hip.y + 0.3, P.hip.z + 0.42);      // legs thrown out wide and back, so it reads from behind
          P.ankles[i].lerp(c, sup);
          P.footPitch[i] += sup * 1.1;
        }
        if (dab > 0.001 && s === dabSide) {
          c.set(s * 0.43, model.ankleHeight + dabY + 0.02, 0.02);
          P.ankles[i].lerp(c, dab);
          P.footPitch[i] *= 1 - dab;
        }
        // the wrist sits just behind and above the grip, so the palm rests on it
        const gx = s * 0.3, gz = 0.035;
        P.grips[i].set(gx * Math.cos(st) + gz * Math.sin(st), 1.05 + 0.045 + (bike.barspin ? 0.06 : 0), HEAD_Z - gx * Math.sin(st) + gz * Math.cos(st) + 0.065);
      }
      P.headYaw = this.head.rotation.y; P.headPitch = this.head.rotation.x - 0.06; P.headRoll = this.head.rotation.z;
      model.pose(P);
      this.ridePassenger(model, menu, time);
      return;
    }
    if (this.passenger) this.passenger.group.visible = false;

    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1, limb = this.limbs[i];
      // legs: foot on its pedal (lifted clear during a tailwhip)
      const phase = bike.crankAngle + (s > 0 ? 0 : Math.PI);
      const pedalY = BB.y + Math.sin(phase) * CRANK, pedalZ = BB.z + Math.cos(phase) * CRANK;
      this.ankle.set(s * 0.14, pedalY + 0.13 + anim.tuck * 0.22, pedalZ + 0.05 + anim.tuck * 0.05 * s);
      this.hip.set(s * 0.1, hipY - 0.02, hipZ);
      if (sup > 0.001) { c.set(s * 0.55, hipY + 0.34, hipZ + 0.5); this.ankle.lerp(c, sup); }
      if (dab > 0.001 && s === dabSide) { c.set(s * 0.43, 0.14 + dabY, 0.02); this.ankle.lerp(c, dab); }
      this.pole.set(s * 0.35, 0.2, -1);
      solveJoint(this.hip, this.ankle, 0.4, 0.42, this.pole, this.knee);
      aim(limb.thigh, this.hip, this.knee);
      aim(limb.shin, this.knee, this.ankle);
      limb.foot.position.set(this.ankle.x, this.ankle.y - 0.13, this.ankle.z - 0.03);
      limb.foot.rotation.x = Math.sin(phase) * 0.25 * (1 - anim.stand);

      // arms: hands on the grips (bars are followed unless they are spinning)
      const st = bike.barspin ? 0 : -bike.steer * 1.4;
      const gx = s * 0.3, gz = 0.035;
      this.grip.set(gx * Math.cos(st) + gz * Math.sin(st), 1.05, HEAD_Z - gx * Math.sin(st) + gz * Math.cos(st));
      if (bike.barspin) this.grip.y += 0.06;
      this.shoulder.set(s * 0.21, neckY - 0.06, neckZ + 0.03);
      this.pole.set(s * 1, -0.6, 0.5);
      solveJoint(this.shoulder, this.grip, 0.27, 0.27, this.pole, this.elbow);
      aim(limb.upper, this.shoulder, this.elbow);
      aim(limb.fore, this.elbow, this.grip);
      limb.hand.position.copy(this.grip);
    }
  }
}

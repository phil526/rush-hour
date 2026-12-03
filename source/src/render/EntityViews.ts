// Scene objects for everything that comes and goes: obstacles, vehicles, coins
// and the soft shadows beneath them. Objects are pooled and reused; coins and
// shadows are instanced (one draw call each).

import * as THREE from 'three';
import { CFG } from '../core/config';
import type { Pose } from '../core/types';
import { POWERUPS, POWERUP_IDS, type PowerUpId } from '../world/PowerUpManager';
import type { World } from '../world/World';
import type { AssetManager } from './AssetManager';
import { GeoBuilder } from './geo';
import { makeBeamTexture, makeDriver, makeHazardSignTexture, makeHazardStripeTexture, makePowerUpTexture, poseDriver, type DriverRig } from './extras';
import { GROUND_IDS, OBSTACLES } from '../world/obstacleDefs';
import { makePedestrian, posePedestrian, startPedestrian, type PedRig } from './pedestrians';
import type { Materials, Textures } from './Renderer';

const pose: Pose = { x: 0, y: 0, z: 0, heading: 0 };
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const v = new THREE.Vector3();
const sc = new THREE.Vector3();
const eul = new THREE.Euler();
const Y = new THREE.Vector3(0, 1, 0);

interface View { obj: THREE.Object3D; key: string; stamp: number; }

/** Headlamp positions on the Blender vehicles: half spacing and height. */
const LAMPS: Record<string, [number, number]> = { bus: [0.89, 0.9], taxi: [0.66, 0.9], van: [0.74, 0.98], car: [0.6, 0.74] };

/** The Blender token for each power-up. */
const TOKENS: Record<PowerUpId, string> = { rush: 'LDN_Pickup_Rush', magnet: 'LDN_Pickup_Magnet', shield: 'LDN_Pickup_Shield', double: 'LDN_Pickup_Double' };

const MAX_COINS = 260;
/** What the coin's Blender materials become under the polished-gold matcap. */
const COIN_TINTS = { LDN_MAT_CoinGold: 0xffe2a0, LDN_MAT_CoinGoldDeep: 0xf2b45a, LDN_MAT_CoinGoldPale: 0xfff3c4 };
const MAX_SHADOWS = 96;

/** The warning sign over a hole in the road: its size and height in metres, the stripe frame's width, and the distances ahead at which it appears and has faded away. */
const HAZARD = { size: 1.05, height: 1.85, band: 0.24, from: 120, gone: 3.5 };

/** Turn of the Blender bus shelter so its open side faces the road from the left-hand pavement. */
const BUS_STOP_TURN = -Math.PI / 2;

export class EntityViews {
  readonly group = new THREE.Group();
  private obstacleViews = new Map<number, View>();
  private vehicleViews = new Map<number, View>();
  private pickupViews = new Map<number, View>();
  private pedViews = new Map<number, View>();
  private stopViews = new Map<number, View>();
  private courierViews = new Map<number, View>();
  private flockViews = new Map<number, View>();
  private birdGeo: THREE.BufferGeometry[] | null = null;
  /**
   * Nothing beyond this track distance is drawn (0.15.0): the far end of the tunnel ahead, until the street's
   * pictures have been repainted for the district beyond it. The game sets it every frame.
   */
  limitS = Infinity;
  private iconTex = new Map<string, THREE.Texture>();
  private beamTex = makeBeamTexture();
  /** Warning paint round the holes in the road (0.13.0): one material, one frame per kind of hole. */
  private hazardPaint = new THREE.MeshBasicMaterial({ map: makeHazardStripeTexture(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  private hazardFrames = new Map<string, THREE.BufferGeometry>();
  private shield: THREE.Mesh;
  private rushGlow: THREE.Sprite;
  private lastTime = 0;
  /** Things knocked flying by a rush: they tumble away for a moment before going back in the pool. */
  private flying: { view: View; vx: number; vy: number; vz: number; life: number }[] = [];
  private pools = new Map<string, THREE.Object3D[]>();
  private coins: THREE.InstancedMesh;
  private coinCode: THREE.BufferGeometry;
  private coinModelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.3, emissive: 0x7a4c00, emissiveIntensity: 0.55 });
  /** The polished finish (0.11.0): the Blender coin drawn with a matcap of polished gold. Null until its picture has loaded. */
  coinPolish: THREE.MeshMatcapMaterial | null = null;
  /** True when the Blender coin is in use: it spins all the way round, where the flat placeholder only sways. */
  coinModel = false;
  private coinGlow: THREE.Points;
  private glowPos: Float32Array;
  private shadows: THREE.InstancedMesh;
  private stamp = 0;
  private generation = -1;

  constructor(private assets: AssetManager, private mats: Materials, private tex: Textures) {
    const coinGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.07, 22);
    coinGeo.rotateX(Math.PI / 2);
    this.coinCode = coinGeo;
    this.coins = new THREE.InstancedMesh(coinGeo, mats.coin, MAX_COINS);
    this.coins.frustumCulled = false;
    this.coins.count = 0;
    this.group.add(this.coins);

    this.glowPos = new Float32Array(MAX_COINS * 3);
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(this.glowPos, 3));
    gg.setDrawRange(0, 0);
    this.coinGlow = new THREE.Points(gg, new THREE.PointsMaterial({ map: tex.glow, size: 2.3, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
    this.coinGlow.frustumCulled = false;
    this.group.add(this.coinGlow);

    const sg = new THREE.PlaneGeometry(1, 1);
    sg.rotateX(-Math.PI / 2);
    this.shadows = new THREE.InstancedMesh(sg, mats.blob, MAX_SHADOWS);
    this.shadows.frustumCulled = false;
    this.shadows.count = 0;
    this.shadows.renderOrder = 3;
    this.group.add(this.shadows);

    // power-up looks on the rider: a shield bubble and a hot glow while rushing
    this.shield = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 20, 14),
      new THREE.MeshBasicMaterial({ color: POWERUPS.shield.colour, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    );
    this.shield.scale.set(0.85, 1.05, 1.25);
    this.shield.visible = false;
    this.shield.renderOrder = 5;
    this.rushGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glowWhite, color: POWERUPS.rush.colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }));
    this.rushGlow.visible = false;
    this.group.add(this.shield, this.rushGlow);
    for (const id of POWERUP_IDS) this.iconTex.set(id, makePowerUpTexture(id, POWERUPS[id].colour));
  }

  /** Drop every pooled obstacle, vehicle and pedestrian so they are rebuilt (after models load, or when models are switched on or off). */
  /** Give the coins their polished finish. Called once the matcap picture has loaded; before that they use the plain gold. */
  polishCoins(matcap: THREE.Texture): void {
    this.coinPolish = new THREE.MeshMatcapMaterial({ matcap, vertexColors: true });
    this.rebuildCoin();
  }

  private rebuildCoin(): void {
    const coin = this.coinPolish ? this.assets.baked('LDN_Kit_Pickups', 'LDN_Pickup_Coin', COIN_TINTS) : this.assets.baked('LDN_Kit_Pickups', 'LDN_Pickup_Coin');
    this.coinModel = !!coin;
    this.coins.geometry = coin ? coin.geometry : this.coinCode;
    this.coins.material = coin ? (this.coinPolish ?? this.coinModelMat) : this.mats.coin;
  }

  rebuild(): void {
    for (const views of [this.obstacleViews, this.vehicleViews, this.pedViews, this.courierViews, this.flockViews, this.stopViews]) {
      for (const [, view] of views) this.group.remove(view.obj);
      views.clear();
    }
    for (const f of this.flying) this.group.remove(f.view.obj);
    this.flying.length = 0;
    for (const [, view] of this.pickupViews) this.group.remove(view.obj);
    this.pickupViews.clear();
    this.pools.clear();
    // the coin: the Blender one if it is there
    // with the polished finish the gold comes from the matcap, so the model's own colours become light tints:
    // bright rim, a slightly duller sunken field, a pale star
    this.rebuildCoin();
  }

  private acquire(key: string, make: () => THREE.Object3D): THREE.Object3D {
    const obj = this.pools.get(key)?.pop() ?? make();
    this.group.add(obj);
    return obj;
  }

  private release(view: View): void {
    this.group.remove(view.obj);
    let list = this.pools.get(view.key);
    if (!list) { list = []; this.pools.set(view.key, list); }
    list.push(view.obj);
  }

  private shadow(index: number, x: number, z: number, heading: number, w: number, l: number, y = 0.03): number {
    if (index >= MAX_SHADOWS) return index;
    q.setFromAxisAngle(Y, -heading);
    m4.compose(v.set(x, y, z), q, sc.set(w, 1, l));
    this.shadows.setMatrixAt(index, m4);
    return index + 1;
  }

  sync(world: World, time: number): void {
    const stamp = ++this.stamp;
    const dt = Math.min(0.1, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    if (world.generation !== this.generation) {
      this.generation = world.generation;
      for (const [, view] of this.obstacleViews) this.release(view);
      for (const [, view] of this.vehicleViews) this.release(view);
      for (const [, view] of this.pickupViews) this.release(view);
      for (const [, view] of this.pedViews) this.release(view);
      this.pedViews.clear();
      for (const [, view] of this.stopViews) this.release(view);
      this.stopViews.clear();
      for (const [, view] of this.courierViews) this.release(view);
      this.courierViews.clear();
      for (const [, view] of this.flockViews) this.release(view);
      this.flockViews.clear();
      for (const f of this.flying) { f.view.obj.rotation.x = 0; f.view.obj.rotation.z = 0; this.release(f.view); }
      this.flying.length = 0;
      this.obstacleViews.clear(); this.vehicleViews.clear(); this.pickupViews.clear();
    }
    const path = world.path;
    const riderS = world.player.s;
    const maxS = Math.min(world.player.s + 285, this.limitS);
    let nShadow = 0;

    // ---- static obstacles
    for (const ob of world.obstacles.active) {
      if (ob.s > maxS || ob.def.hidden) continue;
      let view = this.obstacleViews.get(ob.id);
      if (ob.smashed) {
        if (view) {
          // send it spinning off towards the nearer kerb (a hole's warning paint and sign do not go with it)
          this.obstacleViews.delete(ob.id);
          if (view.obj.userData.hazard) { view.obj.userData.frame.visible = false; view.obj.userData.sign.visible = false; }
          path.pose(ob.s, ob.x, 0, pose);
          const away = ob.x < -0.1 ? -1 : ob.x > 0.1 ? 1 : (ob.id % 2 ? 1 : -1);
          const fx = Math.sin(pose.heading), fz = -Math.cos(pose.heading), sp = world.player.speed;
          this.flying.push({ view, vx: fx * sp * 0.8 - fz * away * 7, vy: 8 + (ob.id % 3), vz: fz * sp * 0.8 + fx * away * 7, life: 0.9 });
        }
        continue;
      }
      if (!view) {
        // stopped traffic has someone at the window on the side facing the road
        const side = ob.lane === 0 ? 1 : -1;
        const key = ob.angry ? `ob:${ob.def.id}:${ob.variant}:angry${side}:${ob.id % 12}` : `ob:${ob.def.id}:${ob.variant}`;
        const obj = this.acquire(key, () => (ob.angry ? this.makeStopped(ob.def.id, ob.variant, side, ob.id) : GROUND_IDS.includes(ob.def.id) ? this.makeHazard(ob.def.id, ob.variant) : this.assets.createObstacle(ob.def.id, ob.variant)));
        path.pose(ob.s, ob.x, 0, pose);
        obj.position.set(pose.x, 0, pose.z);
        obj.rotation.y = -pose.heading;
        const rig = obj.userData.rig as DriverRig | undefined;
        if (rig) { rig.out = 0; rig.root.visible = false; }
        if (obj.userData.hazard) obj.userData.frame.visible = true;
        view = { obj, key, stamp };
        this.obstacleViews.set(ob.id, view);
      }
      view.stamp = stamp;
      const rig = view.obj.userData.rig as DriverRig | undefined;
      if (rig) poseDriver(rig, ob.s - riderS, 60, time, ob.id * 1.7, dt, 1.25);
      // a crane's load swings a little on its cable (the pivot is far overhead, so it is nearly a slide from side to side)
      if (ob.def.id === 'load') {
        const sway = Math.sin(time * 1.3 + ob.id * 2.1) * 0.16;
        path.pose(ob.s, ob.x + sway, 0, pose);
        // and once the rider is through, the crane whips it up out of the way (the camera follows 5 m behind him,
        // at the height of the hook, and would otherwise go straight through the slings)
        const hoist = Math.min(12, Math.max(0, riderS - ob.sEnd - 0.8) * 1.15);
        view.obj.position.set(pose.x, hoist, pose.z);
        view.obj.rotation.z = -sway * 0.12;
      }
      // the warning sign over a hole in the road: it comes up out of the distance, bobs, and fades away as the rider
      // reaches it so that it never hides what is beyond
      const sign = view.obj.userData.sign as THREE.Sprite | undefined;
      if (sign) {
        const d = ob.s - riderS;
        const a = Math.min(1, Math.max(0, (HAZARD.from - d) / 25)) * Math.min(1, Math.max(0, (d - HAZARD.gone) / 5));
        sign.visible = a > 0.02;
        sign.material.opacity = a;
        sign.position.y = HAZARD.height + Math.sin(time * 5 + ob.id) * 0.07;
      }
      const r = ob.def.response;
      if (ob.def.yMax > 0.3 && r !== 'ramp' && ob.s < world.player.s + 120) {
        nShadow = this.shadow(nShadow, view.obj.position.x, view.obj.position.z, -view.obj.rotation.y, ob.def.width * 1.5, ob.def.length * 1.35 + 0.5);
      }
    }
    for (const [id, view] of this.obstacleViews) if (view.stamp !== stamp) { this.release(view); this.obstacleViews.delete(id); }
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i], o = f.view.obj;
      f.life -= dt; f.vy -= 22 * dt;
      o.position.x += f.vx * dt; o.position.y += f.vy * dt; o.position.z += f.vz * dt;
      o.rotation.x += 7 * dt; o.rotation.z += 5 * dt;
      if (f.life <= 0) { o.rotation.x = 0; o.rotation.z = 0; o.position.y = 0; this.release(f.view); this.flying.splice(i, 1); }
    }

    // ---- vehicles
    for (const veh of world.traffic.vehicles) {
      if (veh.s > this.limitS) continue;
      let view = this.vehicleViews.get(veh.id);
      if (!view) {
        // on the title screen the van is in the far lane, so its driver's window faces away from the camera:
        // there it is the mate in the passenger seat who leans out, on the rider's side
        const mate = !!veh.chaser && veh.lane === 2;
        const key = `veh:${veh.kind}:${veh.variant}:${veh.id % 6}${mate ? ':mate' : ''}`;
        const obj = this.acquire(key, () => this.makeVehicle(veh.kind, veh.variant, veh.length, veh.id % 6, mate ? -1 : 1));
        const fresh = obj.userData.rig as DriverRig | undefined;
        if (fresh) { fresh.out = 0; fresh.root.visible = false; }
        view = { obj, key, stamp };
        this.vehicleViews.set(veh.id, view);
      }
      view.stamp = stamp;
      path.pose(veh.s, veh.x, 0, pose);
      view.obj.position.set(pose.x, 0, pose.z);
      // a vehicle shoved aside by a rush spins off towards the kerb
      const spin = veh.bumped ? (veh.x - CFG.road.laneWidth) * 0.55 : 0;
      view.obj.rotation.y = -pose.heading + (veh.velocity < 0 ? Math.PI : 0) + spin;
      const rig = view.obj.userData.rig as DriverRig | undefined;
      // the title screen's pack: leaning out the whole time, the bubbles coming and going
      if (rig) poseDriver(rig, veh.chaser ? 76 + Math.sin(time * 1.3 + veh.id * 2) * 26 : veh.s - riderS, 125, time, veh.id * 2.3, dt, veh.chaser ? 1.35 : 1.5, veh.chaser ? 0.5 : 1);
      // on the title screen the bubbles of the two beside the rider sit over their own roofs, clear of the rider and his
      // passenger, and the bus driver's sits over his own head, clear of the edge of a phone's screen
      if (rig) rig.bubble.position.x = !veh.chaser ? 1.0 : veh.lane !== 1 ? -0.7 : 0.3;
      nShadow = this.shadow(nShadow, pose.x, pose.z, pose.heading, veh.width * 1.45, veh.length * 1.25);
    }
    for (const [id, view] of this.vehicleViews) if (view.stamp !== stamp) { this.release(view); this.vehicleViews.delete(id); }

    // ---- people on the zebra crossings
    for (const q of world.pedestrians.pedestrians) {
      if (q.s > maxS) continue;
      let view = this.pedViews.get(q.id);
      if (!view) {
        const key = `ped:${q.type}`;
        const obj = this.acquire(key, () => { const rig = makePedestrian(q.type, this.mats.prop, this.assets); rig.root.userData.rig = rig; return rig.root; });
        startPedestrian(obj.userData.rig as PedRig, q);
        view = { obj, key, stamp };
        this.pedViews.set(q.id, view);
      }
      view.stamp = stamp;
      path.pose(q.s, q.x, q.y, pose);
      view.obj.position.set(pose.x, pose.y, pose.z);
      posePedestrian(view.obj.userData.rig as PedRig, q, pose.heading, time, dt, world.player.x, riderS);
      if (q.s < riderS + 120) nShadow = this.shadow(nShadow, pose.x, pose.z, pose.heading, 0.76, 0.76, (Math.abs(q.x) > CFG.road.halfWidth ? CFG.road.kerbHeight : 0) + 0.03);
    }
    for (const [id, view] of this.pedViews) if (view.stamp !== stamp) { this.release(view); this.pedViews.delete(id); }

    // ---- bus stops with a queue (the shelter; the people are pedestrians like any others)
    for (const st of world.pedestrians.stops) {
      if (st.queueS > maxS) continue;
      let view = this.stopViews.get(st.id);
      if (!view) {
        const key = st.kind === 'bus' ? 'busstop' : `queue:${st.kind}`;
        view = { obj: this.acquire(key, () => (st.kind === 'bus' ? this.makeBusStop() : this.makeQueueProp(st.kind))), key, stamp };
        this.stopViews.set(st.id, view);
      }
      view.stamp = stamp;
      path.pose(st.queueS, st.x, CFG.road.kerbHeight, pose);
      view.obj.position.set(pose.x, pose.y, pose.z);
      view.obj.rotation.y = -pose.heading;
    }
    for (const [id, view] of this.stopViews) if (view.stamp !== stamp) { this.release(view); this.stopViews.delete(id); }

    // ---- couriers (the City): pedalling along the gutter, and flat out when the rider draws level
    for (const c of world.life.couriers) {
      if (c.s > maxS) continue;
      let view = this.courierViews.get(c.id);
      if (!view) {
        const key = `courier:${c.variant}`;
        view = { obj: this.acquire(key, () => this.makeCourier(c.variant)), key, stamp };
        this.courierViews.set(c.id, view);
      }
      view.stamp = stamp;
      path.pose(c.s, c.x + c.sway * 0.5, 0, pose);
      view.obj.position.set(pose.x, 0, pose.z);
      view.obj.rotation.set(0, -pose.heading, -c.sway, 'YXZ');
      const legs = view.obj.userData.legs as THREE.Object3D[];
      legs[0].rotation.x = Math.sin(c.pedal) * 0.55 - 0.25; legs[1].rotation.x = -Math.sin(c.pedal) * 0.55 - 0.25;
      (view.obj.userData.body as THREE.Object3D).rotation.x = c.state === 'race' ? -0.16 + Math.sin(c.pedal * 2) * 0.03 : 0;
      if (c.s < riderS + 120) nShadow = this.shadow(nShadow, pose.x, pose.z, pose.heading, 0.7, 2.1);
    }
    for (const [id, view] of this.courierViews) if (view.stamp !== stamp) { this.release(view); this.courierViews.delete(id); }

    // ---- pigeons (the South Bank): pecking about on the road until the bike is nearly on them
    for (const f of world.life.flocks) {
      if (f.s > maxS || f.up > 2.4) continue;
      let view = this.flockViews.get(f.id);
      if (!view) {
        view = { obj: this.acquire('flock', () => this.makeFlock()), key: 'flock', stamp };
        this.flockViews.set(f.id, view);
      }
      view.stamp = stamp;
      path.pose(f.s, f.x, 0, pose);
      view.obj.position.set(pose.x, 0, pose.z);
      view.obj.rotation.y = -pose.heading;
      const birds = view.obj.children as THREE.Mesh[], geo = this.birdGeo!;
      for (let i = 0; i < birds.length; i++) {
        const bird = birds[i];
        bird.visible = i < f.count;
        if (!bird.visible) continue;
        // each has its own spot in the flock, and its own way out
        const a = (f.seed % 17) + i * 2.4, r = 0.25 + ((i * 37 + f.seed) % 10) * 0.085;
        const gx = Math.cos(a) * r * 1.1, gz = Math.sin(a) * r * 1.5;
        if (f.up < 0) {
          bird.geometry = geo[0];
          bird.position.set(gx, Math.max(0, Math.sin(time * 7 + i * 1.9)) * 0.02, gz);
          bird.rotation.set(Math.max(0, Math.sin(time * 3.1 + i * 2.7)) * 0.5, a * 3, 0);
          bird.scale.setScalar(1);
        } else {
          const t = f.up, out = Math.sign(gx || 1) * (2.2 + (i % 3) * 0.9);
          bird.geometry = geo[1];
          bird.position.set(gx + out * t * 1.6, 0.2 + t * (3.4 + (i % 4) * 0.7) - t * t * 0.4, gz - t * (5 + (i % 5)));
          bird.rotation.set(-0.5, out > 0 ? -0.7 : 0.7, Math.sin(time * 34 + i) * 0.5);
          bird.scale.set(1, 0.55 + Math.abs(Math.sin(time * 30 + i * 1.3)) * 0.9, 1);
          bird.scale.multiplyScalar(Math.max(0.01, 1 - Math.max(0, t - 1.6) / 0.8));
        }
      }
    }
    for (const [id, view] of this.flockViews) if (view.stamp !== stamp) { this.release(view); this.flockViews.delete(id); }

    // ---- power-up pickups: a bright badge in a beam of light
    for (const k of world.powerups.pickups) {
      if (k.s > maxS) continue;
      let view = this.pickupViews.get(k.id);
      if (!view) {
        const key = `pu:${k.kind}`;
        view = { obj: this.acquire(key, () => this.makePickup(k.kind)), key, stamp };
        this.pickupViews.set(k.id, view);
      }
      view.stamp = stamp;
      path.pose(k.s, k.x, k.y + Math.sin(time * 3.2 + k.s) * 0.12, pose);
      view.obj.position.set(pose.x, pose.y, pose.z);
      const pulse = 1 + Math.sin(time * 6 + k.s) * 0.08;
      const badge = view.obj.children[0];
      if (view.obj.userData.token) {
        // a Blender token: it turns from side to side so both faces and its thickness show
        badge.scale.setScalar(1.75 * pulse);
        badge.rotation.y = -pose.heading + Math.sin(time * 2.6 + k.s) * 0.75;
      } else badge.scale.set(2.0 * pulse, 2.0 * pulse, 1);
    }
    for (const [id, view] of this.pickupViews) if (view.stamp !== stamp) { this.release(view); this.pickupViews.delete(id); }

    // ---- rider shadow (shrinks with height)
    const p = world.player;
    const pu = world.powerups;
    path.pose(p.s, p.x, p.y, pose);
    const shieldLeft = pu.time.shield;
    this.shield.visible = shieldLeft > 0 && p.alive && (shieldLeft > 3 || Math.sin(time * 22) > -0.2);
    if (this.shield.visible) {
      this.shield.position.set(pose.x, pose.y + 0.95, pose.z);
      this.shield.rotation.y = -pose.heading;
      (this.shield.material as THREE.MeshBasicMaterial).opacity = 0.13 + Math.sin(time * 5) * 0.04;
    }
    this.rushGlow.visible = pu.time.rush > 0 && p.alive;
    if (this.rushGlow.visible) {
      this.rushGlow.position.set(pose.x, pose.y + 0.7, pose.z);
      const g = 3.6 + Math.sin(time * 30) * 0.5;
      this.rushGlow.scale.set(g, g, 1);
    }
    path.pose(p.s, p.x, 0, pose);
    const lift = Math.max(0.45, 1 - p.y * 0.22);
    nShadow = this.shadow(nShadow, pose.x, pose.z, pose.heading, 1.2 * lift, 2.3 * lift, 0.035);
    this.shadows.count = nShadow;
    this.shadows.instanceMatrix.needsUpdate = true;

    // ---- coins: gentle bob and sway, facing down the road towards the rider
    let n = 0;
    for (const coin of world.coins.active) {
      if (n >= MAX_COINS || coin.s > maxS) continue;
      const bob = Math.sin(time * 3 + coin.s * 0.6) * 0.07;
      path.pose(coin.s, coin.x, coin.y + bob, pose);
      q.setFromEuler(eul.set(0, -pose.heading + (this.coinModel ? time * 3.4 + coin.s * 0.45 : Math.sin(time * 2.2 + coin.s * 0.35) * 0.5), 0));
      m4.compose(v.set(pose.x, pose.y, pose.z), q, sc.set(1, 1, 1));
      this.coins.setMatrixAt(n, m4);
      this.glowPos[n * 3] = pose.x; this.glowPos[n * 3 + 1] = pose.y; this.glowPos[n * 3 + 2] = pose.z;
      n++;
    }
    this.coins.count = n;
    this.coins.instanceMatrix.needsUpdate = true;
    this.coinGlow.geometry.setDrawRange(0, n);
    this.coinGlow.geometry.getAttribute('position').needsUpdate = true;
  }

  /**
   * What a queue in one of the districts after Camden is waiting at (0.15.0), on the left-hand pavement with the
   * road towards local +X: the City's coffee cart, or the rope and posts outside a Soho theatre.
   * TEMPORARY placeholders made in code (see ASSET_MANIFEST.md).
   */
  private makeQueueProp(kind: string): THREE.Object3D {
    const b = new GeoBuilder();
    if (kind === 'bankers') {
      // a coffee cart with a striped awning, a chimney of a coffee machine, and a big paper cup for a sign
      b.box(1.0, 0.95, 1.9, -0.5, 0.6, 0, 0x2f6b3f); b.box(1.1, 0.07, 2.0, -0.5, 1.1, 0, 0xd9cfb9);
      for (const z of [-0.7, 0.7]) { b.cyl(0.26, 0.26, 0.07, -0.5, 0.26, z, 0x17181c, 12, 0, Math.PI / 2); b.cyl(0.03, 0.03, 1.25, -0.05, 1.73, z * 1.3, 0x3a3e46, 6); b.cyl(0.03, 0.03, 1.25, -0.95, 1.73, z * 1.3, 0x3a3e46, 6); }
      for (let i = 0; i < 8; i++) b.box(1.5, 0.06, 2.2 / 8, -0.4, 2.38 - 0.0, -1.1 + (i + 0.5) * (2.2 / 8), i % 2 ? 0xf4f1ea : 0x2f6b3f, 0, 0, 0.12);
      b.box(0.5, 0.42, 0.6, -0.62, 1.36, -0.45, 0xc9ced6); b.cyl(0.05, 0.05, 0.3, -0.62, 1.7, -0.45, 0x8b9099, 8);
      b.cyl(0.2, 0.15, 0.44, -0.5, 2.72, 0, 0xf4f1ea, 12); b.cyl(0.21, 0.21, 0.06, -0.5, 2.96, 0, 0x6b4423, 12); b.cyl(0.19, 0.17, 0.16, -0.5, 2.7, 0, 0x2f6b3f, 12);
      for (let i = 0; i < 4; i++) b.cyl(0.06, 0.05, 0.13, -0.3, 1.2, 0.2 + i * 0.16, 0xf4f1ea, 8);
    } else {
      // brass posts and a red rope along the kerb, and a board of tonight's show with its lamps
      for (const z of [-2.4, -0.8, 0.8, 2.4]) { b.cyl(0.05, 0.05, 1.0, 0.75, 0.5, z, 0xd9b25c, 8); b.cyl(0.16, 0.18, 0.05, 0.75, 0.03, z, 0xd9b25c, 10); b.ball(0.08, 0.75, 1.03, z, 0xd9b25c, 1, 1); }
      for (const z of [-1.6, 0, 1.6]) { b.tube([0.75, 0.95, z - 0.8], [0.75, 0.78, z], 0.035, 0xb3202a); b.tube([0.75, 0.78, z], [0.75, 0.95, z + 0.8], 0.035, 0xb3202a); }
      b.box(0.12, 1.5, 1.0, -0.7, 1.05, -3.1, 0x17181c); b.box(0.05, 1.3, 0.84, -0.63, 1.05, -3.1, 0xf2c12e); b.box(0.05, 0.5, 0.6, -0.6, 1.3, -3.1, 0xb3202a);
      for (let i = 0; i < 5; i++) { b.ball(0.05, -0.62, 1.84, -3.5 + i * 0.2, 0xfff0a8, 1, 0); b.ball(0.05, -0.62, 0.26, -3.5 + i * 0.2, 0xfff0a8, 1, 0); }
      b.box(1.6, 0.03, 5.4, -0.05, 0.02, 0, 0x9c1f2b);                    // the red carpet
    }
    const mesh = new THREE.Mesh(b.build(), this.mats.prop);
    mesh.castShadow = true;
    const group = new THREE.Group();
    group.add(mesh);
    return group;
  }

  /** A bike courier (the City): a road bike, a rider bent over the bars and a big square delivery bag. TEMPORARY placeholder made in code. */
  private makeCourier(variant: number): THREE.Object3D {
    const bag = [0x1fb5a8, 0xff7a1a, 0xe91e8c][variant % 3], kit = [0x17181c, 0x2b3a55, 0x17181c][variant % 3];
    const FRAME = [0xf2f2ee, 0xd8f032, 0x2f9bd8][variant % 3], SKIN = 0xd9a276, TYRE = 0x15161a;
    const b = new GeoBuilder();
    for (const z of [-0.54, 0.54]) { b.cyl(0.34, 0.34, 0.035, 0, 0.34, z, TYRE, 16, 0, Math.PI / 2); b.cyl(0.29, 0.29, 0.04, 0, 0.34, z, 0xc9ced6, 12, 0, Math.PI / 2); }
    b.tube([0, 0.34, 0.54], [0, 0.92, 0.2], 0.022, FRAME); b.tube([0, 0.92, 0.2], [0, 0.34, 0.02], 0.024, FRAME); b.tube([0, 0.34, 0.02], [0, 0.34, 0.54], 0.02, FRAME);
    b.tube([0, 0.34, 0.02], [0, 0.9, -0.42], 0.026, FRAME); b.tube([0, 0.88, 0.18], [0, 0.92, -0.42], 0.024, FRAME); b.tube([0, 0.34, -0.54], [0, 1.0, -0.4], 0.022, FRAME);
    b.tube([-0.2, 1.0, -0.42], [0.2, 1.0, -0.42], 0.018, 0x17181c); b.ell(0.07, 0.03, 0.13, 0, 0.98, 0.22, 0x17181c, 0, 0, 0, 1);
    b.cyl(0.09, 0.09, 0.02, 0.05, 0.34, 0.02, 0xc9ced6, 10, 0, Math.PI / 2);
    const body = new GeoBuilder();
    // the rider, bent over the bars (built about the hips, which the view tips forward in a sprint)
    body.ell(0.17, 0.13, 0.15, 0, 0, 0, kit, 0, 0, 0, 1);
    body.ell(0.2, 0.34, 0.15, 0, 0.24, -0.26, kit, 0.85, 0, 0, 2, 0.15);
    body.ball(0.15, 0, 0.5, -0.62, SKIN, 1, 2); body.ell(0.17, 0.11, 0.2, 0, 0.59, -0.6, FRAME, 0.2, 0, 0, 1);       // head and helmet
    for (const x of [-0.19, 0.19]) { body.tube([x, 0.4, -0.5], [x, 0.04, -0.62], 0.045, SKIN); body.ball(0.05, x, 0.02, -0.63, SKIN, 1, 0); }
    body.box(0.46, 0.5, 0.34, 0, 0.42, 0.02, bag, 0, 0.75); body.box(0.47, 0.1, 0.35, 0, 0.5, -0.06, 0xf4f1ea, 0, 0.75);   // the delivery bag
    const leg = new GeoBuilder();
    leg.cyl(0.075, 0.06, 0.44, 0, -0.2, -0.08, kit, 8, 0.35); leg.cyl(0.05, 0.045, 0.42, 0, -0.52, -0.1, SKIN, 8, -0.2); leg.ell(0.05, 0.035, 0.12, 0, -0.74, -0.1, 0xf4f1ea, 0, 0, 0, 1);
    const group = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, parent: THREE.Object3D, x: number, y: number, z: number) => {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const m = new THREE.Mesh(geo, this.mats.prop); m.castShadow = true; g.add(m); parent.add(g);
      return g;
    };
    add(b.build(), group, 0, 0, 0);
    const torso = add(body.build(), group, 0, 1.0, 0.2);
    const legGeo = leg.build();
    group.userData.body = torso;
    group.userData.legs = [add(legGeo, group, -0.1, 1.0, 0.2), add(legGeo, group, 0.1, 1.0, 0.2)];
    return group;
  }

  /** A flock of pigeons: one small mesh each, standing or flying. Made in code (they are a few triangles apiece). */
  private makeFlock(): THREE.Object3D {
    if (!this.birdGeo) {
      const GREY = 0x8d95a3, DARK = 0x5a6170, NECK = 0x4f8f7a;
      const stand = new GeoBuilder();
      stand.ell(0.075, 0.07, 0.13, 0, 0.11, 0, GREY, -0.25, 0, 0, 1); stand.ball(0.045, 0, 0.2, -0.1, DARK, 1, 1); stand.ell(0.05, 0.04, 0.05, 0, 0.16, -0.08, NECK, 0, 0, 0, 1);
      stand.box(0.012, 0.012, 0.04, 0, 0.2, -0.15, 0xe8a020); stand.ell(0.05, 0.02, 0.09, 0, 0.1, 0.14, DARK, 0.2, 0, 0, 1);
      for (const x of [-0.03, 0.03]) stand.cyl(0.008, 0.008, 0.06, x, 0.03, 0, 0xd0605a, 4);
      const fly = new GeoBuilder();
      fly.ell(0.075, 0.06, 0.14, 0, 0, 0, GREY, 0, 0, 0, 1); fly.ball(0.045, 0, 0.03, -0.14, DARK, 1, 1); fly.ell(0.05, 0.015, 0.1, 0, 0, 0.16, DARK, 0, 0, 0, 1);
      for (const sx of [-1, 1]) { fly.box(0.26, 0.012, 0.13, sx * 0.19, 0.03, 0, GREY, 0, 0, sx * 0.25); fly.box(0.12, 0.012, 0.1, sx * 0.36, 0.07, 0.02, 0xf2f2f2, 0, 0, sx * 0.25); }
      this.birdGeo = [stand.build(), fly.build()];
    }
    const group = new THREE.Group();
    for (let i = 0; i < 9; i++) group.add(new THREE.Mesh(this.birdGeo[0], this.mats.prop));
    return group;
  }

  /** A bus shelter for the left-hand pavement, open towards the road (local +X), the road running along local Z. */
  private makeBusStop(): THREE.Object3D {
    const group = new THREE.Group();
    const model = this.assets.baked('LDN_Kit_Street', 'LDN_Prop_BusStop');
    if (model) {
      const mesh = new THREE.Mesh(model.geometry, this.mats.paint);
      mesh.rotation.y = BUS_STOP_TURN;
      mesh.castShadow = true;
      group.add(mesh);
      return group;
    }
    // temporary placeholder, the same shapes as the street's own code-made shelters
    const b = new GeoBuilder();
    for (const d of [-1.4, 1.4]) b.cyl(0.04, 0.04, 2.4, -0.6, 1.2, d, 0x3a3e46, 6);
    b.box(1.5, 0.08, 3.2, -0.3, 2.44, 0, 0x3a3e46);
    b.box(0.04, 1.6, 2.8, -0.62, 1.3, 0, 0x9fc4e6);
    b.box(0.4, 0.06, 2.4, -0.42, 0.5, 0, 0xe4002b);
    b.cyl(0.04, 0.04, 2.9, 0.2, 1.45, -2.2, 0x3a3e46, 6);
    b.box(0.05, 0.5, 0.5, 0.2, 2.7, -2.2, 0xffffff);
    b.box(0.06, 0.36, 0.36, 0.2, 2.7, -2.2, 0xe4002b);
    const mesh = new THREE.Mesh(b.build(), this.mats.prop);
    mesh.castShadow = true;
    group.add(mesh);
    return group;
  }

  /**
   * A hole in the road that costs a heart (pothole, missing manhole cover, open drain), marked so that it cannot be
   * taken for one of the street's harmless puddles (0.13.0, Philip: "they need to be better telegraphed"): a frame of
   * yellow and black warning stripes painted on the road round it, and a warning sign floating over it.
   */
  private makeHazard(id: string, variant: number): THREE.Object3D {
    const group = new THREE.Group();
    group.add(this.assets.createObstacle(id, variant));
    let geo = this.hazardFrames.get(id);
    if (!geo) {
      // a rectangle with a rectangular hole, flat on the road; its texture coordinates are in metres, so the
      // stripes are the same size whatever the size of the frame
      const def = OBSTACLES[id];
      const w = Math.min(2.5, def.width + 0.55) / 2, l = (def.length + 1.0) / 2, band = HAZARD.band;
      const shape = new THREE.Shape([new THREE.Vector2(-w, -l), new THREE.Vector2(w, -l), new THREE.Vector2(w, l), new THREE.Vector2(-w, l)]);
      shape.holes.push(new THREE.Path([new THREE.Vector2(-w + band, -l + band), new THREE.Vector2(-w + band, l - band), new THREE.Vector2(w - band, l - band), new THREE.Vector2(w - band, -l + band)]));
      geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      this.hazardFrames.set(id, geo);
    }
    const frame = new THREE.Mesh(geo, this.hazardPaint);
    frame.position.y = 0.022;
    frame.renderOrder = 2;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeHazardSignTexture(), transparent: true, depthWrite: false, fog: false }));
    sign.scale.set(HAZARD.size, HAZARD.size * 1.25, 1);
    sign.position.y = HAZARD.height;
    sign.renderOrder = 6;
    group.add(frame, sign);
    group.userData.sign = sign;
    group.userData.frame = frame;
    group.userData.hazard = true;
    return group;
  }

  /** A stopped vehicle with an occupant who objects to being overtaken. */
  private makeStopped(kind: string, variant: number, side: number, seed: number): THREE.Object3D {
    const group = new THREE.Group();
    const body = this.assets.createVehicle(kind, variant);
    group.add(body);
    const rig = makeDriver(kind, side, 1, seed, this.mats.prop, !!body.userData.production, this.assets.driver(kind, seed));
    group.add(rig.root);
    group.userData.rig = rig;
    return group;
  }

  private makePickup(kind: PowerUpId): THREE.Object3D {
    const group = new THREE.Group();
    const colour = POWERUPS[kind].colour;
    const token = this.assets.baked('LDN_Kit_Pickups', TOKENS[kind]);
    let icon: THREE.Object3D;
    if (token) {
      icon = new THREE.Mesh(token.geometry, this.mats.paint);
      group.userData.token = true;
    } else {
      icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.iconTex.get(kind)!, transparent: true, depthWrite: false }));
      icon.renderOrder = 5;
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glowWhite, color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
    glow.scale.set(5.5, 5.5, 1);
    const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.beamTex, color: colour, transparent: true, depthWrite: false, opacity: 0.7, fog: false }));
    beam.scale.set(1.9, 16, 1);
    beam.position.y = 7.2;
    group.add(icon, glow, beam);   // the icon stays first: sync() pulses children[0]
    return group;
  }

  private makeVehicle(kind: string, variant: number, length: number, seed = 0, side = 1): THREE.Object3D {
    const group = new THREE.Group();
    const body = this.assets.createVehicle(kind, variant);
    const model = !!body.userData.production;
    group.add(body);
    // the driver sits on the right (UK), which for oncoming traffic is the side nearest the rider
    // (`side` -1 is the passenger's window: the title screen's van)
    const rig = makeDriver(kind, side, -1, seed, this.mats.prop, model, this.assets.driver(kind, seed));
    group.add(rig.root);
    group.userData.rig = rig;
    // headlight glow so oncoming traffic reads from far away
    const mat = new THREE.SpriteMaterial({ map: this.tex.glowWhite, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
    // where the headlamps are on the Blender models (half spacing, height); placeholders all use the same
    const lamp = model ? LAMPS[kind] ?? LAMPS.car : [0.7, 0.92];
    for (const x of [-lamp[0], lamp[0]]) {
      const s = new THREE.Sprite(mat);
      s.position.set(x, lamp[1], -length / 2 - 0.1);
      s.scale.set(1.5, 1.5, 1);
      group.add(s);
    }
    return group;
  }
}

// Asset manager: one place that knows whether each visual asset is still a
// procedural placeholder or a real Blender export. Gameplay asks for an asset
// by id and never needs to know which it gets.
//
// To move an asset to production: export a GLB from Blender (see
// BLENDER_PIPELINE.md), put it in public/models/ (or import it with ?url),
// add it to MODEL_FILES below and update ASSET_MANIFEST.md.
//
// Loaded models are cached; instances are cheap clones that share geometry.

import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
// The models are packed with meshoptimizer (scripts/pack-models.sh); this unpacks them.
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GeoBuilder } from './geo';
import { buildObstacle, buildVehicle } from './props';
import obstacleKitUrl from '../../assets/models/packed/ldn_kit_obstacles.glb?url';
import pickupKitUrl from '../../assets/models/packed/ldn_kit_pickups.glb?url';
import bmxUrl from '../../assets/models/packed/ldn_vehicle_bmx.glb?url';
import riderUrl from '../../assets/models/packed/ldn_character_rider.glb?url';
import riderTextureUrl from '../../assets/models/ldn_character_rider.jpg?url';
import busUrl from '../../assets/models/packed/ldn_vehicle_bus_doubledecker.glb?url';
import taxiUrl from '../../assets/models/packed/ldn_vehicle_taxi_black.glb?url';
import vanUrl from '../../assets/models/packed/ldn_vehicle_van_delivery.glb?url';
import carUrl from '../../assets/models/packed/ldn_vehicle_car_hatchback.glb?url';
import streetKitUrl from '../../assets/models/packed/ldn_kit_street.glb?url';
import pedCommuterUrl from '../../assets/models/packed/ldn_pedestrian_commuter.glb?url';
import pedShopperUrl from '../../assets/models/packed/ldn_pedestrian_shopper.glb?url';
import pedTouristUrl from '../../assets/models/packed/ldn_pedestrian_tourist.glb?url';
import pedJoggerUrl from '../../assets/models/packed/ldn_pedestrian_jogger.glb?url';
import pedGrannyUrl from '../../assets/models/packed/ldn_pedestrian_granny.glb?url';
import pedBuilderUrl from '../../assets/models/packed/ldn_pedestrian_builder.glb?url';
import pedStudentUrl from '../../assets/models/packed/ldn_pedestrian_student.glb?url';
import pedChefUrl from '../../assets/models/packed/ldn_pedestrian_chef.glb?url';

// The passenger who rides on the back pegs on the home screen. His files are optional: the game builds and
// runs without them (no passenger is shown), so the model can be dropped in when it is ready.
const passengerFiles = import.meta.glob(['../../assets/models/packed/ldn_character_passenger.glb', '../../assets/models/ldn_character_passenger.jpg'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const passengerUrl = Object.entries(passengerFiles).find(([k]) => k.endsWith('.glb'))?.[1];
const passengerTextureUrl = Object.entries(passengerFiles).find(([k]) => k.endsWith('.jpg'))?.[1];

// The angry drivers who lean out of the taxi, van and bus windows. Optional in the same way: a vehicle whose
// driver has no model file keeps the code-made driver.
const driverFiles = import.meta.glob(['../../assets/models/packed/ldn_character_driver_*.glb', '../../assets/models/ldn_character_driver_*.jpg'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const driverId = (kind: string) => `LDN_Character_Driver_${kind[0].toUpperCase()}${kind.slice(1)}`;
/** The kinds of vehicle whose driver has a model in this build, in a fixed order. */
export const DRIVER_KINDS: string[] = [];
for (const kind of ['taxi', 'van', 'bus']) {
  if (Object.keys(driverFiles).some(k => k.endsWith(`driver_${kind}.glb`)) && Object.keys(driverFiles).some(k => k.endsWith(`driver_${kind}.jpg`))) DRIVER_KINDS.push(kind);
}

// The picture of a polished gold ball, rendered in Blender (tools/blender/make_matcap.py), that gives the coin its shine.
const matcapFiles = import.meta.glob('../../assets/textures/ldn_matcap_gold.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const goldMatcapUrl = Object.values(matcapFiles)[0];

/** 'generated' = made by an image-to-3D service from the concept art, not yet rebuilt in Blender. */
export type AssetStatus = 'placeholder' | 'generated' | 'blockout' | 'production';

interface ModelFile { url: string; status: AssetStatus; }

/** GLB files that exist today, keyed by asset id (see ASSET_MANIFEST.md). */
const MODEL_FILES: Record<string, ModelFile> = {
  LDN_Character_Rider: { url: riderUrl, status: 'generated' },
  // built in Blender by script from the ChatGPT art sheets (tools/blender/make_*.py)
  LDN_Vehicle_Bus_DoubleDecker: { url: busUrl, status: 'production' },
  LDN_Vehicle_Taxi_Black: { url: taxiUrl, status: 'production' },
  LDN_Vehicle_Van_Delivery: { url: vanUrl, status: 'production' },
  LDN_Vehicle_Car_Hatchback: { url: carUrl, status: 'production' },
  LDN_Kit_Street: { url: streetKitUrl, status: 'production' },
  LDN_Kit_Obstacles: { url: obstacleKitUrl, status: 'production' },
  LDN_Kit_Pickups: { url: pickupKitUrl, status: 'production' },
  LDN_Vehicle_BMX: { url: bmxUrl, status: 'production' },
  LDN_Pedestrian_Commuter: { url: pedCommuterUrl, status: 'production' },
  LDN_Pedestrian_Shopper: { url: pedShopperUrl, status: 'production' },
  LDN_Pedestrian_Tourist: { url: pedTouristUrl, status: 'production' },
  LDN_Pedestrian_Jogger: { url: pedJoggerUrl, status: 'production' },
  LDN_Pedestrian_Granny: { url: pedGrannyUrl, status: 'production' },
  LDN_Pedestrian_Builder: { url: pedBuilderUrl, status: 'production' },
  LDN_Pedestrian_Student: { url: pedStudentUrl, status: 'production' },
  LDN_Pedestrian_Chef: { url: pedChefUrl, status: 'production' },
};
if (passengerUrl) MODEL_FILES.LDN_Character_Passenger = { url: passengerUrl, status: 'generated' };
for (const kind of DRIVER_KINDS) MODEL_FILES[driverId(kind)] = { url: Object.entries(driverFiles).find(([k]) => k.endsWith(`driver_${kind}.glb`))![1], status: 'generated' };

/** Which Blender model stands for each kind of vehicle, and the paint the game may change for variety. */
const VEHICLE_MODELS: Record<string, { model: string; tint?: string; colours?: number[] }> = {
  bus: { model: 'LDN_Vehicle_Bus_DoubleDecker' },
  taxi: { model: 'LDN_Vehicle_Taxi_Black' },
  van: { model: 'LDN_Vehicle_Van_Delivery', tint: 'LDN_MAT_VanStripe', colours: [0xe0191e, 0x2f8f5a, 0x2f6fb5] },
  car: { model: 'LDN_Vehicle_Car_Hatchback', tint: 'LDN_MAT_CarPaint', colours: [0x1e5fc4, 0xc9ccd2, 0x2f8f5a] },
};

/** One part of a Blender model, ready for the game's own vertex-colour materials. */
export interface BakedPart { geometry: THREE.BufferGeometry; position: THREE.Vector3; }

const bakeColour = new THREE.Color();
const bakeMatrix = new THREE.Matrix4();

/** Textures that travel beside their GLB (see tools/rider3d/prep_glb.py for why they are not inside it). */
const MODEL_TEXTURES: Record<string, string> = {
  LDN_Character_Rider: riderTextureUrl,
};
if (passengerTextureUrl) MODEL_TEXTURES.LDN_Character_Passenger = passengerTextureUrl;
for (const kind of DRIVER_KINDS) MODEL_TEXTURES[driverId(kind)] = Object.entries(driverFiles).find(([k]) => k.endsWith(`driver_${kind}.jpg`))![1];

/** Which Blender object stands for each gameplay obstacle, where copies of it go, and the paint the game may change for variety. */
interface ObstacleModel { kit: string; part: string; at?: [number, number, number][]; tint?: string; colours?: number[]; }
const OBSTACLE_MODELS: Record<string, ObstacleModel> = {
  cones: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Cone', at: [[-0.75, 0, 0], [0, 0, 0], [0.75, 0, 0]] },
  barrier: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Barrier' },
  branch: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Branch' },
  crates: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Crates' },
  drain: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Drain' },
  manhole: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Manhole' },
  pothole: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Pothole' },
  scaffold: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Scaffold' },
  skip: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Skip' },
  roadworks: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Roadworks' },
  stall: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Stall', tint: 'LDN_MAT_Awning', colours: [0xe0261e, 0x2f8f5a, 0x2f6fb5] },
  ramp: { kit: 'LDN_Kit_Obstacles', part: 'LDN_Obstacle_Ramp' },
  bollards: { kit: 'LDN_Kit_Street', part: 'LDN_Prop_Bollard', at: [[-0.8, 0, 0], [0, 0, 0], [0.8, 0, 0]] },
};

/** The bytes of a bundled file. Inlined files are decoded by hand because the single-file page may not fetch `data:` addresses. */
export async function fetchBytes(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) {
    // inlined asset (single-file build): decode without a network request
    const bin = atob(url.slice(url.indexOf(',') + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`asset ${url}: ${res.status}`);
  return res.arrayBuffer();
}

export class AssetManager {
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private models = new Map<string, THREE.Object3D>();
  private pending = new Map<string, Promise<THREE.Object3D | null>>();
  private geometries = new Map<string, THREE.BufferGeometry>();
  private bakedParts = new Map<string, BakedPart | null>();
  readonly status = new Map<string, AssetStatus>();
  readonly errors: string[] = [];
  /** Set false to force placeholders everywhere (Settings, and a test switch). */
  useModels = true;

  constructor(private propMaterial: THREE.Material, private paintMaterial: THREE.Material, private puddleMaterial: THREE.Material) {}

  /** Load every model listed in MODEL_FILES. Failures fall back to placeholders. */
  async preload(): Promise<void> {
    await Promise.all([
      ...Object.keys(MODEL_FILES).map(id => this.loadModel(id)),
      // the drivers' pictures too: the vehicles are built straight after this and each needs its driver whole
      ...DRIVER_KINDS.map(kind => this.loadTexture(driverId(kind)).then(tex => { if (tex) this.driverTextures.set(kind, tex); })),
    ]);
  }

  private driverTextures = new Map<string, THREE.Texture>();

  /** The polished-gold matcap for the coin, loaded through an <img> like the other pictures. Null if this build has none. */
  goldMatcap(): Promise<THREE.Texture | null> {
    if (!goldMatcapUrl) return Promise.resolve(null);
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      };
      img.onerror = () => { this.errors.push('gold matcap failed to load'); resolve(null); };
      img.src = goldMatcapUrl;
    });
  }

  /**
   * The character who drives this kind of vehicle: a fresh copy of the model with its own skeleton (every vehicle
   * poses its own driver), and the picture they all share. Cars have no driver of their own and borrow one of the
   * others, chosen by `seed`. Null when there is no model for it or models are switched off.
   */
  driver(kind: string, seed: number): { kind: string; scene: THREE.Object3D; texture: THREE.Texture } | null {
    if (!this.useModels || !DRIVER_KINDS.length) return null;
    const who = kind === 'car' ? DRIVER_KINDS[seed % DRIVER_KINDS.length] : kind;
    const scene = this.models.get(driverId(who)), texture = this.driverTextures.get(who);
    if (!scene || !texture) return null;
    return { kind: who, scene: cloneSkinned(scene), texture };
  }

  loadModel(id: string): Promise<THREE.Object3D | null> {
    const cached = this.models.get(id);
    if (cached) return Promise.resolve(cached);
    let p = this.pending.get(id);
    if (p) return p;
    const file = MODEL_FILES[id];
    if (!file) return Promise.resolve(null);
    p = fetchBytes(file.url)
      .then(buf => new Promise<GLTF>((resolve, reject) => this.loader.parse(buf, '', resolve, reject)))
      .then(gltf => {
        gltf.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        this.models.set(id, gltf.scene);
        this.status.set(id, file.status);
        return gltf.scene as THREE.Object3D;
      })
      .catch(err => { this.errors.push(`${id}: ${err?.message ?? err}`); return null; });
    this.pending.set(id, p);
    return p;
  }

  hasModel(id: string): boolean { return this.models.has(id); }
  /** True when this build carries a model file for the id (whether or not it has loaded yet). */
  expects(id: string): boolean { return id in MODEL_FILES; }
  model(id: string): THREE.Object3D | null { return this.models.get(id) ?? null; }

  /**
   * A Blender model (or one named object inside it) as ONE geometry with the
   * materials' flat colours baked into vertex colours, so it draws in a single
   * call with the game's own lighting. `tints` swaps the colour of named
   * materials (car paint, van stripe). Returns null if the model is not loaded
   * or models are switched off.
   */
  baked(id: string, part?: string, tints?: Record<string, number>): BakedPart | null {
    if (!this.useModels) return null;
    const key = `${id}|${part ?? ''}|${tints ? JSON.stringify(tints) : ''}`;
    const hit = this.bakedParts.get(key);
    if (hit !== undefined) return hit;
    const scene = this.models.get(id);
    let root: THREE.Object3D | undefined = scene;
    if (scene && part) root = scene.getObjectByName(part);
    let out: BakedPart | null = null;
    if (root) {
      root.updateWorldMatrix(true, true);
      const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
      const v = new THREE.Vector3(), n3 = new THREE.Matrix3();
      root.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const g = mesh.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal');
        if (!p || !n) return;
        const m = mesh.material as THREE.MeshStandardMaterial;
        const swap = tints?.[m.name];
        if (swap !== undefined) bakeColour.set(swap); else bakeColour.copy(m.color);
        bakeMatrix.multiplyMatrices(inverse, mesh.matrixWorld);
        n3.getNormalMatrix(bakeMatrix);
        const base = pos.length / 3;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(bakeMatrix); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
          col.push(bakeColour.r, bakeColour.g, bakeColour.b);
        }
        const index = g.getIndex();
        if (index) for (let i = 0; i < index.count; i++) idx.push(base + index.getX(i));
        else for (let i = 0; i < p.count; i++) idx.push(base + i);
      });
      if (pos.length) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        geometry.setIndex(idx);
        geometry.computeBoundingSphere();
        out = { geometry, position: root.position.clone() };
      }
    }
    this.bakedParts.set(key, out);
    return out;
  }

  /** How many triangles a baked model has (for the manifest and the tests). */
  triangles(id: string, part?: string): number {
    const b = this.baked(id, part);
    return b ? (b.geometry.getIndex()?.count ?? 0) / 3 : 0;
  }

  /** The colour texture that belongs to a model, loaded through an <img> so it works inside a single-file page. */
  loadTexture(id: string): Promise<THREE.Texture | null> {
    const url = MODEL_TEXTURES[id];
    if (!url) return Promise.resolve(null);
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const tex = new THREE.Texture(img);
        tex.flipY = false;                       // glTF texture coordinates start at the top
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      };
      img.onerror = () => { this.errors.push(`${id}: texture failed to load`); resolve(null); };
      img.src = url;
    });
  }

  /** A new scene object for an obstacle: Blender model if loaded, else the placeholder mesh. */
  createObstacle(id: string, variant: number): THREE.Object3D {
    const spec = OBSTACLE_MODELS[id];
    if (spec) {
      const tints = spec.tint && spec.colours ? { [spec.tint]: spec.colours[variant % spec.colours.length] } : undefined;
      const part = this.baked(spec.kit, spec.part, tints);
      if (part) {
        let geo = part.geometry;
        if (spec.at) {
          // several copies (three cones, three bollards) merged into one mesh
          const key = `obm:${id}`;
          let merged = this.geometries.get(key);
          if (!merged) {
            const b = new GeoBuilder();
            for (const [x, y, z] of spec.at) b.addColoured(part.geometry, new THREE.Matrix4().makeTranslation(x, y, z));
            merged = b.build();
            this.geometries.set(key, merged);
          }
          geo = merged;
        }
        const mesh = new THREE.Mesh(geo, this.propMaterial);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.production = true;
        return mesh;
      }
    }
    // parked vehicles reuse the traffic meshes
    if (id === 'car' || id === 'taxi' || id === 'van' || id === 'bus') return this.createVehicle(id, variant);
    const key = `ob:${id}:${variant}`;
    let geo = this.geometries.get(key);
    if (!geo) { geo = buildObstacle(id, variant); this.geometries.set(key, geo); }
    const water = id === 'puddle' || id === 'gutter';
    const mesh = new THREE.Mesh(geo, water ? this.puddleMaterial : this.propMaterial);
    mesh.castShadow = !water;
    mesh.receiveShadow = true;
    if (water) mesh.renderOrder = 1;
    return mesh;
  }

  createVehicle(kind: string, variant: number): THREE.Object3D {
    const spec = VEHICLE_MODELS[kind];
    if (spec) {
      const tints = spec.tint && spec.colours ? { [spec.tint]: spec.colours[variant % spec.colours.length] } : undefined;
      const model = this.baked(spec.model, undefined, tints);
      if (model) {
        const mesh = new THREE.Mesh(model.geometry, this.paintMaterial);
        mesh.castShadow = true;
        mesh.userData.production = true;
        return mesh;
      }
    }
    const key = `veh:${kind}:${variant}`;
    let geo = this.geometries.get(key);
    if (!geo) { geo = buildVehicle(kind, variant); this.geometries.set(key, geo); }
    const mesh = new THREE.Mesh(geo, this.paintMaterial);
    mesh.castShadow = true;
    return mesh;
  }
}

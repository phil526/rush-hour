// Scene set-up: WebGL renderer, lighting for a bright autumn afternoon after
// rain, sky dome, far landmarks, shared materials and quality levels.

import * as THREE from 'three';
import { CFG } from '../core/config';
import type { Quality } from '../core/types';
import type { StreetMaterials } from './RoadView';
import { BACKDROP, drawCodeSky, makeBackdropTexture, makeCoinTexture, makeFacadeAtlas, makeGlowTexture, makeLandmarkTexture, makeTunnelRoadTexture, paintSky, paintSkyStops, makeLeafTexture, makeRoadTextures, makeSkyTexture, makeSoftShadowTexture, makeUnionFlagTexture, type FacadeAtlas, type RoadTextures } from './textures';
import type { SheetArt } from './sheetArt';
import type { DistrictId } from '../world/districts';
import { LOOKS, hexCss, rgbCss, type DistrictLook } from './districtLooks';
import { makeDistrictBackdrop, paintDistrictAtlas, sampleSky, type DistrictArt } from './districtArt';

export interface Materials extends StreetMaterials {
  prop: THREE.MeshStandardMaterial;      // obstacles
  paint: THREE.MeshStandardMaterial;     // vehicles, bike, rider
  puddle: THREE.MeshStandardMaterial;
  coin: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
}

export interface Textures {
  atlas: FacadeAtlas;
  glow: THREE.Texture; glowWhite: THREE.Texture; leaf: THREE.Texture; flag: THREE.Texture; coin: THREE.Texture;
}

// direction towards the sun: ahead and to the right, 36 degrees up (matches the sky texture)
export const SUN_DIR = new THREE.Vector3(0.433, 0.588, -0.684).normalize();
const FOG_COLOUR = 0xd3e6f1;
/** How brightly the buildings show their own picture at night, when nothing else lights them. */
const NIGHT_GLOW = 0.92;
/** The parts a district is repainted in, one a frame: façades, road, sky, skyline. */
export const PAINT_STEPS = 4;

export class Renderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 9 / 16, 0.4, 3200);
  readonly materials: Materials;
  readonly textures: Textures;
  readonly sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private landmarks: THREE.Mesh;
  private backdrop = false;
  private roadTextures!: RoadTextures;
  private skyTexture!: THREE.CanvasTexture;
  private ground: THREE.Mesh;
  private roadStandard: THREE.MeshStandardMaterial;
  private roadSimple: THREE.MeshLambertMaterial;
  private hemi: THREE.HemisphereLight;
  private atlasMat: THREE.MeshLambertMaterial;
  private camdenArt: SheetArt | null = null;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private landmarkTexture: THREE.Texture | null = null;
  /** The district the textures are painted for. */
  district: DistrictId = 'camden';
  quality: Quality = 'medium';
  maxPixelRatio = 1.5;
  pixelRatio = 1;
  /** The most lines of picture to draw, whatever the screen has (a console on a 4K television draws 1080). */
  maxLines = Infinity;
  private get ratioCap(): number { return Math.min(this.maxPixelRatio, this.maxLines / Math.max(1, window.innerHeight)); }

  constructor(readonly canvas: HTMLCanvasElement) {
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile || devicePixelRatio < 2, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.fog = new THREE.Fog(FOG_COLOUR, CFG.fog.near, CFG.fog.far);
    this.scene.background = new THREE.Color(FOG_COLOUR);

    // ---- light: warm low sun plus cool sky fill
    const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x9a8468, 1.25);
    this.hemi = hemi;
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xffe9c4, 2.5);
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -42; sc.right = 42; sc.top = 60; sc.bottom = -30; sc.near = 10; sc.far = 220;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target);

    // ---- textures
    const atlas = makeFacadeAtlas();
    const sky = makeSkyTexture();
    const road = makeRoadTextures((CFG.road.halfWidth + CFG.road.pavement) * 2, CFG.road.pavement, CFG.road.laneWidth, CFG.road.chunkLength);
    this.roadTextures = road;
    this.skyTexture = sky;
    this.textures = {
      atlas, glow: makeGlowTexture(), glowWhite: makeGlowTexture('rgba(255,246,214,0.95)', 'rgba(255,230,170,0)'),
      leaf: makeLeafTexture(), flag: makeUnionFlagTexture(), coin: makeCoinTexture(),
    };

    // reflections of the sky on wet surfaces
    sky.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = pmrem.fromEquirectangular(sky);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();
    sky.mapping = THREE.UVMapping;

    // ---- materials
    this.roadStandard = new THREE.MeshStandardMaterial({ map: road.map, roughnessMap: road.roughness, roughness: 1, metalness: 0, envMapIntensity: 1.5 });
    this.roadSimple = new THREE.MeshLambertMaterial({ map: road.map });
    // the façades can shine with their own picture (the lit windows and signs of a street at night): black by day
    this.atlasMat = new THREE.MeshLambertMaterial({ map: atlas.texture, vertexColors: true, side: THREE.DoubleSide, emissiveMap: atlas.texture, emissive: 0x000000 });
    this.materials = {
      road: this.roadStandard,
      atlas: this.atlasMat,
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      halo: new THREE.MeshBasicMaterial({ map: this.textures.glowWhite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
      tunnelRoad: new THREE.MeshBasicMaterial({ color: 0xe6dfd2, map: makeTunnelRoadTexture((CFG.road.halfWidth + CFG.road.pavement) * 2, CFG.road.pavement, CFG.road.laneWidth, CFG.road.chunkLength) }),
      veil: new THREE.MeshBasicMaterial({ color: FOG_COLOUR, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }),
      water: new THREE.MeshStandardMaterial({ color: 0x3f6f8a, roughness: 0.08, metalness: 0, envMapIntensity: 2.4, transparent: true, opacity: 0.9 }),
      color: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      shadow: new THREE.MeshBasicMaterial({ color: 0x0a1020, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      beacon: new THREE.MeshBasicMaterial({ color: 0xffb81a }),
      prop: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide }),
      paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05, side: THREE.DoubleSide, envMapIntensity: 1.2 }),
      puddle: new THREE.MeshStandardMaterial({ color: 0x35557a, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.78, envMapIntensity: 2.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      coin: new THREE.MeshBasicMaterial({ map: this.textures.coin }),
      blob: new THREE.MeshBasicMaterial({ map: makeSoftShadowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    };

    // ---- sky dome and far landmarks follow the camera
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 40, 20), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false }));
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
    this.landmarkTexture = makeLandmarkTexture();
    this.landmarks = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ map: this.landmarkTexture, transparent: true, fog: false, depthWrite: false }));
    this.landmarks.renderOrder = -9;
    this.scene.add(this.landmarks);

    // ground beyond the street so no gap ever shows the void
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshLambertMaterial({ color: 0x6f7477 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -1.6;
    this.scene.add(this.ground);

    this.setQuality(mobile ? 'medium' : 'high');
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.maxPixelRatio = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2;
    this.pixelRatio = Math.min(devicePixelRatio || 1, this.ratioCap);
    this.renderer.setPixelRatio(this.pixelRatio);
    const shadows = q === 'high';
    if (this.renderer.shadowMap.enabled !== shadows) {
      this.renderer.shadowMap.enabled = shadows;
      this.sun.castShadow = shadows;
      this.scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
    }
    this.materials.road = q === 'low' ? this.roadSimple : this.roadStandard;
    this.scene.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (mesh.material === this.roadSimple || mesh.material === this.roadStandard) mesh.material = this.materials.road;
    });
  }

  /** Lower or raise the render resolution (used by the performance manager). */
  setPixelRatio(r: number): void {
    r = Math.max(Math.min(0.6, this.ratioCap), Math.min(this.ratioCap, r));
    if (Math.abs(r - this.pixelRatio) < 0.01) return;
    this.pixelRatio = r;
    this.renderer.setPixelRatio(r);
  }

  /**
   * Lay the painted art sheets over the code-drawn street (0.14.0): shopfronts, arches, bridge lettering and brick
   * on the façade atlas, tarmac and paving on the road, the sheet's sky on the dome and its skyline at the far end.
   * Called once at start-up, before the street is built.
   */
  applyArt(art: SheetArt): void {
    this.camdenArt = art;
    for (let step = 0; step < PAINT_STEPS; step++) this.paintDistrict('camden', {}, step, true);
  }

  /** The sky's reflections on wet roads and paint, made again from the sky as it is now painted. */
  private reflectSky(): void {
    this.skyTexture.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const target = pmrem.fromEquirectangular(this.skyTexture);
    this.scene.environment = target.texture;
    this.envTarget?.dispose();
    this.envTarget = target;
    pmrem.dispose();
    this.skyTexture.mapping = THREE.UVMapping;
  }

  /** Hang a picture at the far end of the road: three times as wide as it is high, or (Camden with no art) the old square one. */
  private hang(map: THREE.Texture, wide: boolean): void {
    if (wide !== this.backdrop) {
      this.landmarks.geometry.dispose();
      this.landmarks.geometry = wide ? new THREE.PlaneGeometry(BACKDROP.height * 3, BACKDROP.height) : new THREE.PlaneGeometry(900, 900);
      this.backdrop = wide;
    }
    const m = this.landmarks.material as THREE.MeshBasicMaterial;
    if (m.map && m.map !== map && m.map !== this.landmarkTexture) m.map.dispose();
    m.map = map;
    m.needsUpdate = true;
  }

  /**
   * Repaint the street's shared pictures for a district (0.15.0). It is done in `PAINT_STEPS` parts, one a frame,
   * in the dark of the tunnel: 0 the façades, 1 the road, 2 the sky and its reflections, 3 the skyline.
   * `art` is that district's painted pictures (Camden's own were given to `applyArt`). `first` is the paint at
   * start-up, when Camden's code-drawn pictures are already there.
   */
  paintDistrict(id: DistrictId, art: DistrictArt, step: number, first = false): void {
    const look = LOOKS[id], camden = this.camdenArt, atlas = this.textures.atlas;
    const fog = id === 'camden' ? FOG_COLOUR : look.fog;
    if (step === 0) {
      if (id === 'camden') { if (!first) atlas.reset(); if (camden) atlas.paint(camden); }
      else paintDistrictAtlas(atlas, id, art);
      this.district = id;
    } else if (step === 1) {
      if (id === 'camden') { if (camden || !first) this.roadTextures.paint(camden); }
      else this.roadTextures.paint(camden, look.road);
    } else if (step === 2) {
      if (id === 'camden') { if (camden) paintSky(this.skyTexture, hexCss(fog)); else if (!first) drawCodeSky(this.skyTexture); }
      else paintSkyStops(this.skyTexture, hexCss(fog), art.skyline ? sampleSky(art.skyline) : look.sky, art.skyline ? null : look.clouds, look.stars);
      if (id !== 'camden' || camden || !first) this.reflectSky();
    } else if (step === 3) {
      if (id === 'camden') { if (camden) this.hang(makeBackdropTexture(camden, rgbCss(fog)), true); else this.hang(this.landmarkTexture!, false); }
      else this.hang(makeDistrictBackdrop(id, look, art), true);
    }
  }

  /** Set the light, the haze and the brightness of the picture. Every part of a look that can be blended is set here. */
  applyLook(l: DistrictLook): void {
    const fog = this.scene.fog as THREE.Fog;
    fog.color.setHex(l.fog); fog.near = l.fogNear; fog.far = l.fogFar;
    (this.scene.background as THREE.Color).setHex(l.fog);
    this.hemi.color.setHex(l.hemiSky); this.hemi.groundColor.setHex(l.hemiGround); this.hemi.intensity = l.hemi;
    this.sun.color.setHex(l.sun); this.sun.intensity = l.sunPower;
    this.renderer.toneMappingExposure = l.exposure;
    this.scene.environmentIntensity = l.env;
    (this.ground.material as THREE.MeshLambertMaterial).color.setHex(l.ground);
    this.atlasMat.emissive.setScalar(l.night * NIGHT_GLOW);
  }

  resize(w: number, h: number): void {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Per-frame upkeep for things that track the camera or the rider. */
  update(time: number, focus: THREE.Vector3): void {
    const cam = this.camera.position;
    this.sky.position.copy(cam);
    if (this.backdrop) this.landmarks.position.set(cam.x, cam.y + BACKDROP.height * (BACKDROP.horizon - 0.5), cam.z - BACKDROP.distance);
    else this.landmarks.position.set(cam.x - 120, 380, cam.z - 2300);
    this.ground.position.set(cam.x, -1.6, cam.z);
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 110);
    // Belisha beacons flash about once a second
    this.materials.beacon.color.setHex(time % 1 < 0.55 ? 0xffb81a : 0x8a5a10);
  }

  render(): void { this.renderer.render(this.scene, this.camera); }
}

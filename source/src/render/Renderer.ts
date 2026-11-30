// Scene set-up: WebGL renderer, lighting for a bright autumn afternoon after
// rain, sky dome, far landmarks, shared materials and quality levels.

import * as THREE from 'three';
import { CFG } from '../core/config';
import type { Quality } from '../core/types';
import type { StreetMaterials } from './RoadView';
import { BACKDROP, makeBackdropTexture, makeCoinTexture, makeFacadeAtlas, makeGlowTexture, makeLandmarkTexture, paintSky, makeLeafTexture, makeRoadTextures, makeSkyTexture, makeSoftShadowTexture, makeUnionFlagTexture, type FacadeAtlas, type RoadTextures } from './textures';
import type { SheetArt } from './sheetArt';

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
    this.scene.environment = pmrem.fromEquirectangular(sky).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();
    sky.mapping = THREE.UVMapping;

    // ---- materials
    this.roadStandard = new THREE.MeshStandardMaterial({ map: road.map, roughnessMap: road.roughness, roughness: 1, metalness: 0, envMapIntensity: 1.5 });
    this.roadSimple = new THREE.MeshLambertMaterial({ map: road.map });
    this.materials = {
      road: this.roadStandard,
      atlas: new THREE.MeshLambertMaterial({ map: atlas.texture, vertexColors: true, side: THREE.DoubleSide }),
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
    this.landmarks = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ map: makeLandmarkTexture(), transparent: true, fog: false, depthWrite: false }));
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
    this.textures.atlas.paint(art);
    this.roadTextures.paint(art);
    const fog = '#' + FOG_COLOUR.toString(16).padStart(6, '0');
    const rgb = `rgb(${(FOG_COLOUR >> 16) & 255},${(FOG_COLOUR >> 8) & 255},${FOG_COLOUR & 255})`;
    paintSky(this.skyTexture, fog);
    this.skyTexture.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromEquirectangular(this.skyTexture).texture;
    pmrem.dispose();
    this.skyTexture.mapping = THREE.UVMapping;
    this.landmarks.geometry.dispose();
    this.landmarks.geometry = new THREE.PlaneGeometry(BACKDROP.height * 3, BACKDROP.height);
    const m = this.landmarks.material as THREE.MeshBasicMaterial;
    m.map?.dispose();
    m.map = makeBackdropTexture(art, rgb);
    m.needsUpdate = true;
    this.backdrop = true;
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

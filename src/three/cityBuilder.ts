import * as THREE from 'three';
import {
  BUILDINGS,
  DISTRICTS,
  ROAD_SEGMENTS,
  getTrafficScenarioMetrics,
} from '../data/cityData';
import type {
  BuildingData,
  CongestionLevel,
  DistrictId,
  EnergyScenario,
  InfrastructureId,
  TrafficScenario,
  VisualizationMode,
} from '../types/city';
import type { ProceduralTextureSet } from './proceduralTextures';

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

export interface BuildingEntry {
  data: BuildingData;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  crownMat: THREE.MeshStandardMaterial;
  facadeMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
  baseEmissiveIntensity: number;
}

export interface RoadVisualEntry {
  id: string;
  overlayMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  waypoints: [number, number][];
  congestion: CongestionLevel;
  speedLimitKmh: number;
}

interface VehicleInstance {
  roadIndex: number;
  t: number;
  direction: 1 | -1;
  laneOffset: number;
  speedFactor: number;
}

export interface CitySceneHandle {
  root: THREE.Group;
  raycastTargets: THREE.Object3D[];
  waterMesh: THREE.Mesh;
  spireTopWorld: THREE.Vector3;
  updateState: (params: {
    selectedBuildingId: string | null;
    hoveredBuildingId: string | null;
    selectedDistrictId: DistrictId | null;
    selectedRoadId: string | null;
    selectedInfraId: InfrastructureId;
    visualizationMode: VisualizationMode;
    trafficScenario: TrafficScenario;
    energyScenario: EnergyScenario;
    demoAlertActive: boolean;
  }) => void;
  tick: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 91.3458) * 47453.5453;
  return x - Math.floor(x);
}

export function buildNeovaraCity(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): CitySceneHandle {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const raycastTargets: THREE.Object3D[] = [];

  // ---------------------------------------------------------------------------
  // 1. EXPANSIVE URBAN TERRAIN + HORIZON GRID
  // ---------------------------------------------------------------------------
  const groundGeo = track(new THREE.PlaneGeometry(360, 360));
  const groundMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x080d16,
      map: textures.groundGrid,
      roughness: 0.92,
      metalness: 0.12,
    })
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = !isSoftwareGl;
  root.add(ground);

  // Subtle District Plinths & Ground Perimeters
  const districtRings = new Map<DistrictId, { ringMat: THREE.MeshBasicMaterial; plinthMat: THREE.MeshStandardMaterial }>();
  for (const d of DISTRICTS) {
    const plinthGeo = track(new THREE.CylinderGeometry(d.radius, d.radius + 0.6, 0.18, 40));
    const plinthMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0d1522,
        roughness: 0.85,
        metalness: 0.18,
      })
    );
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(d.center[0], 0.08, d.center[2]);
    plinth.receiveShadow = !isSoftwareGl;
    root.add(plinth);

    const ringGeo = track(new THREE.RingGeometry(d.radius + 0.35, d.radius + 0.65, 64));
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(d.accentColor),
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(d.center[0], 0.2, d.center[2]);
    root.add(ring);

    districtRings.set(d.id, { ringMat, plinthMat });
  }

  // ---------------------------------------------------------------------------
  // 2. NEOVARA WATERFRONT CANAL + CABLE-STAYED BRIDGES
  // ---------------------------------------------------------------------------
  const canalZ = 16.0;
  const canalWidth = 3.6;

  // Canal bed
  const canalBedGeo = track(new THREE.PlaneGeometry(150, canalWidth + 0.4));
  const canalBedMat = track(new THREE.MeshStandardMaterial({ color: 0x050a12, roughness: 0.9 }));
  const canalBed = new THREE.Mesh(canalBedGeo, canalBedMat);
  canalBed.rotation.x = -Math.PI / 2;
  canalBed.position.set(0, 0.01, canalZ);
  root.add(canalBed);

  // Water surface
  const waterGeo = track(new THREE.PlaneGeometry(150, canalWidth));
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b2a42,
      roughness: 0.14,
      metalness: 0.35,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      transparent: true,
      opacity: 0.92,
    })
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, 0.09, canalZ);
  root.add(waterMesh);

  // Canal seawall embankments
  const wallGeo = track(new THREE.BoxGeometry(150, 0.32, 0.35));
  const wallMat = track(new THREE.MeshStandardMaterial({ color: 0x172434, roughness: 0.75, metalness: 0.25 }));
  const wallNorth = new THREE.Mesh(wallGeo, wallMat);
  wallNorth.position.set(0, 0.16, canalZ - canalWidth / 2 - 0.16);
  const wallSouth = new THREE.Mesh(wallGeo, wallMat);
  wallSouth.position.set(0, 0.16, canalZ + canalWidth / 2 + 0.16);
  root.add(wallNorth, wallSouth);

  // Three Cable-Stayed Bridges at x = -20, 0, 20
  const bridgeGroup = new THREE.Group();
  const bridgePylonMat = track(
    new THREE.MeshStandardMaterial({ color: 0x203247, roughness: 0.38, metalness: 0.72 })
  );
  const bridgeDeckMat = track(
    new THREE.MeshStandardMaterial({ color: 0x141f2d, roughness: 0.68, metalness: 0.32 })
  );
  const bridgeLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7ae2ff,
      emissive: 0x57d9ff,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    })
  );
  const cableMat = track(
    new THREE.LineBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.65 })
  );

  for (const bx of [-20, 0, 20]) {
    const bw = bx === 0 ? 2.8 : 3.2;
    const deckGeo = track(new THREE.BoxGeometry(bw, 0.28, canalWidth + 2.4));
    const deck = new THREE.Mesh(deckGeo, bridgeDeckMat);
    deck.position.set(bx, 0.56, canalZ);
    deck.castShadow = !isSoftwareGl;
    bridgeGroup.add(deck);

    // Bridge side light rails
    const railGeo = track(new THREE.BoxGeometry(0.12, 0.14, canalWidth + 2.4));
    const railL = new THREE.Mesh(railGeo, bridgeLightMat);
    railL.position.set(bx - bw / 2 + 0.08, 0.74, canalZ);
    const railR = new THREE.Mesh(railGeo, bridgeLightMat);
    railR.position.set(bx + bw / 2 - 0.08, 0.74, canalZ);
    bridgeGroup.add(railL, railR);

    // Dual pylons + illuminated pylon tips + suspension cables
    for (const side of [-1, 1]) {
      const pylonGeo = track(new THREE.CylinderGeometry(0.14, 0.22, 4.4, 8));
      const pylon = new THREE.Mesh(pylonGeo, bridgePylonMat);
      pylon.position.set(bx + side * (bw / 2 + 0.15), 2.5, canalZ);
      bridgeGroup.add(pylon);

      const pylonTipGeo = track(new THREE.SphereGeometry(0.18, 8, 8));
      const pylonTip = new THREE.Mesh(pylonTipGeo, bridgeLightMat);
      pylonTip.position.set(bx + side * (bw / 2 + 0.15), 4.78, canalZ);
      bridgeGroup.add(pylonTip);

      for (const zOff of [-2.2, -1.3, 1.3, 2.2]) {
        const pts = [
          new THREE.Vector3(bx + side * (bw / 2 + 0.15), 4.5, canalZ),
          new THREE.Vector3(bx + side * (bw / 2 - 0.1), 0.7, canalZ + zOff),
        ];
        const cableGeo = track(new THREE.BufferGeometry().setFromPoints(pts));
        bridgeGroup.add(new THREE.Line(cableGeo, cableMat));
      }
    }
  }
  root.add(bridgeGroup);

  // ---------------------------------------------------------------------------
  // 3. ROAD NETWORK + INTERACTIVE TRAFFIC OVERLAYS + INTERSECTION PADS
  // ---------------------------------------------------------------------------
  const roadVisuals: RoadVisualEntry[] = [];
  const roadGroup = new THREE.Group();

  const roadCurbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22364d,
      emissive: 0x16415c,
      emissiveIntensity: 0.45,
      roughness: 0.55,
      metalness: 0.4,
    })
  );

  for (const seg of ROAD_SEGMENTS) {
    const [p1, p2] = seg.waypoints;
    const dx = p2[0] - p1[0];
    const dz = p2[1] - p1[1];
    const length = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (p1[0] + p2[0]) / 2;
    const cz = (p1[1] + p2[1]) / 2;

    // Raised road curb base so roads read cleanly above district plinths
    const curbGeo = track(new THREE.BoxGeometry(seg.width + 0.5, 0.14, length));
    const curbMesh = new THREE.Mesh(curbGeo, roadCurbMat);
    curbMesh.position.set(cx, 0.2, cz);
    curbMesh.rotation.y = angle;
    curbMesh.receiveShadow = !isSoftwareGl;
    roadGroup.add(curbMesh);

    const roadGeo = track(new THREE.PlaneGeometry(seg.width, length));
    const roadMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.roadAsphalt,
        roughness: 0.62,
        metalness: 0.2,
        emissive: 0x142c44,
        emissiveIntensity: 0.35,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.rotation.z = -angle;
    roadMesh.position.set(cx, 0.28, cz);
    roadMesh.receiveShadow = !isSoftwareGl;
    roadGroup.add(roadMesh);

    // Colored traffic overlay ribbon (sits cleanly above asphalt)
    const overlayGeo = track(new THREE.PlaneGeometry(seg.width * 0.66, length));
    const overlayMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x57d9ff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    const overlayMesh = new THREE.Mesh(overlayGeo, overlayMat);
    overlayMesh.rotation.x = -Math.PI / 2;
    overlayMesh.rotation.z = -angle;
    overlayMesh.position.set(cx, 0.3, cz);
    roadGroup.add(overlayMesh);

    // Invisible raycast target on layer 1 for clickable road segments
    const hitGeo = track(new THREE.BoxGeometry(seg.width + 0.9, 0.7, length));
    const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(cx, 0.4, cz);
    hitMesh.rotation.y = angle;
    hitMesh.layers.set(1);
    hitMesh.userData = { roadId: seg.id };
    roadGroup.add(hitMesh);
    raycastTargets.push(hitMesh);

    roadVisuals.push({
      id: seg.id,
      overlayMat,
      hitMesh,
      waypoints: seg.waypoints,
      congestion: seg.baseCongestion,
      speedLimitKmh: seg.speedLimitKmh,
    });
  }

  // Crisp illuminated intersection pads at arterial crossroads
  const interGeo = track(new THREE.BoxGeometry(3.8, 0.16, 3.8));
  const interMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b2b3f,
      emissive: 0x57d9ff,
      emissiveIntensity: 0.22,
      roughness: 0.55,
      metalness: 0.35,
    })
  );
  for (const ix of [-20, 0, 20]) {
    for (const iz of [-38, -12, 12, 40]) {
      const pad = new THREE.Mesh(interGeo, interMat);
      pad.position.set(ix, 0.21, iz);
      roadGroup.add(pad);
    }
  }
  root.add(roadGroup);

  // ---------------------------------------------------------------------------
  // 4. HERO COMPOSITE BUILDINGS (3-12 PART PROCEDURAL ARCHITECTURE)
  // ---------------------------------------------------------------------------
  const buildingsGroup = new THREE.Group();
  const buildingEntries: BuildingEntry[] = [];

  const podiumMat = track(
    new THREE.MeshStandardMaterial({ color: 0x162231, roughness: 0.68, metalness: 0.35 })
  );
  const finMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22364d, roughness: 0.3, metalness: 0.82 })
  );
  const solarRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x112b49,
      map: textures.solarPanel,
      roughness: 0.24,
      metalness: 0.65,
    })
  );
  const timberMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.78, metalness: 0.08 })
  );

  for (const b of BUILDINGS) {
    const group = new THREE.Group();
    group.position.set(b.position[0], 0, b.position[1]);
    if (b.rotation) group.rotation.y = b.rotation;

    const isResidential = b.style === 'residential' || b.style === 'solar_eco';
    const baseEmissiveIntensity = b.style === 'supertall' ? 1.35 : 1.05;
    const facadeMat = track(
      new THREE.MeshStandardMaterial({
        color:
          b.districtId === 'eco'
            ? 0x1d3b42
            : b.districtId === 'industrial'
            ? 0x24303e
            : 0x1b3048,
        map: textures.windowDiffuse,
        emissive: 0xf4f8fc,
        emissiveMap: isResidential ? textures.residentialEmissive : textures.windowEmissive,
        emissiveIntensity: baseEmissiveIntensity,
        roughness: 0.22,
        metalness: 0.68,
      })
    );

    const crownColor =
      b.districtId === 'eco'
        ? 0x42d6a0
        : b.districtId === 'industrial'
        ? 0xffb454
        : 0x57d9ff;
    const crownMat = track(
      new THREE.MeshStandardMaterial({
        color: crownColor,
        emissive: crownColor,
        emissiveIntensity: 1.45,
        roughness: 0.18,
        metalness: 0.45,
      })
    );

    // Part 1: Grounded Podium Base + Illuminated Podium Collar
    const podiumH = Math.min(2.4, b.height * 0.14);
    const podiumGeo = track(new THREE.BoxGeometry(b.width * 1.08, podiumH, b.depth * 1.08));
    const podium = new THREE.Mesh(podiumGeo, podiumMat);
    podium.position.y = podiumH / 2;
    podium.castShadow = !isSoftwareGl;
    podium.receiveShadow = !isSoftwareGl;
    group.add(podium);

    const podiumTrimGeo = track(new THREE.BoxGeometry(b.width * 1.1, 0.14, b.depth * 1.1));
    const podiumTrim = new THREE.Mesh(podiumTrimGeo, crownMat);
    podiumTrim.position.y = podiumH + 0.04;
    group.add(podiumTrim);

    if (b.style === 'supertall') {
      // Lower & upper tapered shaft + glowing vertical light fins + skydeck ring + spire
      const lowerH = b.height * 0.55;
      const upperH = b.height * 0.32;
      const lowerGeo = track(new THREE.BoxGeometry(b.width * 0.88, lowerH, b.depth * 0.88));
      const lower = new THREE.Mesh(lowerGeo, facadeMat);
      lower.position.y = podiumH + lowerH / 2;
      lower.castShadow = !isSoftwareGl;
      group.add(lower);

      const deckGeo = track(new THREE.BoxGeometry(b.width * 0.96, 0.52, b.depth * 0.96));
      const deck = new THREE.Mesh(deckGeo, crownMat);
      deck.position.y = podiumH + lowerH + 0.24;
      group.add(deck);

      const upperGeo = track(new THREE.BoxGeometry(b.width * 0.66, upperH, b.depth * 0.66));
      const upper = new THREE.Mesh(upperGeo, facadeMat);
      upper.position.y = podiumH + lowerH + 0.48 + upperH / 2;
      upper.castShadow = !isSoftwareGl;
      group.add(upper);

      // Vertical architectural ribs + glowing LED edge strips
      for (const sx of [-1, 1]) {
        const finGeo = track(new THREE.BoxGeometry(0.26, lowerH + upperH * 0.6, 0.35));
        const fin = new THREE.Mesh(finGeo, finMat);
        fin.position.set(sx * (b.width * 0.45), podiumH + (lowerH + upperH * 0.6) / 2, 0);
        group.add(fin);

        const stripGeo = track(new THREE.BoxGeometry(0.1, lowerH + upperH * 0.85, 0.1));
        const strip = new THREE.Mesh(stripGeo, crownMat);
        strip.position.set(
          sx * (b.width * 0.455),
          podiumH + (lowerH + upperH * 0.85) / 2,
          b.depth * 0.44
        );
        group.add(strip);
      }

      // Rooftop crown & illuminated spire + beacon tip
      const crownGeo = track(new THREE.CylinderGeometry(0.4, b.width * 0.34, 2.2, 6));
      const crown = new THREE.Mesh(crownGeo, finMat);
      crown.position.y = podiumH + lowerH + upperH + 1.5;
      group.add(crown);

      const spireGeo = track(new THREE.CylinderGeometry(0.06, 0.16, 4.6, 6));
      const spire = new THREE.Mesh(spireGeo, crownMat);
      spire.position.y = podiumH + lowerH + upperH + 4.4;
      group.add(spire);

      const tipGeo = track(new THREE.SphereGeometry(0.24, 10, 10));
      const tip = new THREE.Mesh(tipGeo, crownMat);
      tip.position.y = podiumH + lowerH + upperH + 6.75;
      group.add(tip);

      // Iconic concentric glowing plaza rings around NEOVARA Spire
      if (b.id === 'b-neovara-spire') {
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const haloGeo = track(
            new THREE.RingGeometry(b.width * (0.72 + rIdx * 0.24), b.width * (0.78 + rIdx * 0.24), 48)
          );
          const haloMat = track(
            new THREE.MeshBasicMaterial({
              color: 0x57d9ff,
              transparent: true,
              opacity: 0.45 - rIdx * 0.11,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          const halo = new THREE.Mesh(haloGeo, haloMat);
          halo.rotation.x = -Math.PI / 2;
          halo.position.y = 0.25 + rIdx * 0.35;
          group.add(halo);
        }
      }
    } else if (b.style === 'twin') {
      const towerW = b.width * 0.4;
      const towerH = b.height * 0.86;
      for (const side of [-1, 1]) {
        const tGeo = track(new THREE.BoxGeometry(towerW, towerH, b.depth * 0.85));
        const tower = new THREE.Mesh(tGeo, facadeMat);
        tower.position.set(side * (b.width * 0.26), podiumH + towerH / 2, 0);
        tower.castShadow = !isSoftwareGl;
        group.add(tower);

        const capGeo = track(new THREE.BoxGeometry(towerW * 0.94, 0.42, b.depth * 0.84));
        const cap = new THREE.Mesh(capGeo, crownMat);
        cap.position.set(side * (b.width * 0.26), podiumH + towerH + 0.2, 0);
        group.add(cap);

        const spineGeo = track(new THREE.BoxGeometry(0.1, towerH, 0.1));
        const spine = new THREE.Mesh(spineGeo, crownMat);
        spine.position.set(side * (b.width * 0.46), podiumH + towerH / 2, b.depth * 0.42);
        group.add(spine);
      }
      // Connecting skybridge
      const bridgeH = podiumH + towerH * 0.62;
      const skyGeo = track(new THREE.BoxGeometry(b.width * 0.56, 1.1, b.depth * 0.42));
      const skybridge = new THREE.Mesh(skyGeo, finMat);
      skybridge.position.y = bridgeH;
      group.add(skybridge);

      const skyGlowGeo = track(new THREE.BoxGeometry(b.width * 0.56, 0.24, b.depth * 0.46));
      const skyGlow = new THREE.Mesh(skyGlowGeo, crownMat);
      skyGlow.position.y = bridgeH;
      group.add(skyGlow);
    } else if (b.style === 'dome_campus') {
      const midH = b.height * 0.45;
      const bodyGeo = track(new THREE.CylinderGeometry(b.width * 0.44, b.width * 0.49, midH, 12));
      const body = new THREE.Mesh(bodyGeo, facadeMat);
      body.position.y = podiumH + midH / 2;
      body.castShadow = !isSoftwareGl;
      group.add(body);

      const ringGeo = track(new THREE.TorusGeometry(b.width * 0.47, 0.2, 8, 28));
      const ring = new THREE.Mesh(ringGeo, crownMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = podiumH + midH;
      group.add(ring);

      const domeGeo = track(
        new THREE.SphereGeometry(b.width * 0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)
      );
      const domeMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0x1d4662,
          roughness: 0.1,
          metalness: 0.25,
          clearcoat: 1.0,
          emissive: crownColor,
          emissiveIntensity: 0.42,
        })
      );
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.position.y = podiumH + midH;
      group.add(dome);
    } else if (b.style === 'solar_eco') {
      const mainH = b.height * 0.72;
      const bodyGeo = track(new THREE.BoxGeometry(b.width * 0.86, mainH, b.depth * 0.84));
      const body = new THREE.Mesh(bodyGeo, facadeMat);
      body.position.y = podiumH + mainH / 2;
      body.castShadow = !isSoftwareGl;
      group.add(body);

      // Timber eco fins
      for (let i = -1; i <= 1; i++) {
        const ribGeo = track(new THREE.BoxGeometry(0.24, mainH, b.depth * 0.9));
        const rib = new THREE.Mesh(ribGeo, timberMat);
        rib.position.set(i * (b.width * 0.28), podiumH + mainH / 2, 0);
        group.add(rib);
      }

      // Slanted photovoltaic canopy roof
      const canopyGeo = track(new THREE.BoxGeometry(b.width * 1.06, 0.24, b.depth * 1.02));
      const canopy = new THREE.Mesh(canopyGeo, solarRoofMat);
      canopy.position.y = podiumH + mainH + 0.45;
      canopy.rotation.x = 0.18;
      group.add(canopy);

      const edgeGlow = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width * 1.08, 0.16, 0.2)),
        crownMat
      );
      edgeGlow.position.set(0, podiumH + mainH + 0.38, b.depth * 0.5);
      group.add(edgeGlow);
    } else if (b.style === 'industrial_plant') {
      const bayH = b.height * 0.65;
      const bodyGeo = track(new THREE.BoxGeometry(b.width * 0.92, bayH, b.depth * 0.88));
      const body = new THREE.Mesh(bodyGeo, facadeMat);
      body.position.y = podiumH + bayH / 2;
      body.castShadow = !isSoftwareGl;
      group.add(body);

      // 3 Sawtooth roof vents / battery cooling silos + illuminated collars
      for (let i = -1; i <= 1; i++) {
        const siloGeo = track(new THREE.CylinderGeometry(b.width * 0.11, b.width * 0.11, 2.2, 12));
        const silo = new THREE.Mesh(siloGeo, finMat);
        silo.position.set(i * (b.width * 0.26), podiumH + bayH + 1.0, -b.depth * 0.15);
        group.add(silo);

        const collarGeo = track(new THREE.CylinderGeometry(b.width * 0.12, b.width * 0.12, 0.22, 12));
        const collar = new THREE.Mesh(collarGeo, crownMat);
        collar.position.set(i * (b.width * 0.26), podiumH + bayH + 1.95, -b.depth * 0.15);
        group.add(collar);
      }

      const stripGeo = track(new THREE.BoxGeometry(b.width * 0.95, 0.26, b.depth * 0.92));
      const strip = new THREE.Mesh(stripGeo, crownMat);
      strip.position.y = podiumH + bayH + 0.1;
      group.add(strip);
    } else if (b.style === 'residential') {
      const mainH = b.height * 0.84;
      const bodyGeo = track(new THREE.BoxGeometry(b.width * 0.84, mainH, b.depth * 0.84));
      const body = new THREE.Mesh(bodyGeo, facadeMat);
      body.position.y = podiumH + mainH / 2;
      body.castShadow = !isSoftwareGl;
      group.add(body);

      // Terraced balcony ledges + warm/cyan perimeter light trims
      for (const frac of [0.32, 0.64, 0.96]) {
        const ledgeGeo = track(new THREE.BoxGeometry(b.width * 0.92, 0.22, b.depth * 0.92));
        const ledge = new THREE.Mesh(ledgeGeo, finMat);
        ledge.position.y = podiumH + mainH * frac;
        group.add(ledge);

        if (frac === 0.64) {
          const trimGeo = track(new THREE.BoxGeometry(b.width * 0.94, 0.1, b.depth * 0.94));
          const trim = new THREE.Mesh(trimGeo, crownMat);
          trim.position.y = podiumH + mainH * frac + 0.12;
          group.add(trim);
        }
      }

      const roofGlow = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width * 0.72, 0.4, b.depth * 0.72)),
        crownMat
      );
      roofGlow.position.y = podiumH + mainH + 0.25;
      group.add(roofGlow);
    } else {
      // Stepped commercial monolith with mid-tier light collar & rooftop crown
      const tier1H = b.height * 0.56;
      const tier2H = b.height * 0.3;
      const t1 = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width * 0.9, tier1H, b.depth * 0.9)),
        facadeMat
      );
      t1.position.y = podiumH + tier1H / 2;
      t1.castShadow = !isSoftwareGl;
      group.add(t1);

      const midCollar = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width * 0.93, 0.18, b.depth * 0.93)),
        crownMat
      );
      midCollar.position.y = podiumH + tier1H + 0.05;
      group.add(midCollar);

      const t2 = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width * 0.68, tier2H, b.depth * 0.68)),
        facadeMat
      );
      t2.position.y = podiumH + tier1H + tier2H / 2;
      t2.castShadow = !isSoftwareGl;
      group.add(t2);

      const crown = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width * 0.74, 0.38, b.depth * 0.74)),
        crownMat
      );
      crown.position.y = podiumH + tier1H + tier2H + 0.18;
      group.add(crown);
    }

    // Ground selection ring around building
    const selRingGeo = track(
      new THREE.RingGeometry(
        Math.max(b.width, b.depth) * 0.68,
        Math.max(b.width, b.depth) * 0.82,
        32
      )
    );
    const selRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x57d9ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const selRing = new THREE.Mesh(selRingGeo, selRingMat);
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.24;
    group.add(selRing);

    // Simplified invisible proxy hit box on layer 1 for fast raycasting
    const hitGeo = track(new THREE.BoxGeometry(b.width * 1.15, b.height + 1.5, b.depth * 1.15));
    const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = (b.height + 1.5) / 2;
    hitMesh.layers.set(1);
    hitMesh.userData = { buildingId: b.id };
    group.add(hitMesh);
    raycastTargets.push(hitMesh);

    buildingsGroup.add(group);
    buildingEntries.push({
      data: b,
      group,
      hitMesh,
      crownMat,
      facadeMat,
      ringMesh: selRing,
      baseEmissiveIntensity,
    });
  }
  root.add(buildingsGroup);

  // ---------------------------------------------------------------------------
  // 5. INSTANCED SKYLINE FILLER BLOCKS (HIGH DENSITY, SINGLE DRAW CALL)
  // ---------------------------------------------------------------------------
  const fillerPositions: { x: number; z: number; w: number; h: number; d: number; district: DistrictId }[] = [];
  for (let i = 0; i < 160; i++) {
    const d = DISTRICTS[i % DISTRICTS.length];
    const angle = seededRand(i * 3 + 1) * Math.PI * 2;
    const dist = 6 + seededRand(i * 3 + 2) * (d.radius - 4);
    const fx = d.center[0] + Math.cos(angle) * dist;
    const fz = d.center[2] + Math.sin(angle) * dist;

    // Skip canal band and main arterial roads
    if (Math.abs(fz - canalZ) < 3.4) continue;
    if (Math.abs(fz + 12) < 3.0 || Math.abs(fz - 12) < 3.0 || Math.abs(fz + 38) < 2.6 || Math.abs(fz - 40) < 2.6) continue;
    if (Math.abs(fx + 20) < 3.0 || Math.abs(fx - 20) < 3.0 || Math.abs(fx) < 2.6) continue;

    // Skip hero building footprints
    let collides = false;
    for (const hb of BUILDINGS) {
      if (Math.hypot(fx - hb.position[0], fz - hb.position[1]) < Math.max(hb.width, hb.depth) * 0.95 + 1.8) {
        collides = true;
        break;
      }
    }
    if (collides) continue;

    const hBase =
      d.id === 'central' ? 8 : d.id === 'living' ? 6.5 : d.id === 'innovation' ? 7 : d.id === 'eco' ? 3.8 : 4.5;
    const h = hBase + seededRand(i * 7 + 5) * (d.id === 'central' ? 9 : 5.5);
    const w = 1.9 + seededRand(i * 11 + 3) * 1.9;
    const depth = 1.9 + seededRand(i * 13 + 7) * 1.9;
    fillerPositions.push({ x: fx, z: fz, w, h, d: depth, district: d.id });
  }

  const fillerGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const fillerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2c42,
      map: textures.windowDiffuse,
      emissive: 0xcbeeff,
      emissiveMap: textures.windowEmissive,
      emissiveIntensity: 0.92,
      roughness: 0.38,
      metalness: 0.58,
    })
  );
  const fillerInstanced = new THREE.InstancedMesh(fillerGeo, fillerMat, fillerPositions.length);
  fillerInstanced.castShadow = !isSoftwareGl;
  fillerInstanced.receiveShadow = !isSoftwareGl;

  // Glowing rooftop light caps across all instanced skyline towers (single draw call)
  const fillerCapGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const fillerCapMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7ae2ff,
      emissive: 0x57d9ff,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    })
  );
  const fillerCapsInstanced = new THREE.InstancedMesh(
    fillerCapGeo,
    fillerCapMat,
    fillerPositions.length
  );

  for (let i = 0; i < fillerPositions.length; i++) {
    const fp = fillerPositions[i];
    _vec3.set(fp.x, fp.h / 2 + 0.16, fp.z);
    _quat.identity();
    _scale.set(fp.w, fp.h, fp.d);
    _mat4.compose(_vec3, _quat, _scale);
    fillerInstanced.setMatrixAt(i, _mat4);

    _vec3.set(fp.x, fp.h + 0.24, fp.z);
    _scale.set(fp.w * 0.88, 0.16, fp.d * 0.88);
    _mat4.compose(_vec3, _quat, _scale);
    fillerCapsInstanced.setMatrixAt(i, _mat4);

    _color.setHex(
      fp.district === 'eco'
        ? 0x42d6a0
        : fp.district === 'industrial'
        ? 0xffb454
        : 0x57d9ff
    );
    fillerCapsInstanced.setColorAt(i, _color);
  }
  fillerInstanced.instanceMatrix.needsUpdate = true;
  fillerInstanced.computeBoundingSphere();
  fillerCapsInstanced.instanceMatrix.needsUpdate = true;
  if (fillerCapsInstanced.instanceColor) fillerCapsInstanced.instanceColor.needsUpdate = true;
  fillerCapsInstanced.computeBoundingSphere();
  root.add(fillerInstanced, fillerCapsInstanced);

  // ---------------------------------------------------------------------------
  // 6. ECO DISTRICT SOLAR CANOPY ARRAYS & INSTANCED URBAN TREES
  // ---------------------------------------------------------------------------
  const solarGroup = new THREE.Group();
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const panelGeo = track(new THREE.BoxGeometry(2.2, 0.12, 1.5));
      const panel = new THREE.Mesh(panelGeo, solarRoofMat);
      panel.position.set(-48 + col * 2.7, 1.15, 25 + row * 2.2);
      panel.rotation.x = 0.35;
      solarGroup.add(panel);
    }
  }
  root.add(solarGroup);

  const treeCoords: [number, number, number][] = [];
  for (let i = 0; i < 190; i++) {
    let tx = 0;
    let tz = 0;
    if (i < 110) {
      // Eco District park & greenbelt
      const a = seededRand(i * 5 + 2) * Math.PI * 2;
      const r = 4 + seededRand(i * 5 + 3) * 15;
      tx = -34 + Math.cos(a) * r;
      tz = 26 + Math.sin(a) * r;
    } else if (i < 155) {
      // Waterfront promenade trees
      tx = -50 + ((i - 110) / 45) * 100;
      tz = canalZ - 2.4;
    } else {
      // Living District parks
      const a = seededRand(i * 9 + 1) * Math.PI * 2;
      const r = 5 + seededRand(i * 9 + 4) * 13;
      tx = -35 + Math.cos(a) * r;
      tz = -24 + Math.sin(a) * r;
    }
    if (Math.abs(tz - canalZ) < 2.1) continue;
    if (Math.abs(tz + 12) < 2.4 || Math.abs(tz - 12) < 2.4) continue;
    if (Math.abs(tx + 20) < 2.3 || Math.abs(tx) < 2.1 || Math.abs(tx - 20) < 2.3) continue;
    let nearB = false;
    for (const b of BUILDINGS) {
      if (Math.hypot(tx - b.position[0], tz - b.position[1]) < Math.max(b.width, b.depth) * 0.72 + 1.1) {
        nearB = true;
        break;
      }
    }
    if (nearB) continue;
    const s = 0.8 + seededRand(i * 17 + 1) * 0.55;
    treeCoords.push([tx, tz, s]);
  }

  const trunkGeo = track(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 6));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2f28, roughness: 0.9 }));
  const canopyGeo = track(new THREE.DodecahedronGeometry(0.72, 0));
  const canopyMat = track(new THREE.MeshStandardMaterial({ color: 0x2c9c74, roughness: 0.75 }));

  const trunksInstanced = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopiesInstanced = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz, s] = treeCoords[i];
    _quat.identity();
    _scale.set(s, s, s);
    _vec3.set(tx, 0.45 * s + 0.14, tz);
    _mat4.compose(_vec3, _quat, _scale);
    trunksInstanced.setMatrixAt(i, _mat4);

    _vec3.set(tx, 1.18 * s + 0.14, tz);
    _scale.set(s * 1.05, s * 1.25, s * 1.05);
    _mat4.compose(_vec3, _quat, _scale);
    canopiesInstanced.setMatrixAt(i, _mat4);

    _color.setHSL(0.41 + seededRand(i * 31) * 0.06, 0.55, 0.34 + seededRand(i * 37) * 0.12);
    canopiesInstanced.setColorAt(i, _color);
  }
  trunksInstanced.instanceMatrix.needsUpdate = true;
  canopiesInstanced.instanceMatrix.needsUpdate = true;
  if (canopiesInstanced.instanceColor) canopiesInstanced.instanceColor.needsUpdate = true;
  trunksInstanced.computeBoundingSphere();
  canopiesInstanced.computeBoundingSphere();
  root.add(trunksInstanced, canopiesInstanced);

  // ---------------------------------------------------------------------------
  // 7. INSTANCED STREETLIGHTS + GLOW POOLS ALONG ALL CORRIDORS
  // ---------------------------------------------------------------------------
  const lampPositions: [number, number][] = [];
  for (let x = -48; x <= 48; x += 8) {
    lampPositions.push([x, -10.1], [x, -13.9], [x, 10.1], [x, 13.9]);
    if (x % 16 === 0) {
      lampPositions.push([x, -36.5], [x, 38.5]);
    }
  }
  for (let z = -36; z <= 36; z += 10) {
    if (Math.abs(z - canalZ) < 2.6) continue;
    lampPositions.push([-21.7, z], [-18.3, z], [18.3, z], [21.7, z]);
  }
  const poleGeo = track(new THREE.CylinderGeometry(0.05, 0.08, 1.9, 6));
  const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x2a4058, roughness: 0.35, metalness: 0.8 }));
  const bulbGeo = track(new THREE.SphereGeometry(0.17, 8, 8));
  const bulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6f8ff,
      emissive: 0x57d9ff,
      emissiveIntensity: 2.1,
    })
  );
  const poolGeo = track(new THREE.PlaneGeometry(4.6, 4.6));
  const poolMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.lightPool,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const polesInstanced = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbsInstanced = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);
  const poolsInstanced = new THREE.InstancedMesh(poolGeo, poolMat, lampPositions.length);
  const flatQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

  for (let i = 0; i < lampPositions.length; i++) {
    const [lx, lz] = lampPositions[i];
    _quat.identity();
    _scale.set(1, 1, 1);
    _vec3.set(lx, 1.15, lz);
    _mat4.compose(_vec3, _quat, _scale);
    polesInstanced.setMatrixAt(i, _mat4);
    _vec3.set(lx, 2.15, lz);
    _mat4.compose(_vec3, _quat, _scale);
    bulbsInstanced.setMatrixAt(i, _mat4);
    _vec3.set(lx, 0.31, lz);
    _mat4.compose(_vec3, flatQuat, _scale);
    poolsInstanced.setMatrixAt(i, _mat4);
  }
  polesInstanced.instanceMatrix.needsUpdate = true;
  bulbsInstanced.instanceMatrix.needsUpdate = true;
  poolsInstanced.instanceMatrix.needsUpdate = true;
  polesInstanced.computeBoundingSphere();
  bulbsInstanced.computeBoundingSphere();
  poolsInstanced.computeBoundingSphere();
  root.add(polesInstanced, bulbsInstanced, poolsInstanced);

  // ---------------------------------------------------------------------------
  // 8. ANIMATED SMART VEHICLES (INSTANCED MESH)
  // ---------------------------------------------------------------------------
  const vehicles: VehicleInstance[] = [];
  for (let rIdx = 0; rIdx < ROAD_SEGMENTS.length; rIdx++) {
    const count = rIdx < 4 ? 16 : 10;
    for (let j = 0; j < count; j++) {
      vehicles.push({
        roadIndex: rIdx,
        t: (j / count + seededRand(rIdx * 31 + j) * 0.08) % 1,
        direction: j % 2 === 0 ? 1 : -1,
        laneOffset: j % 2 === 0 ? 0.65 : -0.65,
        speedFactor: 0.82 + seededRand(rIdx * 19 + j) * 0.35,
      });
    }
  }
  const carGeo = track(new THREE.BoxGeometry(0.46, 0.24, 0.92));
  const carMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbeeff,
      emissive: 0x57d9ff,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.7,
    })
  );
  const carsInstanced = new THREE.InstancedMesh(carGeo, carMat, vehicles.length);
  carsInstanced.frustumCulled = false;
  for (let i = 0; i < vehicles.length; i++) {
    _color.setHex(i % 5 === 0 ? 0xffb454 : i % 3 === 0 ? 0x57d9ff : 0xf4f8fc);
    carsInstanced.setColorAt(i, _color);
  }
  if (carsInstanced.instanceColor) carsInstanced.instanceColor.needsUpdate = true;
  root.add(carsInstanced);

  // ---------------------------------------------------------------------------
  // 9. INFRASTRUCTURE & ENVIRONMENT OVERLAY LAYERS
  // ---------------------------------------------------------------------------
  const infraLayerGroup = new THREE.Group();
  const conduitMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x57d9ff,
      transparent: true,
      opacity: 0.65,
    })
  );
  // Power & water trunk lines connecting districts
  const trunkPaths: [number, number][][] = [
    [[-35, -24], [0, -2], [35, -24]],
    [[-34, 26], [0, -2], [34, 26]],
    [[-35, -24], [-34, 26]],
    [[35, -24], [34, 26]],
  ];
  for (const [a, b, c] of trunkPaths) {
    const pts = [
      new THREE.Vector3(a[0], 0.42, a[1]),
      new THREE.Vector3(b[0], 0.42, b[1]),
    ];
    if (c) pts.push(new THREE.Vector3(c[0], 0.42, c[1]));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = track(new THREE.TubeGeometry(curve, 24, 0.16, 6, false));
    infraLayerGroup.add(new THREE.Mesh(tubeGeo, conduitMat));
  }
  infraLayerGroup.visible = false;
  root.add(infraLayerGroup);

  const envLayerGroup = new THREE.Group();
  for (const d of DISTRICTS) {
    const auraGeo = track(new THREE.RingGeometry(d.radius * 0.45, d.radius * 0.85, 48));
    const auraColor = d.aqi <= 22 ? 0x42d6a0 : d.aqi <= 35 ? 0x57d9ff : 0xffb454;
    const auraMat = track(
      new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const aura = new THREE.Mesh(auraGeo, auraMat);
    aura.rotation.x = -Math.PI / 2;
    aura.position.set(d.center[0], 0.28, d.center[2]);
    envLayerGroup.add(aura);
  }
  envLayerGroup.visible = false;
  root.add(envLayerGroup);

  // ---------------------------------------------------------------------------
  // 10. EMERGENCY DEMO BEACON (SHOWN WHEN DEMO ALERT IS ACTIVE)
  // ---------------------------------------------------------------------------
  const emergencyGroup = new THREE.Group();
  emergencyGroup.position.set(20, 0.3, 14);
  const beaconPillarGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 22, 16, 1, true));
  const beaconPillarMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff5b67,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const beaconPillar = new THREE.Mesh(beaconPillarGeo, beaconPillarMat);
  beaconPillar.position.y = 11;
  emergencyGroup.add(beaconPillar);

  const beaconRingGeo = track(new THREE.RingGeometry(2.0, 2.6, 36));
  const beaconRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff5b67,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);
  beaconRing.rotation.x = -Math.PI / 2;
  emergencyGroup.add(beaconRing);
  emergencyGroup.visible = false;
  root.add(emergencyGroup);

  // ---------------------------------------------------------------------------
  // 11. FUTURISTIC WATERFRONT CIVIC ARENA STADIUM
  // ---------------------------------------------------------------------------
  const stadiumGroup = new THREE.Group();
  stadiumGroup.position.set(-10, 0.2, 24.5);
  const arenaBaseGeo = track(new THREE.CylinderGeometry(5.6, 6.2, 1.8, 32));
  const arenaBase = new THREE.Mesh(arenaBaseGeo, podiumMat);
  arenaBase.position.y = 0.9;
  stadiumGroup.add(arenaBase);

  const arenaWallGeo = track(new THREE.CylinderGeometry(5.2, 5.6, 1.3, 32, 1, true));
  const arenaWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x162b42,
      emissive: 0x57d9ff,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const arenaWall = new THREE.Mesh(arenaWallGeo, arenaWallMat);
  arenaWall.position.y = 2.1;
  stadiumGroup.add(arenaWall);

  const arenaRoofGeo = track(new THREE.TorusGeometry(4.8, 0.42, 12, 40));
  const arenaRoof = new THREE.Mesh(arenaRoofGeo, finMat);
  arenaRoof.rotation.x = Math.PI / 2;
  arenaRoof.position.y = 2.75;
  stadiumGroup.add(arenaRoof);

  const arenaGlowGeo = track(new THREE.TorusGeometry(4.8, 0.12, 8, 40));
  const arenaGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x57d9ff,
      emissive: 0x57d9ff,
      emissiveIntensity: 1.5,
    })
  );
  const arenaGlow = new THREE.Mesh(arenaGlowGeo, arenaGlowMat);
  arenaGlow.rotation.x = Math.PI / 2;
  arenaGlow.position.y = 3.05;
  stadiumGroup.add(arenaGlow);

  const pitchGeo = track(new THREE.CircleGeometry(3.8, 32));
  const pitchMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x174d44,
      emissive: 0x42d6a0,
      emissiveIntensity: 0.25,
      roughness: 0.85,
    })
  );
  const pitch = new THREE.Mesh(pitchGeo, pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.45;
  stadiumGroup.add(pitch);
  root.add(stadiumGroup);

  // ---------------------------------------------------------------------------
  // 12. NIGHT SKY STARFIELD, MOON & AUTONOMOUS AERIAL DRONES
  // ---------------------------------------------------------------------------
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = seededRand(i * 19 + 3) * Math.PI * 2;
    const phi = 0.15 + seededRand(i * 23 + 7) * 0.95;
    const r = 165 + seededRand(i * 29 + 1) * 25;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r + 10;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      color: 0xa9edff,
      size: 0.65,
      transparent: true,
      opacity: 0.72,
      sizeAttenuation: true,
    })
  );
  root.add(new THREE.Points(starGeo, starMat));

  const moonGeo = track(new THREE.SphereGeometry(4.2, 24, 24));
  const moonMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xdcf4ff,
      fog: false,
    })
  );
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.position.set(-68, 62, -118);
  root.add(moon);

  // 4 Autonomous Patrol Drones
  const droneGroup = new THREE.Group();
  const droneBodyGeo = track(new THREE.BoxGeometry(1.1, 0.28, 0.7));
  const droneWingGeo = track(new THREE.BoxGeometry(2.1, 0.08, 0.25));
  const droneLightGeo = track(new THREE.SphereGeometry(0.14, 8, 8));
  const droneBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b2c40, roughness: 0.3, metalness: 0.85 })
  );
  const droneLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x57d9ff,
      emissive: 0x57d9ff,
      emissiveIntensity: 1.8,
    })
  );
  const drones: { mesh: THREE.Group; radius: number; speed: number; y: number; phase: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const dg = new THREE.Group();
    dg.add(new THREE.Mesh(droneBodyGeo, droneBodyMat));
    dg.add(new THREE.Mesh(droneWingGeo, droneBodyMat));
    const beacon = new THREE.Mesh(droneLightGeo, droneLightMat);
    beacon.position.y = -0.18;
    dg.add(beacon);
    droneGroup.add(dg);
    drones.push({
      mesh: dg,
      radius: 18 + i * 11,
      speed: (i % 2 === 0 ? 1 : -1) * (0.24 - i * 0.03),
      y: 23 + i * 4.5,
      phase: i * 1.6,
    });
  }
  root.add(droneGroup);

  // ---------------------------------------------------------------------------
  // STATE SYNCHRONIZATION & ANIMATION LOOP
  // ---------------------------------------------------------------------------
  let currentMode: VisualizationMode = 'standard';
  let currentAlert = false;

  const updateState: CitySceneHandle['updateState'] = ({
    selectedBuildingId,
    hoveredBuildingId,
    selectedDistrictId,
    selectedRoadId,
    selectedInfraId,
    visualizationMode,
    trafficScenario,
    energyScenario,
    demoAlertActive,
  }) => {
    currentMode = visualizationMode;
    currentAlert = demoAlertActive;

    // 1. Update District Perimeter Rings
    for (const [id, refs] of districtRings.entries()) {
      const isSelected = selectedDistrictId === id;
      refs.ringMat.opacity = isSelected ? 0.78 : selectedDistrictId ? 0.08 : 0.18;
    }

    // 2. Update Building Materials & Highlights
    for (const entry of buildingEntries) {
      const { data, crownMat, facadeMat, ringMesh, baseEmissiveIntensity } = entry;
      const isSelected = selectedBuildingId === data.id;
      const isHovered = hoveredBuildingId === data.id;
      const inSelectedDistrict = selectedDistrictId === data.districtId;

      (ringMesh.material as THREE.MeshBasicMaterial).opacity = isSelected
        ? 0.92
        : isHovered
        ? 0.45
        : 0;

      if (visualizationMode === 'energy') {
        const isHighLoad = data.energyMW > 22 || energyScenario === 'high_demand';
        const isEco = data.districtId === 'eco' || energyScenario === 'sustainable';
        const targetHex = isEco ? 0x42d6a0 : isHighLoad ? 0xffb454 : 0x57d9ff;
        crownMat.color.setHex(targetHex);
        crownMat.emissive.setHex(targetHex);
        crownMat.emissiveIntensity = isSelected ? 1.8 : 1.25;
        facadeMat.emissiveIntensity = energyScenario === 'high_demand' ? 1.15 : 0.72;
      } else {
        const defaultHex =
          data.districtId === 'eco'
            ? 0x42d6a0
            : data.districtId === 'industrial'
            ? 0xffb454
            : 0x57d9ff;
        crownMat.color.setHex(isSelected ? 0xa9edff : defaultHex);
        crownMat.emissive.setHex(isSelected ? 0x57d9ff : defaultHex);
        crownMat.emissiveIntensity = isSelected ? 2.4 : isHovered ? 1.8 : 1.45;

        const dim =
          (selectedDistrictId && !inSelectedDistrict) || visualizationMode === 'traffic';
        facadeMat.emissiveIntensity = isSelected
          ? 1.75
          : isHovered
          ? 1.45
          : dim
          ? baseEmissiveIntensity * 0.52
          : baseEmissiveIntensity;
      }
    }

    // 3. Update Traffic Road Overlays
    const roadMetrics = getTrafficScenarioMetrics(trafficScenario, demoAlertActive);
    for (const rVis of roadVisuals) {
      const m = roadMetrics.find((item) => item.id === rVis.id);
      if (!m) continue;
      rVis.congestion = m.congestion;
      const isSelected = selectedRoadId === rVis.id && visualizationMode === 'traffic';
      const colorHex =
        m.congestion === 'clear'
          ? 0x42d6a0
          : m.congestion === 'moderate'
          ? 0xffb454
          : 0xff5b67;

      if (visualizationMode === 'traffic') {
        rVis.overlayMat.color.setHex(colorHex);
        rVis.overlayMat.opacity = isSelected ? 0.92 : 0.72;
      } else if (visualizationMode === 'infrastructure' && selectedInfraId === 'roads') {
        rVis.overlayMat.color.setHex(0x57d9ff);
        rVis.overlayMat.opacity = 0.56;
      } else {
        rVis.overlayMat.color.setHex(0x57d9ff);
        rVis.overlayMat.opacity = 0.22;
      }
    }

    // 4. Infrastructure / Environment / Emergency overlays
    infraLayerGroup.visible = visualizationMode === 'infrastructure';
    if (visualizationMode === 'infrastructure') {
      const infraColor =
        selectedInfraId === 'water'
          ? 0x57d9ff
          : selectedInfraId === 'electrical'
          ? 0xffb454
          : selectedInfraId === 'bridges'
          ? 0x42d6a0
          : 0x57d9ff;
      conduitMat.color.setHex(infraColor);
      bulbMat.emissiveIntensity = selectedInfraId === 'lighting' ? 2.6 : 1.65;
      bridgeLightMat.emissiveIntensity = selectedInfraId === 'bridges' ? 2.5 : 1.45;
    } else {
      bulbMat.emissiveIntensity = 1.65;
      bridgeLightMat.emissiveIntensity = 1.45;
    }

    envLayerGroup.visible = visualizationMode === 'environment';
    emergencyGroup.visible = demoAlertActive;
  };

  const tick = (elapsed: number, delta: number) => {
    // Animate subtle canal ripple offset
    textures.waterNormal.offset.x = (elapsed * 0.03) % 1;

    // Animate autonomous drones
    for (const d of drones) {
      const a = elapsed * d.speed + d.phase;
      const nx = Math.cos(a) * d.radius;
      const nz = Math.sin(a) * d.radius;
      d.mesh.position.set(nx, d.y + Math.sin(elapsed * 1.4 + d.phase) * 0.6, nz);
      d.mesh.rotation.y = -a + (d.speed > 0 ? 0 : Math.PI);
    }

    // Animate vehicles smoothly along road segments
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      const road = roadVisuals[v.roadIndex];
      const [p1, p2] = road.waypoints;
      const dx = p2[0] - p1[0];
      const dz = p2[1] - p1[1];
      const len = Math.hypot(dx, dz);

      const congestionMult =
        road.congestion === 'clear' ? 1.0 : road.congestion === 'moderate' ? 0.62 : 0.26;
      const unitsPerSec = (road.speedLimitKmh / 14) * congestionMult * v.speedFactor;
      v.t = (v.t + (v.direction * unitsPerSec * dt) / len + 1) % 1;

      const dirX = dx / len;
      const dirZ = dz / len;
      // Perpendicular normal for lane offset
      const perpX = -dirZ;
      const perpZ = dirX;

      const px = p1[0] + dx * v.t + perpX * v.laneOffset;
      const pz = p1[1] + dz * v.t + perpZ * v.laneOffset;
      // Elevate slightly when crossing canal bridges
      const onBridge = Math.abs(pz - canalZ) < canalWidth * 0.8 && Math.abs(dx) < 1;
      const py = onBridge ? 0.82 : 0.36;

      _vec3.set(px, py, pz);
      const yaw = Math.atan2(dx * v.direction, dz * v.direction);
      _euler.set(0, yaw, 0);
      _quat.setFromEuler(_euler);
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      carsInstanced.setMatrixAt(i, _mat4);
    }
    carsInstanced.instanceMatrix.needsUpdate = true;

    // Animate emergency beacon ring if active
    if (currentAlert) {
      const pulse = (elapsed * 1.4) % 1;
      const s = 0.8 + pulse * 2.4;
      beaconRing.scale.set(s, s, 1);
      beaconRingMat.opacity = (1 - pulse) * 0.85;
      beaconPillarMat.opacity = 0.22 + Math.sin(elapsed * 5) * 0.12;
    }

    // Subtle rotation on NEOVARA Spire beacon in standard/env mode
    if (currentMode === 'environment') {
      envLayerGroup.children.forEach((child, idx) => {
        child.rotation.z = elapsed * 0.08 * (idx % 2 === 0 ? 1 : -1);
      });
    }
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    root,
    raycastTargets,
    waterMesh,
    spireTopWorld: new THREE.Vector3(0, 39, -2),
    updateState,
    tick,
    dispose,
  };
}

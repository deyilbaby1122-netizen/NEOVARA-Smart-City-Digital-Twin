import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BUILDINGS,
  DEFAULT_CAMERA,
  DISTRICTS,
  PRESENTATION_SCENES,
  ROAD_SEGMENTS,
} from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';
import { buildNeovaraCity, type CitySceneHandle } from '../../three/cityBuilder';
import { createProceduralTextures } from '../../three/proceduralTextures';
import { playTone } from '../../utils/sound';
import { WebGLFallback } from './WebGLFallback';

interface HoverInfo {
  label: string;
  sublabel: string;
  x: number;
  y: number;
}

export function CityViewport() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cityHandleRef = useRef<CitySceneHandle | null>(null);
  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(...DEFAULT_CAMERA.position),
    target: new THREE.Vector3(...DEFAULT_CAMERA.target),
    active: false,
  });

  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  const webglAvailable = useCityStore((s) => s.webglAvailable);
  const setWebglAvailable = useCityStore((s) => s.setWebglAvailable);

  const selectedBuildingId = useCityStore((s) => s.selectedBuildingId);
  const hoveredBuildingId = useCityStore((s) => s.hoveredBuildingId);
  const selectedDistrictId = useCityStore((s) => s.selectedDistrictId);
  const selectedRoadId = useCityStore((s) => s.selectedRoadId);
  const selectedInfraId = useCityStore((s) => s.selectedInfraId);
  const visualizationMode = useCityStore((s) => s.visualizationMode);
  const trafficScenario = useCityStore((s) => s.trafficScenario);
  const energyScenario = useCityStore((s) => s.energyScenario);
  const demoAlertActive = useCityStore((s) => s.demoAlertActive);
  const presentationMode = useCityStore((s) => s.presentationMode);
  const presentationSceneIndex = useCityStore((s) => s.presentationSceneIndex);
  const cameraResetCounter = useCityStore((s) => s.cameraResetCounter);
  const introComplete = useCityStore((s) => s.introComplete);

  // Sync Three.js scene visual state without tearing down WebGL
  useEffect(() => {
    cityHandleRef.current?.updateState({
      selectedBuildingId,
      hoveredBuildingId,
      selectedDistrictId,
      selectedRoadId,
      selectedInfraId,
      visualizationMode,
      trafficScenario,
      energyScenario,
      demoAlertActive,
    });
  }, [
    selectedBuildingId,
    hoveredBuildingId,
    selectedDistrictId,
    selectedRoadId,
    selectedInfraId,
    visualizationMode,
    trafficScenario,
    energyScenario,
    demoAlertActive,
  ]);

  // Smoothly schedule camera flights on state changes
  useEffect(() => {
    if (presentationMode) {
      const scene = PRESENTATION_SCENES[presentationSceneIndex] ?? PRESENTATION_SCENES[0];
      cameraGoalRef.current.pos.set(...scene.cameraPosition);
      cameraGoalRef.current.target.set(...scene.cameraTarget);
      cameraGoalRef.current.active = true;
      return;
    }

    if (selectedBuildingId) {
      const b = BUILDINGS.find((item) => item.id === selectedBuildingId);
      if (b) {
        const offset = Math.max(14, b.height * 0.72);
        cameraGoalRef.current.pos.set(
          b.position[0] + offset,
          Math.max(10, b.height * 0.65),
          b.position[1] + offset
        );
        cameraGoalRef.current.target.set(
          b.position[0],
          Math.min(b.height * 0.45, 10),
          b.position[1]
        );
        cameraGoalRef.current.active = true;
        return;
      }
    }

    if (selectedDistrictId) {
      const d = DISTRICTS.find((item) => item.id === selectedDistrictId);
      if (d) {
        cameraGoalRef.current.pos.set(...d.cameraPosition);
        cameraGoalRef.current.target.set(...d.cameraTarget);
        cameraGoalRef.current.active = true;
      }
    }
  }, [selectedBuildingId, selectedDistrictId, presentationMode, presentationSceneIndex]);

  useEffect(() => {
    if (cameraResetCounter > 0) {
      cameraGoalRef.current.pos.set(...DEFAULT_CAMERA.position);
      cameraGoalRef.current.target.set(...DEFAULT_CAMERA.target);
      cameraGoalRef.current.active = true;
    }
  }, [cameraResetCounter]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect WebGL & Software GL
    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        setWebglAvailable(false);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setWebglAvailable(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglAvailable(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.44;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglAvailable(false);
    };
    const onContextRestored = () => {
      setWebglAvailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b12);
    scene.fog = new THREE.FogExp2(0x070b12, 0.0031);

    // Studio IBL environment map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 420);
    camera.position.set(...DEFAULT_CAMERA.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...DEFAULT_CAMERA.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.045;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.85;
    controls.panSpeed = 0.78;
    controls.minDistance = 16;
    controls.maxDistance = 165;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.screenSpacePanning = false;
    controls.autoRotate = false;
    controls.update();

    const cancelFlight = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelFlight);

    // Enhanced Multi-Point Urban Illumination Rig
    const hemiLight = new THREE.HemisphereLight(0xbbe2ff, 0x18283e, 1.5);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0da, 1.9);
    keyLight.position.set(58, 86, 48);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 220;
      const d = 75;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6de0ff, 1.6);
    rimLight.position.set(-64, 44, -58);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x94beff, 0.95);
    fillLight.position.set(-40, 32, 68);
    scene.add(fillLight);

    // Atmospheric urban district glow bounce pools
    const centralGlow = new THREE.PointLight(0x57d9ff, 62, 105, 1.35);
    centralGlow.position.set(0, 24, -2);
    scene.add(centralGlow);

    const ecoGlow = new THREE.PointLight(0x42d6a0, 36, 78, 1.35);
    ecoGlow.position.set(-24, 15, 24);
    scene.add(ecoGlow);

    const innovationGlow = new THREE.PointLight(0x7be0ff, 40, 82, 1.35);
    innovationGlow.position.set(34, 18, -22);
    scene.add(innovationGlow);

    const livingGlow = new THREE.PointLight(0xffcfa0, 32, 76, 1.35);
    livingGlow.position.set(-32, 16, -22);
    scene.add(livingGlow);

    // Procedural Textures & City
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const city = buildNeovaraCity(textures, isSoftwareGl);
    scene.add(city.root);
    cityHandleRef.current = city;

    // Initial state sync
    const initS = useCityStore.getState();
    city.updateState({
      selectedBuildingId: initS.selectedBuildingId,
      hoveredBuildingId: initS.hoveredBuildingId,
      selectedDistrictId: initS.selectedDistrictId,
      selectedRoadId: initS.selectedRoadId,
      selectedInfraId: initS.selectedInfraId,
      visualizationMode: initS.visualizationMode,
      trafficScenario: initS.trafficScenario,
      energyScenario: initS.energyScenario,
      demoAlertActive: initS.demoAlertActive,
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting on dedicated layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const getHit = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(city.raycastTargets, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      const store = useCityStore.getState();
      if (store.presentationMode || !store.introComplete) {
        if (hoverInfo) setHoverInfo(null);
        return;
      }

      const hit = getHit(e.clientX, e.clientY);
      if (hit?.userData.buildingId) {
        const b = BUILDINGS.find((item) => item.id === hit.userData.buildingId);
        if (b) {
          renderer.domElement.style.cursor = 'pointer';
          if (store.hoveredBuildingId !== b.id) {
            store.setHoveredBuilding(b.id);
          }
          setHoverInfo({
            label: b.name,
            sublabel: `${b.category} · ${b.energyMW} MW`,
            x: e.clientX,
            y: e.clientY,
          });
          return;
        }
      }
      if (hit?.userData.roadId && store.visualizationMode === 'traffic') {
        const r = ROAD_SEGMENTS.find((item) => item.id === hit.userData.roadId);
        if (r) {
          renderer.domElement.style.cursor = 'pointer';
          setHoverInfo({
            label: r.name,
            sublabel: `${r.corridor} · ${r.lanes} Lanes`,
            x: e.clientX,
            y: e.clientY,
          });
          return;
        }
      }

      renderer.domElement.style.cursor = 'grab';
      if (store.hoveredBuildingId !== null) {
        store.setHoveredBuilding(null);
      }
      setHoverInfo(null);
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return;

      const store = useCityStore.getState();
      if (store.presentationMode || !store.introComplete) return;

      const hit = getHit(e.clientX, e.clientY);
      if (hit?.userData.buildingId) {
        store.selectBuilding(hit.userData.buildingId);
        playTone(store.soundEnabled, 'select');
      } else if (hit?.userData.roadId && store.visualizationMode === 'traffic') {
        store.selectRoad(hit.userData.roadId);
        playTone(store.soundEnabled, 'select');
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for responsive layout changes
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      const store = useCityStore.getState();
      if (!store.introComplete) {
        const angle = elapsed * 0.14;
        camera.position.x = Math.cos(angle) * 96;
        camera.position.z = Math.sin(angle) * 96;
        camera.position.y = 52;
        controls.target.set(0, 6, 0);
      } else if (cameraGoalRef.current.active) {
        const lambda = isSoftwareGl ? 6 : 3.6;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraGoalRef.current.pos.x,
          lambda,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraGoalRef.current.pos.y,
          lambda,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraGoalRef.current.pos.z,
          lambda,
          delta
        );

        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          cameraGoalRef.current.target.x,
          lambda,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          cameraGoalRef.current.target.y,
          lambda,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          cameraGoalRef.current.target.z,
          lambda,
          delta
        );

        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.2 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.18
        ) {
          cameraGoalRef.current.active = false;
        }
      } else if (
        store.presentationMode &&
        (store.presentationSceneIndex === 0 || store.presentationSceneIndex === 5)
      ) {
        controls.autoRotate = !isSoftwareGl;
        controls.autoRotateSpeed = 0.45;
      } else {
        controls.autoRotate = false;
      }

      controls.update();
      city.tick(elapsed, delta);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelFlight);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      city.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      cityHandleRef.current = null;
    };
  }, [setWebglAvailable]);

  if (!webglAvailable) {
    return <WebGLFallback />;
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070B12]">
      <div
        ref={mountRef}
        className="h-full w-full"
        aria-label="NEOVARA 3D Smart City Viewport"
      />

      {hoverInfo && introComplete && !presentationMode && (
        <div
          className="pointer-events-none fixed z-30 rounded-lg border border-[#57D9FF]/35 bg-[#0B1421]/95 px-3 py-1.5 shadow-lg"
          style={{
            left: Math.min(hoverInfo.x + 14, window.innerWidth - 220),
            top: Math.max(hoverInfo.y - 48, 68),
          }}
        >
          <p className="text-xs font-semibold text-[#F4F8FC] whitespace-nowrap">
            {hoverInfo.label}
          </p>
          <p className="text-[11px] font-mono-tabular text-[#57D9FF] whitespace-nowrap">
            {hoverInfo.sublabel}
          </p>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ShowSeatState } from '../core/types';

interface Theatre3DPreviewProps {
  movieTitle: string;
  seats: ShowSeatState[];
  selectedCodes: string[];
}

type CameraPreset = 'overview' | 'silver' | 'gold' | 'vip';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  overview: { pos: [0, 9.5, 13.5], target: [0, 2.2, -5.5], label: 'Auditorium Overview' },
  silver: { pos: [0, 2.3, 1.5], target: [0, 3.2, -9], label: 'Silver (Front)' },
  gold: { pos: [0, 4.1, 6.2], target: [0, 3.4, -9], label: 'Gold (Sweet Spot)' },
  vip: { pos: [0, 6.6, 12.2], target: [0, 3.5, -9], label: 'VIP Recliner' },
};

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const Theatre3DPreview: React.FC<Theatre3DPreviewProps> = ({
  movieTitle,
  seats,
  selectedCodes,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [preset, setPreset] = useState<CameraPreset>('overview');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const seatMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const seatsRef = useRef<ShowSeatState[]>(seats);
  const selectedRef = useRef<string[]>(selectedCodes);

  seatsRef.current = seats;
  selectedRef.current = selectedCodes;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL cleanly without touching userAgent
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B0C10');
    scene.fog = new THREE.Fog('#0B0C10', 18, 42);

    // Studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.overview.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 4;
    controls.maxDistance = 24;
    controls.update();
    controlsRef.current = controls;

    // Warm/cool auditorium lighting
    const hemi = new THREE.HemisphereLight('#60A5FA', '#18181F', 0.85);
    scene.add(hemi);

    const screenLight = new THREE.DirectionalLight('#93C5FD', 1.4);
    screenLight.position.set(0, 5, -9);
    scene.add(screenLight);

    const warmAisle = new THREE.PointLight('#F5C518', 1.2, 22);
    warmAisle.position.set(0, 4.5, 4);
    scene.add(warmAisle);

    // Floor + acoustic side walls
    const floorGeo = new THREE.PlaneGeometry(24, 28);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#14141B', roughness: 0.85, metalness: 0.1 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 2);
    scene.add(floor);

    const wallGeo = new THREE.BoxGeometry(0.4, 9, 28);
    const wallMat = new THREE.MeshStandardMaterial({ color: '#181822', roughness: 0.9, metalness: 0.05 });
    const leftWall = new THREE.Mesh(wallGeo, wallMat);
    leftWall.position.set(-10.5, 4.5, 2);
    const rightWall = new THREE.Mesh(wallGeo, wallMat);
    rightWall.position.set(10.5, 4.5, 2);
    scene.add(leftWall, rightWall);

    // Curved Cinema Screen with procedural CanvasTexture
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 1024;
    screenCanvas.height = 512;
    const ctx = screenCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(512, 240, 40, 512, 256, 560);
      grad.addColorStop(0, '#38BDF8');
      grad.addColorStop(0.55, '#1D4ED8');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      // CylinderGeometry viewed from the inside (BackSide) reverses U horizontally; mirror text draw so it reads left-to-right
      ctx.save();
      ctx.translate(1024, 0);
      ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(movieTitle.toUpperCase().slice(0, 26), 512, 238);
      ctx.fillStyle = '#F5C518';
      ctx.font = '600 26px sans-serif';
      ctx.fillText('CINEVORA 360 · IMAX LASER SCREEN', 512, 298);
      ctx.restore();
    }
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const screenGeo = new THREE.CylinderGeometry(16, 16, 6.2, 32, 1, true, Math.PI * 0.82, Math.PI * 0.36);
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: '#38BDF8',
      emissiveIntensity: 0.32,
      roughness: 0.35,
      side: THREE.BackSide,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 3.8, 6.2);
    scene.add(screenMesh);

    // Tiered seat rows using InstancedMesh
    const seatGeo = new THREE.BoxGeometry(0.68, 0.72, 0.62);
    const seatMat = new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.15 });
    const count = Math.max(1, seatsRef.current.length);
    const instanced = new THREE.InstancedMesh(seatGeo, seatMat, count);
    instanced.frustumCulled = false;

    const rowLetters = Array.from(new Set(seatsRef.current.map((s) => s.row)));
    const rowStepGeo = new THREE.BoxGeometry(15.6, 0.25, 0.95);
    const rowStepMat = new THREE.MeshStandardMaterial({ color: '#1E1E28', roughness: 0.8 });
    const aisleLightGeo = new THREE.BoxGeometry(0.14, 0.04, 0.9);
    const aisleLightMat = new THREE.MeshStandardMaterial({
      color: '#F5C518',
      emissive: '#F5C518',
      emissiveIntensity: 0.8,
    });

    rowLetters.forEach((_row, rIdx) => {
      const y = 0.2 + rIdx * 0.32;
      const z = -2.2 + rIdx * 0.95;
      const step = new THREE.Mesh(rowStepGeo, rowStepMat);
      step.position.set(0, y - 0.15, z);
      scene.add(step);

      const glowL = new THREE.Mesh(aisleLightGeo, aisleLightMat);
      glowL.position.set(-0.75, y, z);
      const glowR = new THREE.Mesh(aisleLightGeo, aisleLightMat);
      glowR.position.set(0.75, y, z);
      scene.add(glowL, glowR);
    });

    seatsRef.current.forEach((seat, idx) => {
      const rIdx = rowLetters.indexOf(seat.row);
      const seatsInRow = seatsRef.current.filter((s) => s.row === seat.row).length;
      const half = seatsInRow / 2;
      const offsetFromCenter = seat.number <= half ? seat.number - half - 0.95 : seat.number - half + 0.05;
      const x = offsetFromCenter * 0.92;
      const y = 0.55 + rIdx * 0.32;
      const z = -2.2 + rIdx * 0.95;

      _dummy.position.set(x, y, z);
      _dummy.scale.set(1, seat.isVip ? 1.25 : 1, seat.isVip ? 1.2 : 1);
      _dummy.updateMatrix();
      instanced.setMatrixAt(idx, _dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
    instanced.computeBoundingSphere();
    scene.add(instanced);
    seatMeshRef.current = instanced;

    // On-demand render scheduler paced with afterDraw on software WebGL
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 60);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    const applySeatColors = () => {
      const selSet = new Set(selectedRef.current);
      seatsRef.current.forEach((seat, idx) => {
        if (selSet.has(seat.code)) {
          _color.set('#22C55E');
        } else if (seat.status === 'booked') {
          _color.set('#3F3F46');
        } else if (seat.status === 'locked') {
          _color.set('#F97316');
        } else if (seat.isVip) {
          _color.set('#F5C518');
        } else {
          _color.set('#166534');
        }
        instanced.setColorAt(idx, _color);
      });
      if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
      requestRender();
    };
    applySeatColors();

    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      wallGeo.dispose();
      wallMat.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      screenTex.dispose();
      seatGeo.dispose();
      seatMat.dispose();
      rowStepGeo.dispose();
      rowStepMat.dispose();
      aisleLightGeo.dispose();
      aisleLightMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [movieTitle]);

  // Update colors cleanly whenever user toggles seats without rebuilding WebGL context
  useEffect(() => {
    const instanced = seatMeshRef.current;
    if (!instanced) return;
    const selSet = new Set(selectedCodes);
    seats.forEach((seat, idx) => {
      if (selSet.has(seat.code)) _color.set('#22C55E');
      else if (seat.status === 'booked') _color.set('#3F3F46');
      else if (seat.status === 'locked') _color.set('#F97316');
      else if (seat.isVip) _color.set('#F5C518');
      else _color.set('#166534');
      instanced.setColorAt(idx, _color);
    });
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    requestRenderRef.current?.();
  }, [seats, selectedCodes]);

  const applyCameraPreset = (key: CameraPreset) => {
    setPreset(key);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const cfg = CAMERA_PRESETS[key];
    cam.position.set(...cfg.pos);
    ctrl.target.set(...cfg.target);
    ctrl.update();
    requestRenderRef.current?.();
  };

  if (webglUnavailable) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#14141A] p-8 text-center text-xs text-white/65">
        3D Auditorium Preview is unavailable in this browser context. Use the interactive 2D layout below.
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#0B0C10]">
      <div
        ref={mountRef}
        data-testid="theatre-3d-canvas"
        className="h-[340px] w-full sm:h-[400px]"
      />
      {/* Solid dark bottom dock (no backdrop-filter over WebGL canvas) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#14141A] px-4 py-2.5">
        <span className="text-xs text-white/65">
          Drag to orbit · Scroll to zoom · Live seat view preview
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => applyCameraPreset(key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                preset === key
                  ? 'bg-[#E50914] text-white'
                  : 'bg-[#24242C] text-white/75 hover:text-white'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

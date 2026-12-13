import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import * as THREE from 'three';
import {
  BlackHoleCameraPreset,
  BlackHoleParams,
  BlackHoleTelemetry,
  QualityMode,
} from '../../domain/experiments';
import { CosmicAudioEngine } from './cosmicAudio';
import {
  GARGANTUA_FRAGMENT_SHADER,
  GARGANTUA_VERTEX_SHADER,
} from './gargantuaShader';

export interface BlackHoleCanvasHandle {
  launchBurst: () => void;
  spawnBinary: () => void;
  triggerJetPulse: () => void;
  resetSimulation: () => void;
  setCameraPreset: (preset: BlackHoleCameraPreset) => void;
  setCameraAngles: (yaw: number, pitch: number) => void;
  toggleAudio: (enabled: boolean) => boolean;
  captureScreenshot: () => string | null;
  getCanvas: () => HTMLCanvasElement | null;
}

interface Props {
  params: BlackHoleParams;
  qualityMode: QualityMode;
  isPaused: boolean;
  lockTouchScroll?: boolean;
  onTelemetry: (t: BlackHoleTelemetry) => void;
  onUserInteract: () => void;
  onZoomChange?: (nextZoom: number) => void;
}

interface Star3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  r: number;
  g: number;
  b: number;
  isDebris: boolean;
  life: number;
  trail: Float32Array; // ring/shift buffer of MAX_TRAIL * 3 floats
  trailLen: number;
}

const MAX_STARS = 110;
const MAX_TRAIL = 30;
const FOV_DEG = 46;
const FOV_RAD = (FOV_DEG * Math.PI) / 180;
const FOV_SCALE = Math.tan(FOV_RAD * 0.5);

// Reusable pre-allocated vectors (zero per-frame GC inside render loop)
const _camPos = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _rayDir = new THREE.Vector3();
const _spawnPos = new THREE.Vector3();
const _tangent = new THREE.Vector3();

const STAR_PALETTE: Array<[number, number, number]> = [
  [1.0, 0.96, 0.88], // Incandescent white-gold
  [1.0, 0.78, 0.36], // Solar amber
  [0.68, 0.88, 1.0], // Blue supergiant
  [1.0, 0.62, 0.28], // Orange giant
];

const STAR_POINT_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(2.0, -mvPos.z);
    gl_PointSize = clamp((aSize * 155.0 * uPixelRatio) / dist, 2.5, 26.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STAR_POINT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float d = length(p);
    if (d > 1.0) discard;
    // Pinpoint incandescent core + subtle 4-point Hubble optical diffraction spikes
    float core = exp(-d * d * 18.0);
    float spikeX = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 3.8);
    float spikeY = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 3.8);
    float spikes = (spikeX + spikeY) * 0.36;
    float halo = exp(-d * 4.5) * 0.42;
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), clamp(core * 0.9 + spikes * 0.4, 0.0, 1.0));
    float alpha = clamp(core + halo + spikes, 0.0, 1.0);
    gl_FragColor = vec4(col * (core * 1.9 + halo + spikes * 1.1), alpha);
  }
`;

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const BlackHoleCanvas = forwardRef<BlackHoleCanvasHandle, Props>(
  (
    {
      params,
      qualityMode,
      isPaused,
      lockTouchScroll = true,
      onTelemetry,
      onUserInteract,
      onZoomChange,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const canvasElRef = useRef<HTMLCanvasElement | null>(null);
    const audioRef = useRef<CosmicAudioEngine | null>(null);
    const renderNowRef = useRef<(() => void) | null>(null);

    const paramsRef = useRef<BlackHoleParams>(params);
    const qualityRef = useRef<QualityMode>(qualityMode);
    const pausedRef = useRef<boolean>(isPaused);
    const lockTouchRef = useRef<boolean>(lockTouchScroll);
    const onTelemetryRef = useRef(onTelemetry);
    const onUserInteractRef = useRef(onUserInteract);
    const onZoomChangeRef = useRef(onZoomChange);

    paramsRef.current = params;
    qualityRef.current = qualityMode;
    pausedRef.current = isPaused;
    lockTouchRef.current = lockTouchScroll;
    onTelemetryRef.current = onTelemetry;
    onUserInteractRef.current = onUserInteract;
    onZoomChangeRef.current = onZoomChange;

    useEffect(() => {
      audioRef.current?.setPaused(isPaused);
    }, [isPaused]);

    // 3D simulation & orbital camera state held strictly in ref (zero React re-renders per frame)
    const simRef = useRef({
      stars: [] as Star3D[],
      consumedCount: 0,
      jetPulse: 0,
      flashIntensity: 0,
      flashDir: new THREE.Vector3(1, 0, 0),
      yaw: 0.38,
      pitch: 0.16,
      targetYaw: 0.38,
      targetPitch: 0.16,
      distance: 18.8,
      resolvedQuality: 'desktop' as 'mobile' | 'desktop',
      isDragging: false,
      pointerCoords: null as { x: number; y: number } | null,
      width: 960,
      height: 600,
    });

    const addStar = (
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      size: number,
      color: [number, number, number],
      isDebris = false
    ) => {
      const st = simRef.current;
      const trail = new Float32Array(MAX_TRAIL * 3);
      trail[0] = x;
      trail[1] = y;
      trail[2] = z;
      st.stars.push({
        x,
        y,
        z,
        vx,
        vy,
        vz,
        size,
        r: color[0],
        g: color[1],
        b: color[2],
        isDebris,
        life: 1.0,
        trail,
        trailLen: 1,
      });
      if (st.stars.length > MAX_STARS) {
        st.stars.splice(0, st.stars.length - MAX_STARS);
      }
    };

    const spawnOrbitingCluster = (
      cx: number,
      cy: number,
      cz: number,
      vx: number,
      vy: number,
      vz: number,
      count: number,
      spread = 0.45
    ) => {
      for (let i = 0; i < count; i++) {
        const pal = STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)];
        const s = count > 1 ? spread : 0;
        const vs = count > 1 ? 0.18 : 0;
        addStar(
          cx + (Math.random() - 0.5) * s,
          cy + (Math.random() - 0.5) * s * 0.6,
          cz + (Math.random() - 0.5) * s,
          vx + (Math.random() - 0.5) * vs,
          vy + (Math.random() - 0.5) * vs * 0.5,
          vz + (Math.random() - 0.5) * vs,
          0.95 + Math.random() * 0.95,
          pal,
          false
        );
      }
    };

    const launchBurstInternal = () => {
      const angle = Math.random() * Math.PI * 2;
      const r = 5.6 + Math.random() * 2.8;
      const elev = (Math.random() - 0.5) * 2.4;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const speed = Math.sqrt((18.0 * paramsRef.current.gravity) / r) * 0.92;
      const vx = -Math.sin(angle) * speed - Math.cos(angle) * 0.32;
      const vz = Math.cos(angle) * speed - Math.sin(angle) * 0.32;
      const vy = -elev * 0.12;
      spawnOrbitingCluster(x, elev, z, vx, vy, vz, 12, 0.72);
      audioRef.current?.playLaunchWhoosh(0.8);
    };

    const spawnBinaryInternal = () => {
      const r = 6.8;
      const speed = Math.sqrt((18.0 * paramsRef.current.gravity) / r) * 0.96;
      spawnOrbitingCluster(r, 0.75, 0.5, -0.22, -0.07, speed, 7, 0.45);
      spawnOrbitingCluster(-r, -0.75, -0.5, 0.22, 0.07, -speed, 7, 0.45);
      audioRef.current?.playLaunchWhoosh(0.65);
    };

    const triggerJetPulseInternal = () => {
      simRef.current.jetPulse = 1.25;
      audioRef.current?.playJetSurge();
    };

    const setCameraPresetInternal = (preset: BlackHoleCameraPreset) => {
      const st = simRef.current;
      audioRef.current?.playUiTick();
      if (preset === 'equatorial') {
        st.targetPitch = 0.14;
        onZoomChangeRef.current?.(1.05);
      } else if (preset === 'polar') {
        st.targetPitch = 1.05;
        onZoomChangeRef.current?.(0.88);
      } else if (preset === 'horizon') {
        st.targetPitch = 0.09;
        onZoomChangeRef.current?.(1.62);
      }
    };

    const setCameraAnglesInternal = (yaw: number, pitch: number) => {
      simRef.current.targetYaw = yaw;
      simRef.current.targetPitch = Math.max(-1.28, Math.min(1.28, pitch));
    };

    const resetSimulationInternal = () => {
      const st = simRef.current;
      st.stars = [];
      st.consumedCount = 0;
      st.jetPulse = 0;
      st.flashIntensity = 0;
      st.targetYaw = 0.35;
      st.targetPitch = 0.19;
      spawnBinaryInternal();
    };

    useImperativeHandle(ref, () => ({
      launchBurst: launchBurstInternal,
      spawnBinary: spawnBinaryInternal,
      triggerJetPulse: triggerJetPulseInternal,
      resetSimulation: resetSimulationInternal,
      setCameraPreset: setCameraPresetInternal,
      setCameraAngles: setCameraAnglesInternal,
      toggleAudio: (enabled: boolean) => {
        if (!audioRef.current) {
          audioRef.current = new CosmicAudioEngine();
        }
        return audioRef.current.setEnabled(enabled);
      },
      captureScreenshot: () => {
        renderNowRef.current?.();
        const c = canvasElRef.current;
        if (!c) return null;
        try {
          return c.toDataURL('image/png');
        } catch {
          return null;
        }
      },
      getCanvas: () => canvasElRef.current,
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const st = simRef.current;
      const isNarrow = window.innerWidth < 768;
      st.resolvedQuality =
        isSoftwareGl || qualityRef.current === 'mobile'
          ? 'mobile'
          : qualityRef.current === 'desktop'
            ? 'desktop'
            : isNarrow
              ? 'mobile'
              : 'desktop';

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: false, // Full-screen procedural raymarcher is naturally anti-aliased
          powerPreference: 'high-performance',
          alpha: false,
        });
      } catch {
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.autoClear = false;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.setAttribute(
        'aria-label',
        'Gargantua 3D Relativistic Black Hole Simulation'
      );
      canvasElRef.current = canvas;
      container.innerHTML = '';
      container.appendChild(canvas);

      // ------------------------------------------------------------------
      // PASS 1: Full-Screen General-Relativity Raymarched Gargantua Shader
      // ------------------------------------------------------------------
      const bgScene = new THREE.Scene();
      const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const shaderUniforms = {
        uResolution: { value: new THREE.Vector2(960, 600) },
        uTime: { value: 0 },
        uCamPos: { value: new THREE.Vector3(0, 1.8, 10) },
        uCamRight: { value: new THREE.Vector3(1, 0, 0) },
        uCamUp: { value: new THREE.Vector3(0, 1, 0) },
        uCamForward: { value: new THREE.Vector3(0, 0, -1) },
        uFovScale: { value: FOV_SCALE },
        uGravity: { value: paramsRef.current.gravity },
        uSpin: { value: paramsRef.current.spin },
        uDiskDensity: { value: paramsRef.current.diskDensity },
        uLensing: { value: paramsRef.current.lensing },
        uShowJets: { value: paramsRef.current.showJets ? 1 : 0 },
        uJetPulse: { value: 0 },
        uShowGrid: { value: paramsRef.current.showGrid ? 1 : 0 },
        uQuality: { value: st.resolvedQuality === 'desktop' ? 1 : 0 },
        uFlashIntensity: { value: 0 },
        uFlashDir: { value: new THREE.Vector3(1, 0, 0) },
      };

      const bgGeo = new THREE.PlaneGeometry(2, 2);
      const bgMat = new THREE.ShaderMaterial({
        vertexShader: GARGANTUA_VERTEX_SHADER,
        fragmentShader: GARGANTUA_FRAGMENT_SHADER,
        uniforms: shaderUniforms,
        depthTest: false,
        depthWrite: false,
      });
      const bgQuad = new THREE.Mesh(bgGeo, bgMat);
      bgScene.add(bgQuad);

      // ------------------------------------------------------------------
      // PASS 2: 3D Orbiting Stars, Tidal Plasma Trails & Depth Occluder
      // ------------------------------------------------------------------
      const fxScene = new THREE.Scene();
      const perspCam = new THREE.PerspectiveCamera(FOV_DEG, 16 / 9, 0.1, 120);

      // Invisible depth-only sphere matching the black hole Event Horizon shadow
      // so 3D stars smoothly disappear BEHIND the black hole from any 360° orbit angle!
      const occluderGeo = new THREE.SphereGeometry(1, 24, 24);
      const occluderMat = new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: true,
      });
      const occluderMesh = new THREE.Mesh(occluderGeo, occluderMat);
      fxScene.add(occluderMesh);

      // Dynamic 3D star points buffer
      const starPositions = new Float32Array(MAX_STARS * 3);
      const starSizes = new Float32Array(MAX_STARS);
      const starColors = new Float32Array(MAX_STARS * 3);
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
      starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
      starGeo.setDrawRange(0, 0);

      const starMat = new THREE.ShaderMaterial({
        vertexShader: STAR_POINT_VERTEX,
        fragmentShader: STAR_POINT_FRAGMENT,
        uniforms: { uPixelRatio: { value: 1 } },
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const starPoints = new THREE.Points(starGeo, starMat);
      starPoints.frustumCulled = false;
      fxScene.add(starPoints);

      // Dynamic 3D luminous orbital ribbon trails
      const maxTrailVerts = MAX_STARS * (MAX_TRAIL - 1) * 2;
      const trailPositions = new Float32Array(maxTrailVerts * 3);
      const trailColors = new Float32Array(maxTrailVerts * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
      trailGeo.setDrawRange(0, 0);

      const trailMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const trailLines = new THREE.LineSegments(trailGeo, trailMat);
      trailLines.frustumCulled = false;
      fxScene.add(trailLines);

      let lastAppliedW = 0;
      let lastAppliedH = 0;
      let lastAppliedDpr = 0;

      const applyResolution = () => {
        if (disposed) return;
        const rect = container.getBoundingClientRect();
        const w = Math.max(240, Math.floor(rect.width));
        const h = Math.max(240, Math.floor(rect.height));

        const maxDpr = isSoftwareGl
          ? 0.85
          : st.resolvedQuality === 'desktop'
            ? 1.5
            : 1.0;
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

        if (w === lastAppliedW && h === lastAppliedH && dpr === lastAppliedDpr) {
          return;
        }
        lastAppliedW = w;
        lastAppliedH = h;
        lastAppliedDpr = dpr;
        st.width = w;
        st.height = h;

        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);

        const drawW = Math.floor(w * dpr);
        const drawH = Math.floor(h * dpr);
        shaderUniforms.uResolution.value.set(drawW, drawH);
        starMat.uniforms.uPixelRatio.value = dpr;

        perspCam.aspect = w / h;
        perspCam.updateProjectionMatrix();
      };

      let disposed = false;
      let resizeRafId = 0;

      applyResolution();
      if (st.stars.length === 0) {
        spawnBinaryInternal();
      }

      if (!isSoftwareGl) {
        renderer.compile(bgScene, orthoCam);
        renderer.compile(fxScene, perspCam);
      }

      // Defer ResizeObserver resolution work to the next animation frame so
      // browser layout passes never throw "ResizeObserver loop completed with undelivered notifications".
      const resizeObserver = new ResizeObserver(() => {
        if (resizeRafId) return;
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = 0;
          applyResolution();
        });
      });
      resizeObserver.observe(container);

      // ------------------------------------------------------------------
      // 3D Orbit Camera & Tap-to-Sling 3D Star Pointer Controls
      // ------------------------------------------------------------------
      const activePointers = new Map<number, { x: number; y: number }>();
      let dragPointerId: number | null = null;
      let pointerDownPt: { x: number; y: number } | null = null;
      let lastDragPt: { x: number; y: number } | null = null;
      let totalDragDist = 0;
      let pinchStartDist: number | null = null;
      let pinchStartZoom = 1;

      const getLocalPoint = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };

      const getPinchDistance = () => {
        if (activePointers.size < 2) return 0;
        const pts = Array.from(activePointers.values());
        return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      };

      const launchStarFromScreenTap = (sx: number, sy: number) => {
        const ndcX = (sx / st.width) * 2 - 1;
        const ndcY = -(sy / st.height) * 2 + 1;
        const aspect = st.width / st.height;

        _rayDir
          .copy(_camForward)
          .addScaledVector(_camRight, ndcX * aspect * FOV_SCALE)
          .addScaledVector(_camUp, ndcY * FOV_SCALE)
          .normalize();

        // Intersect ray with plane passing through origin perpendicular to camera forward
        const denom = _rayDir.dot(_camForward);
        const t = Math.max(2.5, Math.min(18, -_camPos.dot(_camForward) / Math.max(0.1, denom)));
        _spawnPos.copy(_camPos).addScaledVector(_rayDir, t);

        const dist = _spawnPos.length();
        const minR = (0.88 + 0.16 * paramsRef.current.gravity) * 2.65;
        if (dist < minR) {
          _spawnPos.normalize().multiplyScalar(minR);
        }

        // Tangential orbital velocity in 3D tilted slightly into equatorial plane
        _tangent.crossVectors(_worldUp, _spawnPos);
        if (_tangent.lengthSq() < 0.01) {
          _tangent.set(1, 0, 0);
        } else {
          _tangent.normalize();
        }
        const orbitalR = Math.max(3.2, _spawnPos.length());
        const speed = Math.sqrt((18.0 * paramsRef.current.gravity) / orbitalR) * 0.94;
        _tangent.multiplyScalar(speed);

        spawnOrbitingCluster(
          _spawnPos.x,
          _spawnPos.y,
          _spawnPos.z,
          _tangent.x,
          _tangent.y - _spawnPos.y * 0.08,
          _tangent.z,
          7,
          0.35
        );
        audioRef.current?.playLaunchWhoosh(0.65);
      };

      const handlePointerDown = (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (lockTouchRef.current || e.pointerType === 'mouse') {
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture errors
          }
        }
        const pt = getLocalPoint(e);
        activePointers.set(e.pointerId, pt);
        st.pointerCoords = pt;
        onUserInteractRef.current();

        if (activePointers.size === 2 && onZoomChangeRef.current) {
          dragPointerId = null;
          pointerDownPt = null;
          lastDragPt = null;
          st.isDragging = false;
          pinchStartDist = Math.max(20, getPinchDistance());
          pinchStartZoom = paramsRef.current.zoom;
          return;
        }

        if (activePointers.size === 1) {
          dragPointerId = e.pointerId;
          pointerDownPt = pt;
          lastDragPt = pt;
          totalDragDist = 0;
          st.isDragging = true;
        }
      };

      const handlePointerMove = (e: PointerEvent) => {
        const pt = getLocalPoint(e);
        st.pointerCoords = pt;
        if (activePointers.has(e.pointerId)) {
          activePointers.set(e.pointerId, pt);
        }

        if (activePointers.size === 2 && pinchStartDist && onZoomChangeRef.current) {
          const dist = getPinchDistance();
          if (dist > 10) {
            const nextZoom = Math.max(
              0.65,
              Math.min(2.1, pinchStartZoom * (dist / pinchStartDist))
            );
            onZoomChangeRef.current(Number(nextZoom.toFixed(2)));
          }
          return;
        }

        if (dragPointerId === e.pointerId && lastDragPt) {
          const dx = pt.x - lastDragPt.x;
          const dy = pt.y - lastDragPt.y;
          totalDragDist += Math.hypot(dx, dy);
          st.targetYaw -= dx * 0.0068;
          st.targetPitch = Math.max(
            -1.28,
            Math.min(1.28, st.targetPitch + dy * 0.0058)
          );
          lastDragPt = pt;
        }
      };

      const handlePointerUp = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) {
          pinchStartDist = null;
        }

        if (dragPointerId === e.pointerId) {
          if (pointerDownPt && totalDragDist < 8) {
            launchStarFromScreenTap(pointerDownPt.x, pointerDownPt.y);
          }
          dragPointerId = null;
          pointerDownPt = null;
          lastDragPt = null;
          st.isDragging = false;
        }
      };

      const handlePointerCancel = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        pinchStartDist = null;
        dragPointerId = null;
        pointerDownPt = null;
        lastDragPt = null;
        st.isDragging = false;
        st.pointerCoords = null;
      };

      const handlePointerLeave = () => {
        st.pointerCoords = null;
      };

      const handleWheel = (e: WheelEvent) => {
        if (!onZoomChangeRef.current) return;
        e.preventDefault();
        onUserInteractRef.current();
        const delta = -Math.sign(e.deltaY) * 0.08;
        const nextZoom = Math.max(0.65, Math.min(2.1, paramsRef.current.zoom + delta));
        onZoomChangeRef.current(Number(nextZoom.toFixed(2)));
      };

      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('pointercancel', handlePointerCancel);
      canvas.addEventListener('pointerleave', handlePointerLeave);
      canvas.addEventListener('wheel', handleWheel, { passive: false });

      let isCanvasVisible = true;
      const visibilityObserver =
        typeof IntersectionObserver !== 'undefined'
          ? new IntersectionObserver(
              (entries) => {
                isCanvasVisible = entries[0]?.isIntersecting ?? true;
              },
              { threshold: 0.02 }
            )
          : null;
      visibilityObserver?.observe(canvas);

      // ------------------------------------------------------------------
      // Main Animation Loop (GPU rAF + Software-WebGL Fence Pacing)
      // ------------------------------------------------------------------
      // rAF handles are tracked separately from setTimeout handles so teardown
      // never cancels one kind of id with the other API.
      let rafId = 0;
      let timerId = 0;
      let lastTime = performance.now();
      let simTime = 0;
      let fpsFrames = 0;
      let fpsAccum = 0;
      let currentFps = 60;
      let lowFpsStreak = 0;
      let lastTelemetryPush = 0;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const drawFrame = (now: number) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        // FPS monitor & automatic adaptive downscale guard
        fpsFrames++;
        fpsAccum += rawDt;
        if (fpsAccum >= 0.6) {
          currentFps = Math.round(fpsFrames / fpsAccum);
          fpsFrames = 0;
          fpsAccum = 0;
          if (!isSoftwareGl && qualityRef.current === 'auto') {
            if (currentFps < 30 && st.resolvedQuality === 'desktop') {
              lowFpsStreak++;
              if (lowFpsStreak >= 2) {
                st.resolvedQuality = 'mobile';
                lowFpsStreak = 0;
                applyResolution();
              }
            } else {
              lowFpsStreak = 0;
            }
          }
        }

        // Respect explicit user quality override
        if (!isSoftwareGl) {
          if (qualityRef.current === 'mobile' && st.resolvedQuality !== 'mobile') {
            st.resolvedQuality = 'mobile';
            applyResolution();
          } else if (qualityRef.current === 'desktop' && st.resolvedQuality !== 'desktop') {
            st.resolvedQuality = 'desktop';
            applyResolution();
          }
        }

        const p = paramsRef.current;
        const motionScale = prefersReducedMotion ? 0.35 : 1;
        const dt = pausedRef.current ? 0 : rawDt * p.timeScale * motionScale;
        simTime += dt;

        // Gentle cinematic auto-orbit when idle
        if (!st.isDragging && !pausedRef.current) {
          st.targetYaw += 0.085 * rawDt * motionScale;
        }

        // Silky exponential camera damping (frame-rate independent)
        const camDamp = 1 - Math.exp(-8.5 * rawDt);
        st.yaw += (st.targetYaw - st.yaw) * camDamp;
        st.pitch += (st.targetPitch - st.pitch) * camDamp;

        // Wide cinematic space framing (23.0 establishing shot -> 10.8 close pass, never clipping the disk!)
        const targetDist = 23.0 - ((p.zoom - 0.65) / 1.45) * 12.2;
        st.distance += (targetDist - st.distance) * camDamp;

        const cosP = Math.cos(st.pitch);
        _camPos.set(
          Math.sin(st.yaw) * cosP * st.distance,
          Math.sin(st.pitch) * st.distance,
          Math.cos(st.yaw) * cosP * st.distance
        );
        _camForward.copy(_camPos).negate().normalize();
        _camRight.crossVectors(_camForward, _worldUp).normalize();
        _camUp.crossVectors(_camRight, _camForward).normalize();

        // Sync Three.js perspective camera for 3D orbiting stars & depth occluder
        perspCam.position.copy(_camPos);
        perspCam.lookAt(0, 0, 0);
        perspCam.updateMatrixWorld();

        const rs = 0.88 + 0.16 * p.gravity;
        // Match the apparent gravitationally lensed shadow silhouette so stars disappear cleanly behind it
        occluderMesh.scale.setScalar(rs * 1.85);

        // Decay transient pulses only when running
        if (!pausedRef.current) {
          if (st.jetPulse > 0) st.jetPulse = Math.max(0, st.jetPulse - rawDt * 0.42);
          if (st.flashIntensity > 0) {
            st.flashIntensity = Math.max(0, st.flashIntensity - rawDt * 1.45);
          }
        }

        // Update 3D Orbital Stars & Tidal Disruption Physics
        let peakSpeed = 0;
        let starDrawCount = 0;
        let trailVertCount = 0;
        const G = 18.0 * p.gravity;

        for (let i = st.stars.length - 1; i >= 0; i--) {
          const s = st.stars[i];
          const r2 = s.x * s.x + s.y * s.y + s.z * s.z;
          const r = Math.sqrt(r2);

          if (dt > 0) {
            const invR3 = 1 / Math.max(0.28, r2 * r);
            // Newtonian central pull + relativistic Kerr frame-dragging swirl
            const ax = -G * s.x * invR3 - s.z * (p.spin * 1.65 * invR3);
            const ay = -G * s.y * invR3;
            const az = -G * s.z * invR3 + s.x * (p.spin * 1.65 * invR3);

            s.vx += ax * dt;
            s.vy += ay * dt;
            s.vz += az * dt;

            // Gentle orbital drag near disk plane
            if (r < rs * 4.5 && Math.abs(s.y) < 0.8) {
              const drag = Math.max(0.985, 1 - dt * 0.16);
              s.vx *= drag;
              s.vy *= drag;
              s.vz *= drag;
            }

            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.z += s.vz * dt;

            // Shed tidal disruption sparks near Roche limit!
            if (
              !s.isDebris &&
              r < rs * 2.75 &&
              st.stars.length < MAX_STARS - 2 &&
              Math.random() < dt * 9.0
            ) {
              addStar(
                s.x + (Math.random() - 0.5) * 0.18,
                s.y + (Math.random() - 0.5) * 0.18,
                s.z + (Math.random() - 0.5) * 0.18,
                s.vx * 0.88 + (Math.random() - 0.5) * 0.45,
                s.vy * 0.88 + (Math.random() - 0.5) * 0.45,
                s.vz * 0.88 + (Math.random() - 0.5) * 0.45,
                0.55,
                [1.0, 0.72, 0.25],
                true
              );
            }

            if (s.isDebris) {
              s.life -= dt * 0.35;
              if (s.life <= 0) {
                st.stars.splice(i, 1);
                continue;
              }
            }

            // Record 3D trail point
            if (p.showTrails) {
              const nextLen = Math.min(MAX_TRAIL, s.trailLen + 1);
              for (let k = nextLen - 1; k > 0; k--) {
                s.trail[k * 3] = s.trail[(k - 1) * 3];
                s.trail[k * 3 + 1] = s.trail[(k - 1) * 3 + 1];
                s.trail[k * 3 + 2] = s.trail[(k - 1) * 3 + 2];
              }
              s.trail[0] = s.x;
              s.trail[1] = s.y;
              s.trail[2] = s.z;
              s.trailLen = nextLen;
            } else {
              s.trailLen = 1;
            }
          }

          const speed = Math.hypot(s.vx, s.vy, s.vz);
          if (speed > peakSpeed) peakSpeed = speed;

          // Swallowed by Event Horizon -> GPU Impact Flare + Celestial Audio Chime!
          if (r < rs * 1.55) {
            st.consumedCount++;
            st.flashIntensity = Math.min(1.35, st.flashIntensity + (s.isDebris ? 0.2 : 0.78));
            st.flashDir.set(s.x, s.y, s.z).normalize();
            if (!s.isDebris) {
              st.jetPulse = Math.min(1.2, st.jetPulse + 0.22);
              audioRef.current?.playHorizonConsumption(Math.min(1, 0.5 + speed * 0.08));
            }
            st.stars.splice(i, 1);
            continue;
          }

          // Cull stars escaped deep into space
          if (r > 32) {
            st.stars.splice(i, 1);
            continue;
          }

          // Write point vertex
          const pIdx = starDrawCount * 3;
          starPositions[pIdx] = s.x;
          starPositions[pIdx + 1] = s.y;
          starPositions[pIdx + 2] = s.z;
          starSizes[starDrawCount] = s.size * (s.isDebris ? s.life : 1);
          starColors[pIdx] = s.r;
          starColors[pIdx + 1] = s.g;
          starColors[pIdx + 2] = s.b;
          starDrawCount++;

          // Write 3D trail line segments
          if (p.showTrails && s.trailLen > 1) {
            for (let k = 0; k < s.trailLen - 1; k++) {
              const fade0 = (1 - k / s.trailLen) * (s.isDebris ? s.life * 0.65 : 0.88);
              const fade1 = (1 - (k + 1) / s.trailLen) * (s.isDebris ? s.life * 0.65 : 0.88);
              const vOff = trailVertCount * 3;
              trailPositions[vOff] = s.trail[k * 3];
              trailPositions[vOff + 1] = s.trail[k * 3 + 1];
              trailPositions[vOff + 2] = s.trail[k * 3 + 2];
              trailColors[vOff] = s.r * fade0;
              trailColors[vOff + 1] = s.g * fade0 * 0.82;
              trailColors[vOff + 2] = s.b * fade0 * 0.55;

              trailPositions[vOff + 3] = s.trail[(k + 1) * 3];
              trailPositions[vOff + 4] = s.trail[(k + 1) * 3 + 1];
              trailPositions[vOff + 5] = s.trail[(k + 1) * 3 + 2];
              trailColors[vOff + 3] = s.r * fade1;
              trailColors[vOff + 4] = s.g * fade1 * 0.82;
              trailColors[vOff + 5] = s.b * fade1 * 0.55;
              trailVertCount += 2;
            }
          }
        }

        // Upload dynamic GPU attributes
        starGeo.attributes.position.needsUpdate = true;
        starGeo.attributes.aSize.needsUpdate = true;
        starGeo.attributes.aColor.needsUpdate = true;
        starGeo.setDrawRange(0, starDrawCount);

        trailGeo.attributes.position.needsUpdate = true;
        trailGeo.attributes.color.needsUpdate = true;
        trailGeo.setDrawRange(0, trailVertCount);

        // Update raymarch shader uniforms
        shaderUniforms.uTime.value = simTime;
        shaderUniforms.uCamPos.value.copy(_camPos);
        shaderUniforms.uCamRight.value.copy(_camRight);
        shaderUniforms.uCamUp.value.copy(_camUp);
        shaderUniforms.uCamForward.value.copy(_camForward);
        shaderUniforms.uGravity.value = p.gravity;
        shaderUniforms.uSpin.value = p.spin;
        shaderUniforms.uDiskDensity.value = p.diskDensity;
        shaderUniforms.uLensing.value = p.lensing;
        shaderUniforms.uShowJets.value = p.showJets ? 1 : 0;
        shaderUniforms.uJetPulse.value = st.jetPulse;
        shaderUniforms.uShowGrid.value = p.showGrid ? 1 : 0;
        shaderUniforms.uQuality.value = st.resolvedQuality === 'desktop' ? 1 : 0;
        shaderUniforms.uFlashIntensity.value = st.flashIntensity;
        shaderUniforms.uFlashDir.value.copy(st.flashDir);

        // Render Pass 1 (Raymarched Gargantua) + Pass 2 (3D Stars + Horizon Occlusion)
        renderer.clear(true, true, false);
        renderer.render(bgScene, orthoCam);
        renderer.clearDepth();
        renderer.render(fxScene, perspCam);

        // Update interactive drag-wind SFX & push telemetry at 5 Hz
        const camVelocity = Math.hypot(st.targetYaw - st.yaw, st.targetPitch - st.pitch) * 2.4;
        if (now - lastTelemetryPush > 140) {
          lastTelemetryPush = now;
          audioRef.current?.updateMotionWind(st.isDragging ? camVelocity : 0, p.zoom);
          onTelemetryRef.current({
            fps: currentFps,
            activeParticles: starDrawCount,
            consumedCount: st.consumedCount,
            schwarzschildKm: Number((29.53 * p.gravity).toFixed(2)),
            peakVelocityC: Number(
              Math.min(0.996, 0.42 + p.spin * 0.24 + peakSpeed * 0.045).toFixed(3)
            ),
            resolvedQuality: st.resolvedQuality,
            pointerCoords: st.pointerCoords
              ? {
                  x: Math.round(st.pointerCoords.x - st.width / 2),
                  y: Math.round(st.height / 2 - st.pointerCoords.y),
                }
              : null,
          });
        }
      };

      renderNowRef.current = () => drawFrame(performance.now());

      const afterSoftwareDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) {
              timerId = window.setTimeout(poll, 8);
            } else {
              if (sync) gl.deleteSync(sync);
              timerId = window.setTimeout(cb, 80);
            }
          };
          timerId = window.setTimeout(poll, 8);
        } else {
          timerId = window.setTimeout(cb, 80);
        }
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        if (document.hidden || !isCanvasVisible) {
          lastTime = now;
          if (isSoftwareGl) {
            timerId = window.setTimeout(tick, 180);
          } else {
            rafId = requestAnimationFrame(tick);
          }
          return;
        }
        drawFrame(now);
        if (isSoftwareGl) {
          afterSoftwareDraw(tick);
        } else {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        disposed = true;
        renderNowRef.current = null;
        cancelAnimationFrame(rafId);
        window.clearTimeout(timerId);
        if (resizeRafId) cancelAnimationFrame(resizeRafId);
        resizeObserver.disconnect();
        visibilityObserver?.disconnect();
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('pointercancel', handlePointerCancel);
        canvas.removeEventListener('pointerleave', handlePointerLeave);
        canvas.removeEventListener('wheel', handleWheel);
        bgGeo.dispose();
        bgMat.dispose();
        occluderGeo.dispose();
        occluderMat.dispose();
        starGeo.dispose();
        starMat.dispose();
        trailGeo.dispose();
        trailMat.dispose();
        renderer.dispose();
        audioRef.current?.dispose();
        audioRef.current = null;
        canvasElRef.current = null;
      };
    }, []);

    return (
      <div
        ref={mountRef}
        className={`relative h-full w-full cursor-grab active:cursor-grabbing select-none bg-[#050507] ${
          lockTouchScroll ? 'touch-none' : 'touch-pan-y'
        }`}
      />
    );
  }
);

BlackHoleCanvas.displayName = 'BlackHoleCanvas';

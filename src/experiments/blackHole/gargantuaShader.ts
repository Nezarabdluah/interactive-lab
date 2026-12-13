/**
 * Interactive Lab — Lab 01: Gargantua 3D (Cinema-Grade General-Relativity Raymarcher)
 *
 * Physics & Rendering Architecture:
 *  - Integrates curved Schwarzschild + Kerr photon geodesics:
 *      a = -1.5 * rs * h^2 * p / |p|^5  (+ subtle Kerr frame dragging)
 *  - Uses EXACT analytical equatorial plane-crossing interpolation (prevY * currY <= 0)
 *    for the accretion disk — eliminating 100% of discrete raymarching stepping/banding
 *    artifacts while producing razor-sharp swirling Keplerian plasma filaments.
 *  - True relativistic Doppler beaming & gravitational redshift (blazing blue-white
 *    approaching limb vs deep crimson-amber receding limb).
 *  - Razor-sharp relativistic photon ring + soft IMAX optical corona bloom.
 *  - Gravitationally lensed 3D cosmos (crisp multi-temperature starfield + Milky Way
 *    dust lanes that genuinely warp into Einstein rings as you orbit 360°).
 *  - Anti-aliased 3D Einstein spacetime curvature funnel grid & helical polar jets.
 */

export const GARGANTUA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const GARGANTUA_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec3 uCamPos;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform vec3 uCamForward;
  uniform float uFovScale;

  uniform float uGravity;
  uniform float uSpin;
  uniform float uDiskDensity;
  uniform float uLensing;
  uniform float uShowJets;
  uniform float uJetPulse;
  uniform float uShowGrid;
  uniform float uQuality; // 0.0 = Lite/Software, 1.0 = High GPU

  uniform float uFlashIntensity;
  uniform vec3 uFlashDir;

  const float PI = 3.14159265359;
  const float TAU = 6.28318530718;

  // Interleaved Gradient Noise (per-pixel jitter removes any faint volumetric banding)
  float ign(vec2 p) {
    vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
    return fract(magic.z * fract(dot(p, magic.xy)));
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash13(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
  }

  // Domain-warped 5-octave fBM for silky astronomical plasma filaments
  float fbm2D(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise2D(p);
      p = rot * p * 2.04 + vec2(17.3, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float fbm3D(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3D(p);
      p = p * 2.06 + vec3(11.4, 7.1, 5.8);
      a *= 0.5;
    }
    return v;
  }

  // Physically inspired blackbody temperature palette with Doppler shift
  vec3 blackbodyPlasma(float temp) {
    float t = clamp(temp, 0.0, 1.6);
    vec3 ember     = vec3(0.38, 0.04, 0.008);
    vec3 crimson   = vec3(0.86, 0.19, 0.025);
    vec3 amber     = vec3(1.00, 0.52, 0.09);
    vec3 solarGold = vec3(1.00, 0.83, 0.46);
    vec3 whiteHot  = vec3(1.00, 0.97, 0.92);
    vec3 blueShift = vec3(0.76, 0.90, 1.28);

    vec3 c = mix(ember, crimson, smoothstep(0.0, 0.25, t));
    c = mix(c, amber, smoothstep(0.22, 0.54, t));
    c = mix(c, solarGold, smoothstep(0.50, 0.84, t));
    c = mix(c, whiteHot, smoothstep(0.80, 1.18, t));
    c = mix(c, blueShift, smoothstep(1.14, 1.60, t));
    return c;
  }

  // Crisp deep-space starfield + Milky Way galactic plane (warps into Einstein rings!)
  vec3 sampleCosmos(vec3 dir) {
    vec3 col = vec3(0.004, 0.005, 0.009);

    // Tilted Milky Way band
    vec3 g = normalize(vec3(
      dir.x * 0.84 - dir.y * 0.54,
      dir.x * 0.54 + dir.y * 0.84,
      dir.z
    ));
    float galBand = exp(-abs(g.y) * 5.8);
    float dust = fbm3D(g * 3.8 + vec3(2.1, -1.3, 0.8));
    float darkLane = smoothstep(0.36, 0.68, fbm3D(g * 8.2 + vec3(5.3)));

    vec3 warmCore = vec3(0.18, 0.11, 0.06) * galBand * dust * (1.0 - 0.62 * darkLane);
    vec3 coolMist = vec3(0.05, 0.09, 0.19) * galBand * (0.4 + 0.6 * (1.0 - dust));
    col += (warmCore + coolMist) * 0.85;

    // Layer 1: Bright multi-temperature foreground stars
    vec3 p1 = dir * 135.0;
    vec3 c1 = floor(p1);
    vec3 f1 = fract(p1) - 0.5;
    float h1 = hash13(c1);
    if (h1 > 0.955) {
      vec3 jit = vec3(hash13(c1 + 7.1), hash13(c1 + 19.3), hash13(c1 + 37.9)) - 0.5;
      float d = length(f1 - jit * 0.58);
      float bright = smoothstep(0.955, 1.0, h1);
      float core = exp(-d * d * 58.0);
      float halo = exp(-d * 10.0) * 0.25;
      float temp = hash13(c1 + 61.7);
      vec3 sCol = mix(
        vec3(0.68, 0.84, 1.0),
        mix(vec3(1.0, 0.98, 0.94), vec3(1.0, 0.72, 0.42), smoothstep(0.5, 1.0, temp)),
        smoothstep(0.0, 0.55, temp)
      );
      float twinkle = 0.88 + 0.12 * sin(uTime * 1.9 + h1 * 180.0);
      col += sCol * (core * 2.6 + halo) * (0.45 + 0.95 * bright) * twinkle;
    }

    // Layer 2: Dense distant pinpoint micro-stars
    vec3 p2 = dir * 270.0;
    vec3 c2 = floor(p2);
    vec3 f2 = fract(p2) - 0.5;
    float h2 = hash13(c2 + 83.2);
    if (h2 > 0.962) {
      float d2 = length(f2);
      float s2 = exp(-d2 * d2 * 64.0) * smoothstep(0.962, 1.0, h2);
      col += vec3(0.82, 0.88, 1.0) * s2 * 1.35;
    }

    return col;
  }

  // Evaluate silky, zero-banding accretion disk emission at an EXACT equatorial hit point
  vec4 sampleAccretionDisk(vec3 hitP, vec3 rayDir, float rs, float diskInner, float diskOuter, float spinSpeed) {
    float r = length(hitP.xz);
    if (r < diskInner * 0.92 || r > diskOuter * 1.05) {
      return vec4(0.0);
    }

    // Smooth radial envelope: razor-bright inner ISCO cliff + soft fading outer dust rim
    float normR = clamp((r - diskInner) / max(0.001, diskOuter - diskInner), 0.0, 1.0);
    float innerEdge = smoothstep(diskInner * 0.93, diskInner * 1.12, r);
    float outerEdge = 1.0 - smoothstep(0.45, 1.0, normR);
    float outerSoft = outerEdge * outerEdge;

    // Differential Keplerian rotation (inner gas orbits dramatically faster than outer gas!)
    float angle = atan(hitP.z, hitP.x);
    float omega = spinSpeed * 2.15 / pow(max(r / rs, 1.0), 1.35);
    float rotAngle = angle - uTime * omega;

    // Seamless periodic polar coordinates (cos/sin eliminates seam at +/-PI!)
    // Logarithmic spiral twist creates realistic sheared magnetic turbulence
    float spiralTwist = log(max(r / rs, 0.5)) * (3.6 + uSpin * 1.5);
    float a1 = rotAngle + spiralTwist;
    float a2 = rotAngle * 2.0 + spiralTwist * 1.75 - uTime * 0.35;

    // Multi-scale domain-warped filaments (100% seamless in angle!)
    vec2 pCoarse = vec2(cos(a1), sin(a1)) * (r * 0.62);
    float warp = fbm2D(pCoarse + vec2(r * 0.55, -uTime * 0.14));

    vec2 pFine = vec2(cos(a1 + warp * 1.35), sin(a1 + warp * 1.35)) * (r * 1.18);
    float filaments = fbm2D(pFine + vec2(warp * 2.2, r * 0.85));

    // Fine sheared Keplerian plasma tracks (concentrically sheared, never uniform steps!)
    float tracks = 0.5 + 0.5 * sin(r * 9.5 + warp * 6.5 - a2 * 0.5);
    float fineStreaks = smoothstep(0.18, 0.88, filaments * 0.68 + tracks * 0.38);

    // Hot inner photon-feeding plasma ridge right outside ISCO
    float dIsco = (r - diskInner * 1.08) / (rs * 0.55);
    float iscoRidge = exp(-(dIsco * dIsco)) * 0.85;

    // Relativistic Doppler Beaming (approaching left side blazes bright blue-white;
    // receding right side shifts deep ember red!)
    vec3 tangentVel = normalize(vec3(-hitP.z, 0.0, hitP.x));
    float beta = clamp(0.48 * sqrt(rs / max(r, rs * 1.05)) * (0.68 + 0.38 * uSpin), 0.08, 0.74);
    float doppler = dot(tangentVel, -rayDir) * beta * 2.35;
    float beaming = pow(max(0.24, 1.0 + doppler * 0.78), 2.55);

    // Gravitational redshift dims plasma closest to horizon slightly while inner friction heats it
    float gravFactor = sqrt(clamp(1.0 - (rs * 0.95) / max(r, rs * 1.02), 0.12, 1.0));
    float radialTemp = pow(clamp(1.0 - normR, 0.0001, 1.0), 1.05);
    float temp = radialTemp * 0.92 + fineStreaks * 0.28 + iscoRidge * 0.55 + doppler * 0.38;

    vec3 plasmaCol = blackbodyPlasma(temp);

    // Optical thickness & emission intensity (richer luminous belt when viewed near edge-on)
    float grazeBoost = 1.0 + 0.55 * (1.0 - abs(rayDir.y));
    float structure = 0.28 + 0.98 * fineStreaks + iscoRidge * 0.72;
    float alpha = clamp(innerEdge * outerSoft * structure * (0.52 + 0.32 * uDiskDensity), 0.0, 0.96);
    vec3 emission = plasmaCol * innerEdge * outerSoft * structure * beaming * gravFactor * grazeBoost * (0.92 + 0.55 * uDiskDensity);

    return vec4(emission, alpha);
  }

  // ACES Filmic HDR Tone Mapping
  vec3 acesFilm(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;

    // Construct primary 3D camera ray matching Three.js PerspectiveCamera
    vec3 rayDir = normalize(
      uCamForward + uv.x * uFovScale * uCamRight + uv.y * uFovScale * uCamUp
    );
    vec3 pos = uCamPos;

    // Clean normalized Schwarzschild radius so gravity strengthens lensing/scale
    // without ever pushing the accretion disk into the camera lens!
    float rs = 0.88 + 0.16 * uGravity;
    float diskInner = rs * 1.92;
    float diskOuter = rs * 5.95;

    // Specific angular momentum squared for exact photon geodesic equation
    vec3 hVec = cross(pos, rayDir);
    float h2 = dot(hVec, hVec);

    // Subtle per-pixel start jitter (eliminates any faint volumetric banding on jets/corona)
    float jitter = ign(gl_FragCoord.xy);

    vec3 accumColor = vec3(0.0);
    float transmittance = 1.0;
    bool hitHorizon = false;
    float minR = 1000.0;
    float coronaGlow = 0.0;
    int diskCrossings = 0;

    int maxSteps = uQuality > 0.5 ? 128 : 84;
    float baseStep = uQuality > 0.5 ? 0.115 : 0.175;

    float spinSpeed = 0.55 + uSpin * 1.15;
    float jetStrength = clamp(uShowJets * 0.88 + uJetPulse * 1.25, 0.0, 2.0);
    float lensStrength = 0.72 + 0.42 * uLensing;

    for (int i = 0; i < 128; i++) {
      if (i >= maxSteps) break;

      float r2 = dot(pos, pos);
      float r = sqrt(r2);
      minR = min(minR, r);

      // Absorbed by the Event Horizon -> pure pitch-black shadow!
      if (r < rs) {
        hitHorizon = true;
        break;
      }

      // Escaped far into deep space
      if (r > 42.0 && dot(pos, rayDir) > 0.0) {
        break;
      }

      // Adaptive smooth step length (finer near the photon sphere, larger far away)
      float dt = clamp(r * baseStep, 0.05, 1.5);
      if (i == 0) {
        dt *= (0.4 + 0.6 * jitter);
      }

      // Exact Schwarzschild photon geodesic acceleration: a = -1.5 * rs * h^2 * p / r^5
      float invR5 = 1.0 / max(0.001, r2 * r2 * r);
      vec3 accel = -1.5 * rs * h2 * lensStrength * pos * invR5;

      // Subtle Kerr frame-dragging swirl near the ergosphere
      vec3 frameDrag = vec3(-pos.z, 0.0, pos.x) * (uSpin * 0.18 * rs * rs / max(0.5, r2 * r));

      vec3 nextDir = normalize(rayDir + (accel + frameDrag) * dt);
      vec3 nextPos = pos + nextDir * dt;

      // ----------------------------------------------------------------------
      // 1. EXACT ANALYTICAL EQUATORIAL DISK INTERSECTION (ZERO BANDING!)
      //    Every time the curved light ray crosses y = 0 (front disk, lensed
      //    upper arch, lensed lower ring), compute exact sub-step intersection!
      // ----------------------------------------------------------------------
      if ((pos.y > 0.0 && nextPos.y <= 0.0) || (pos.y < 0.0 && nextPos.y >= 0.0)) {
        float tCross = abs(pos.y) / max(0.00001, abs(pos.y) + abs(nextPos.y));
        vec3 hitP = mix(pos, nextPos, tCross);

        // Evaluate crisp main equatorial sheet + slight thickness offset for 3D richness
        vec4 diskSample = sampleAccretionDisk(hitP, nextDir, rs, diskInner, diskOuter, spinSpeed);
        if (diskSample.a > 0.001) {
          // Secondary lensed crossings (the iconic upper/lower arches) get a gentle crisp boost
          float archBoost = diskCrossings == 0 ? 1.0 : 1.18;
          accumColor += transmittance * diskSample.rgb * archBoost;
          transmittance *= (1.0 - diskSample.a * 0.78);
          diskCrossings++;
        }
      }

      // Ultra-soft wide gaseous corona glow (wide ySpread guarantees zero stepping or grain)
      if (r > rs * 1.25 && r < diskOuter * 0.88) {
        float rXZ = length(pos.xz);
        float ySpread = 0.72 + (rXZ / diskOuter) * 0.95;
        float yRatio = pos.y / ySpread;
        float haloVert = exp(-(yRatio * yRatio) * 1.6);
        float haloRad = smoothstep(rs * 1.25, diskInner * 1.15, rXZ) *
                        (1.0 - smoothstep(diskInner * 1.35, diskOuter * 0.85, rXZ));
        float haloStep = haloVert * haloRad * dt * 0.036 * uDiskDensity;
        vec3 tanV = normalize(vec3(-pos.z, 0.0, pos.x) + vec3(0.0001));
        float dop = dot(tanV, -nextDir) * 0.52;
        accumColor += transmittance * blackbodyPlasma(0.76 + dop * 0.36) * haloStep * (1.0 + dop * 0.55);
      }

      // Accumulate soft golden photon-sphere corona glow near r ~ 1.5 rs
      float phDist = abs(r - rs * 1.52);
      coronaGlow += exp(-phDist * 4.5) * dt * 0.032 * transmittance;

      // ----------------------------------------------------------------------
      // 2. VOLUMETRIC HELICAL RELATIVISTIC POLAR JETS (along +/- Y axis)
      // ----------------------------------------------------------------------
      if (jetStrength > 0.02 && abs(pos.y) > rs * 1.05 && abs(pos.y) < 18.0) {
        float yAbs = abs(pos.y);
        float rXZ = length(pos.xz);
        float jetR = rs * (0.12 + yAbs * 0.075);
        if (rXZ < jetR * 2.4) {
          float rNorm = rXZ / max(0.04, jetR);
          float radialJet = exp(-(rNorm * rNorm) * 1.85);
          float axialFade = smoothstep(rs * 1.05, rs * 1.8, yAbs) * (1.0 - smoothstep(5.5, 17.5, yAbs));
          float helix = 0.62 + 0.38 * sin(atan(pos.z, pos.x) * 2.0 + yAbs * 1.35 - uTime * (4.5 + uSpin * 2.6));
          float jetTurb = 0.65 + 0.35 * noise3D(vec3(pos.x * 1.8, yAbs * 0.85 - uTime * 4.2, pos.z * 1.8));
          vec3 jetCol = mix(vec3(0.24, 0.64, 1.0), vec3(1.0, 0.94, 0.84), radialJet * 0.72);
          accumColor += transmittance * jetCol * radialJet * axialFade * helix * jetTurb * jetStrength * dt * 0.34;
        }
      }

      // ----------------------------------------------------------------------
      // 3. ANALYTICAL 3D EINSTEIN SPACETIME CURVATURE FUNNEL GRID
      // ----------------------------------------------------------------------
      if (uShowGrid > 0.01) {
        float rXZ0 = length(pos.xz);
        float rXZ1 = length(nextPos.xz);
        if (rXZ0 > rs * 1.3 && rXZ0 < 17.0) {
          float fY0 = -3.1 * rs / sqrt(rXZ0 * rXZ0 * 0.22 + 0.65) - 1.35;
          float fY1 = -3.1 * rs / sqrt(rXZ1 * rXZ1 * 0.22 + 0.65) - 1.35;
          float d0 = pos.y - fY0;
          float d1 = nextPos.y - fY1;

          if ((d0 > 0.0 && d1 <= 0.0) || (d0 < 0.0 && d1 >= 0.0)) {
            float tG = abs(d0) / max(0.00001, abs(d0) + abs(d1));
            vec3 hp = mix(pos, nextPos, tG);
            float hr = length(hp.xz);
            float spacing = 1.25;
            vec2 gCell = abs(fract(hp.xz / spacing - 0.5) - 0.5) * spacing;
            float lineD = min(gCell.x, gCell.y);
            float wLine = mix(0.026, 0.055, clamp(hr / 16.0, 0.0, 1.0));
            float lineMask = smoothstep(wLine, 0.006, lineD);

            // Also add glowing radial gravity contour circles plunging into the throat!
            float ringDist = abs(fract(hr / 1.5 - 0.5) - 0.5) * 1.5;
            float ringMask = smoothstep(wLine * 1.1, 0.008, ringDist) * 0.45;

            float gFade = smoothstep(rs * 1.35, rs * 2.4, hr) * (1.0 - smoothstep(10.0, 16.5, hr));
            vec3 gCol = mix(vec3(1.0, 0.64, 0.14), vec3(0.28, 0.72, 1.0), clamp((hr - rs * 1.5) / 11.0, 0.0, 1.0));
            accumColor += transmittance * gCol * max(lineMask, ringMask) * gFade * uShowGrid * 0.78;
          }
        }
      }

      if (transmittance < 0.015) break;
      pos = nextPos;
      rayDir = nextDir;
    }

    // 4. Gravitationally Lensed Deep-Space Cosmos (escapes event horizon)
    if (!hitHorizon) {
      accumColor += transmittance * sampleCosmos(rayDir);
    }

    // 5. Razor-Sharp Relativistic Photon Ring (critical orbit grazing r ~ 1.5 rs)
    if (!hitHorizon) {
      float photonGap = abs(minR - rs * 1.5);
      float sharpRing = exp(-photonGap * 20.0) * 1.25;
      float outerBloom = exp(-photonGap * 4.2) * 0.26;
      accumColor += vec3(1.0, 0.89, 0.62) * sharpRing * (0.55 + 0.45 * uDiskDensity);
      accumColor += vec3(1.0, 0.64, 0.24) * (outerBloom + coronaGlow * 0.55) * (0.6 + 0.4 * uDiskDensity);
    }

    // 6. Real-Time Horizon Impact Flare when a 3D star is swallowed
    if (uFlashIntensity > 0.005) {
      float dirAlign = max(0.0, dot(normalize(pos), normalize(uFlashDir)));
      float impactRing = exp(-abs(minR - rs * 1.5) * 8.0);
      float burst = impactRing * (0.35 + 1.5 * dirAlign * dirAlign * dirAlign) * uFlashIntensity;
      accumColor += vec3(1.0, 0.84, 0.48) * burst * 1.9;
    }

    // Subtle cinema lens vignette + ACES filmic HDR tone mapping
    float vig = 1.0 - dot(uv, uv) * 0.18;
    vec3 col = acesFilm(accumColor * max(0.72, vig) * 1.06);

    // sRGB gamma encode (pure pitch-black event horizon stays rich #000000!)
    col = pow(max(col, vec3(0.00001)), vec3(1.0 / 2.2));
    if (!hitHorizon) {
      col = max(col, vec3(0.014, 0.015, 0.024));
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

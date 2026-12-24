import * as THREE from 'three';

export interface ThermalShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uBaseHeat: THREE.IUniform<number>;
  uConductivity: THREE.IUniform<number>;
  uDissipationRate: THREE.IUniform<number>;
  uSpeedFactor: THREE.IUniform<number>;
  uHotspotCount: THREE.IUniform<number>;
  uHotspotPos: THREE.IUniform<THREE.Vector3[]>;
  uHotspotIntensity: THREE.IUniform<number[]>;
}

const THERMAL_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  varying vec3 vModelPos;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vModelPos = position;

    mat3 normalMat = mat3(modelMatrix);
    vNormalDir = normalize(normalMat * normal);

    vec4 mvPos = viewMatrix * worldPos;
    vViewDir = normalize(-mvPos.xyz);

    gl_Position = projectionMatrix * mvPos;
  }
`;

const THERMAL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uBaseHeat;
  uniform float uConductivity;
  uniform float uDissipationRate;
  uniform float uSpeedFactor;
  uniform int uHotspotCount;
  uniform vec3 uHotspotPos[4];
  uniform float uHotspotIntensity[4];

  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  varying vec3 vModelPos;
  varying vec3 vWorldPos;

  // High-contrast 6-stop FLIR Ironbow palette:
  // Deep Navy-Indigo -> Royal Violet -> Crimson Magenta -> Molten Orange -> Solar Gold -> Incandescent Core
  vec3 ironbowRamp(float t) {
    float x = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.05, 0.08, 0.34);
    vec3 c1 = vec3(0.35, 0.06, 0.62);
    vec3 c2 = vec3(0.82, 0.09, 0.30);
    vec3 c3 = vec3(0.98, 0.40, 0.03);
    vec3 c4 = vec3(1.00, 0.82, 0.12);
    vec3 c5 = vec3(1.00, 0.97, 0.84);

    if (x < 0.22) return mix(c0, c1, x / 0.22);
    if (x < 0.45) return mix(c1, c2, (x - 0.22) / 0.23);
    if (x < 0.68) return mix(c2, c3, (x - 0.45) / 0.23);
    if (x < 0.88) return mix(c3, c4, (x - 0.68) / 0.20);
    return mix(c4, c5, (x - 0.88) / 0.12);
  }

  void main() {
    vec3 N = normalize(vNormalDir);
    vec3 V = normalize(vViewDir);

    // Localized hotspot thermal conduction kernel (tight radius preserves vivid cool-to-hot gradient)
    float hotspotPeak = 0.0;
    float spreadRadius = mix(0.32, 0.62, clamp(uConductivity, 0.0, 1.0));
    for (int i = 0; i < 4; i++) {
      if (i < uHotspotCount) {
        float dist = distance(vWorldPos, uHotspotPos[i]);
        float falloff = exp(-(dist * dist) / (2.0 * spreadRadius * spreadRadius));
        hotspotPeak = max(hotspotPeak, falloff * uHotspotIntensity[i]);
      }
    }

    // Spatial gradient across each part so outer fins & edges visibly dissipate heat
    float radialCool = clamp(length(vModelPos) * 0.26, 0.0, 0.24) * (0.4 + uDissipationRate * 0.6);

    // Animated upward convective heat plume ripples
    float flowSpeed = mix(1.6, 3.8, clamp(uSpeedFactor, 0.0, 1.0));
    float waveA = sin(vWorldPos.y * 10.5 - uTime * flowSpeed + vWorldPos.x * 4.5);
    float waveB = cos(vWorldPos.z * 9.0 - uTime * (flowSpeed * 0.75) + vWorldPos.y * 3.5);
    float thermalRipple = (waveA * 0.55 + waveB * 0.45) * 0.045 * (0.25 + uBaseHeat);

    // Combine part base temperature + localized hotspot peak without saturating the whole assembly
    float localHeat = mix(uBaseHeat, max(uBaseHeat, hotspotPeak), 0.55);
    float heat = clamp(localHeat + thermalRipple - radialCool, 0.04, 0.99);

    vec3 thermalColor = ironbowRamp(heat);

    // Crisp isotherm contour bands showing heat dissipation wavefronts
    float isoPhase = fract(heat * 7.0);
    float isoLine = smoothstep(0.92, 0.985, isoPhase) * 0.18;
    thermalColor = mix(thermalColor, vec3(1.0, 0.94, 0.72), isoLine * (0.25 + heat * 0.55));

    // Strong 3D directional lighting so complex mechanical geometry reads crisply
    vec3 keyLight = normalize(vec3(0.48, 0.80, 0.36));
    vec3 fillLight = normalize(vec3(-0.60, 0.25, -0.55));
    float ndotl = clamp(dot(N, keyLight), 0.0, 1.0);
    float fill = clamp(dot(N, fillLight), 0.0, 1.0);
    float formShade = mix(0.46, 1.02, ndotl * 0.82 + fill * 0.18);

    // Subtle color-coded Fresnel rim glow (cool violet-blue on cool parts, fiery amber on hotspots)
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.8);
    float pulse = 0.90 + 0.10 * sin(uTime * 4.8 + heat * 6.0);
    vec3 rimColor = mix(vec3(0.32, 0.48, 1.0), vec3(1.0, 0.52, 0.08), smoothstep(0.32, 0.74, heat));
    rimColor = mix(rimColor, vec3(1.0, 0.92, 0.55), smoothstep(0.76, 0.96, heat));

    vec3 finalRgb = thermalColor * formShade;
    finalRgb += rimColor * fresnel * (0.26 + heat * 0.48) * pulse;

    // Radiant core lift strictly on extreme hotspot peaks (> 82% heat)
    float hotCore = smoothstep(0.80, 0.99, heat);
    finalRgb += vec3(1.0, 0.58, 0.12) * hotCore * 0.22 * pulse;

    gl_FragColor = vec4(finalRgb, 1.0);
  }
`;

export function createThermalShaderMaterial(): THREE.ShaderMaterial {
  const uniforms: ThermalShaderUniforms = {
    uTime: { value: 0 },
    uBaseHeat: { value: 0.25 },
    uConductivity: { value: 0.5 },
    uDissipationRate: { value: 0.4 },
    uSpeedFactor: { value: 0.6 },
    uHotspotCount: { value: 0 },
    uHotspotPos: {
      value: [
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ],
    },
    uHotspotIntensity: { value: [0, 0, 0, 0] },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: THERMAL_VERTEX_SHADER,
    fragmentShader: THERMAL_FRAGMENT_SHADER,
    side: THREE.DoubleSide,
    transparent: false,
    depthWrite: true,
    toneMapped: true,
  });
}

export interface ThermalHotspotVisualInput {
  worldPosition: THREE.Vector3;
  heat: number;
  radius: number;
}

/**
 * Renders glowing additive thermal corona halos & rising dissipation rings
 * around the top thermal hotspots in world space. Zero per-frame allocations.
 */
export class ThermalHotspotAuraVisuals {
  public readonly group = new THREE.Group();
  private readonly outerRings: THREE.Mesh[] = [];
  private readonly innerCores: THREE.Mesh[] = [];
  private readonly outerMaterials: THREE.MeshBasicMaterial[] = [];
  private readonly coreMaterials: THREE.MeshBasicMaterial[] = [];
  private readonly ringGeo: THREE.RingGeometry;
  private readonly coreGeo: THREE.SphereGeometry;
  private readonly tempColor = new THREE.Color();

  constructor(maxHotspots = 4) {
    this.group.name = 'thermal-hotspot-auras';
    this.group.visible = false;

    this.ringGeo = new THREE.RingGeometry(0.14, 0.21, 32);
    this.coreGeo = new THREE.SphereGeometry(0.08, 16, 12);

    for (let i = 0; i < maxHotspots; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xff6a00,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.ringGeo, outerMat);
      ring.visible = false;
      this.group.add(ring);
      this.outerRings.push(ring);
      this.outerMaterials.push(outerMat);

      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffc233,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const core = new THREE.Mesh(this.coreGeo, coreMat);
      core.visible = false;
      this.group.add(core);
      this.innerCores.push(core);
      this.coreMaterials.push(coreMat);
    }
  }

  public hide(): void {
    this.group.visible = false;
    for (let i = 0; i < this.outerRings.length; i++) {
      this.outerRings[i].visible = false;
      this.innerCores[i].visible = false;
    }
  }

  public update(
    hotspots: ThermalHotspotVisualInput[],
    camera: THREE.Camera,
    elapsedSec: number
  ): void {
    if (hotspots.length === 0) {
      this.hide();
      return;
    }

    this.group.visible = true;
    for (let i = 0; i < this.outerRings.length; i++) {
      const ring = this.outerRings[i];
      const core = this.innerCores[i];
      const outerMat = this.outerMaterials[i];
      const coreMat = this.coreMaterials[i];

      if (i >= hotspots.length || hotspots[i].heat < 0.45) {
        ring.visible = false;
        core.visible = false;
        continue;
      }

      const spot = hotspots[i];
      const heat = Math.max(0, Math.min(1, spot.heat));
      const pulsePhase = (elapsedSec * (1.1 + heat * 0.9) + i * 0.29) % 1;
      const ringScale = spot.radius * (0.55 + pulsePhase * 1.15);

      ring.visible = true;
      ring.position.copy(spot.worldPosition);
      ring.position.y += pulsePhase * 0.14;
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(ringScale);

      if (heat > 0.82) {
        this.tempColor.setRGB(1.0, 0.84, 0.24);
      } else if (heat > 0.62) {
        this.tempColor.setRGB(1.0, 0.44, 0.08);
      } else {
        this.tempColor.setRGB(0.86, 0.14, 0.36);
      }
      outerMat.color.copy(this.tempColor);
      outerMat.opacity = (1 - pulsePhase) * (0.24 + heat * 0.36);

      core.visible = true;
      core.position.copy(spot.worldPosition);
      const coreScale = spot.radius * (0.36 + Math.sin(elapsedSec * 5.5 + i) * 0.06);
      core.scale.setScalar(coreScale);
      coreMat.color.setRGB(1.0, 0.56 + heat * 0.36, 0.12 + heat * 0.3);
      coreMat.opacity = 0.14 + heat * 0.22;
    }
  }

  public dispose(): void {
    this.ringGeo.dispose();
    this.coreGeo.dispose();
    for (const m of this.outerMaterials) m.dispose();
    for (const m of this.coreMaterials) m.dispose();
  }
}

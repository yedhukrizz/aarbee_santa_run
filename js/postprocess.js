// Clean, Banding-Free Cinematic WebGL Post-Processing (Bokeh DoF, Bloom, Smooth SSAO, SSR, God Rays, Dithering)
(function (global) {
  class CinematicComposer {
    constructor(renderer, scene, camera) {
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.enabled = true;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.hasDepth = renderer.capabilities.isWebGL2 || !!renderer.extensions.get('WEBGL_depth_texture');

      const rtOptions = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: true
      };

      if (this.hasDepth) {
        this.depthTex = new THREE.DepthTexture(w * dpr, h * dpr);
        this.depthTex.type = renderer.capabilities.isWebGL2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
        rtOptions.depthTexture = this.depthTex;
      } else {
        this.depthTex = null;
      }

      this.renderTarget = new THREE.WebGLRenderTarget(w * dpr, h * dpr, rtOptions);
      this.orthoScene = new THREE.Scene();
      this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      this.uniforms = {
        tDiffuse: { value: this.renderTarget.texture },
        tDepth: { value: this.depthTex },
        uHasDepth: { value: this.hasDepth ? 1.0 : 0.0 },
        uResolution: { value: new THREE.Vector2(w * dpr, h * dpr) },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uSunPos: { value: new THREE.Vector2(0.5, 0.80) },
        uGodRayTint: { value: new THREE.Color(0xfff3c4) },
        uDoFScale: { value: 1.0 },
        uFocusDist: { value: 48.0 },
        uExposure: { value: 0.92 },
        uSaturation: { value: 0.86 },
        uContrast: { value: 1.2 },
        uBloomStrength: { value: 0.04 },
        uBloomThreshold: { value: 0.42 },
        uGodRayStrength: { value: 0.18 },
        uSsaoStrength: { value: 0.0 },
        uSsrStrength: { value: 0.0 },
        uVignette: { value: 0.82 },
        uVibrance: { value: 0.4 },
        uChromatic: { value: 0.0105 },
        uHitDistortion: { value: 0.0 },
        uHitDistortScale: { value: 0.35 },
        uNormalDistortion: { value: 0.004 },
        uFxViewField: { value: 0.65 },
        uTime: { value: 0.0 }
      };

      this.material = new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform sampler2D tDepth;
          uniform float uHasDepth;
          uniform vec2 uResolution;
          uniform float uNear;
          uniform float uFar;
          uniform vec2 uSunPos;
          uniform vec3 uGodRayTint;
          uniform float uDoFScale;
          uniform float uFocusDist;
          uniform float uExposure;
          uniform float uSaturation;
          uniform float uContrast;
          uniform float uBloomStrength;
          uniform float uBloomThreshold;
          uniform float uGodRayStrength;
          uniform float uSsaoStrength;
          uniform float uSsrStrength;
          uniform float uVignette;
          uniform float uVibrance;
          uniform float uChromatic;
          uniform float uHitDistortion;
          uniform float uHitDistortScale;
          uniform float uNormalDistortion;
          uniform float uFxViewField;
          uniform float uTime;
          varying vec2 vUv;

          float linearizeDepth(float d) {
            float z = d * 2.0 - 1.0;
            return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
          }

          float hash12(vec2 p) {
            vec3 p3 = fract(vec3(p.xyx) * 0.1031);
            p3 += dot(p3, p3.yzx + 33.33);
            return fract((p3.x + p3.y) * p3.z);
          }

          void main() {
            vec2 texel = 1.0 / uResolution;
            vec2 centered = vUv - vec2(0.5);
            float radialDist = length(centered);
            float edgeMask = smoothstep(uFxViewField * 0.45, uFxViewField + 0.35, radialDist);

            // Normal subtle wave distortion + Hit shockwave distortion
            vec2 uv = vUv;
            if (uNormalDistortion > 0.00001) {
              uv.x += sin(vUv.y * 22.0 + uTime * 5.0) * uNormalDistortion * edgeMask;
              uv.y += cos(vUv.x * 22.0 + uTime * 4.2) * uNormalDistortion * edgeMask;
            }
            if (uHitDistortion > 0.001) {
              float wave = sin(radialDist * 28.0 - uTime * 22.0) * uHitDistortion * uHitDistortScale * 0.025;
              vec2 dir = centered / max(0.0001, radialDist);
              uv += dir * wave;
            }
            uv = clamp(uv, 0.0, 1.0);

            // Chromatic Aberration on screen edges (and amplified on hit)
            float caAmt = (uChromatic * edgeMask) + (uHitDistortion * uHitDistortScale * 0.012);
            vec3 col;
            if (caAmt > 0.00005) {
              vec2 caOff = centered * caAmt;
              col.r = texture2D(tDiffuse, clamp(uv + caOff, 0.0, 1.0)).r;
              col.g = texture2D(tDiffuse, uv).g;
              col.b = texture2D(tDiffuse, clamp(uv - caOff, 0.0, 1.0)).b;
            } else {
              col = texture2D(tDiffuse, uv).rgb;
            }
            float noise = hash12(gl_FragCoord.xy);

            if (uHasDepth > 0.5) {
              float rawD = texture2D(tDepth, vUv).r;
              float linD = linearizeDepth(rawD);

              // 1. SMOOTH BOKEH DEPTH OF FIELD (Cutscene shallow DoF or far background blur)
              float farBlur = smoothstep(uFocusDist, uFocusDist + 90.0, linD);
              if (uDoFScale > 0.01 && farBlur > 0.04 && rawD < 0.999) {
                float r = farBlur * 1.8 * uDoFScale;
                vec3 sum = col;
                sum += texture2D(tDiffuse, vUv + vec2(r, 0.0) * texel).rgb;
                sum += texture2D(tDiffuse, vUv - vec2(r, 0.0) * texel).rgb;
                sum += texture2D(tDiffuse, vUv + vec2(0.0, r) * texel).rgb;
                sum += texture2D(tDiffuse, vUv - vec2(0.0, r) * texel).rgb;
                col = mix(col, sum * 0.2, clamp(farBlur * 0.55, 0.0, 0.85));
              }

              // 2. SMOOTH, BANDING-FREE SSAO
              if (uSsaoStrength > 0.005) {
                float ao = 0.0;
                if (rawD < 0.996) {
                  float aoR = 2.4;
                  vec2 offs[4];
                  offs[0] = vec2(aoR, aoR) * texel;
                  offs[1] = vec2(-aoR, aoR) * texel;
                  offs[2] = vec2(aoR, -aoR) * texel;
                  offs[3] = vec2(-aoR, -aoR) * texel;
                  for (int i = 0; i < 4; i++) {
                    float sd = linearizeDepth(texture2D(tDepth, vUv + offs[i]).r);
                    float diff = linD - sd;
                    ao += smoothstep(0.35, 1.4, diff) * (1.0 - smoothstep(1.8, 3.6, diff)) * (uSsaoStrength * 0.28);
                  }
                }
                col *= (1.0 - clamp(ao, 0.0, uSsaoStrength));
              }

              // 3. SUBTLE SCREEN-SPACE REFLECTION (Lower road)
              if (uSsrStrength > 0.005 && vUv.y < 0.36 && rawD < 0.995) {
                vec2 reflUv = vec2(vUv.x, clamp(vUv.y + (0.38 - vUv.y) * 1.1, 0.0, 0.96));
                vec3 reflCol = texture2D(tDiffuse, reflUv).rgb;
                float fresnel = pow(1.0 - vUv.y / 0.36, 2.2) * uSsrStrength;
                col = mix(col, reflCol, fresnel);
              }

              // 4. JITTERED GOD RAYS (No stepping/banding!)
              if (uGodRayStrength > 0.002) {
                vec2 delta = (vUv - uSunPos) * (1.0 / 8.0) * 0.34;
                vec2 rayUv = vUv - delta * noise;
                float rayAccum = 0.0;
                float weight = 0.10;
                for (int i = 0; i < 8; i++) {
                  rayUv -= delta;
                  float rD = texture2D(tDepth, clamp(rayUv, 0.0, 1.0)).r;
                  if (rD > 0.993) rayAccum += weight;
                  weight *= 0.85;
                }
                col += uGodRayTint * rayAccum * uGodRayStrength;
              }
            }

            // 5. SUBTLE BLOOM
            if (uBloomStrength > 0.005) {
              vec3 b1 = texture2D(tDiffuse, vUv + vec2(3.0, 0.0) * texel).rgb;
              vec3 b2 = texture2D(tDiffuse, vUv - vec2(3.0, 0.0) * texel).rgb;
              vec3 b3 = texture2D(tDiffuse, vUv + vec2(0.0, 3.0) * texel).rgb;
              vec3 b4 = texture2D(tDiffuse, vUv - vec2(0.0, 3.0) * texel).rgb;
              vec3 bloomSample = (b1 + b2 + b3 + b4) * 0.25;
              float bLum = dot(bloomSample, vec3(0.299, 0.587, 0.114));
              if (bLum > uBloomThreshold) {
                col += (bloomSample - (uBloomThreshold - 0.04)) * uBloomStrength;
              }
            }

            // 6. EXPOSURE, CONTRAST, VIBRANCE, FILMIC COLOR GRADING + DITHERING
            col *= uExposure;
            col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);
            float lum = dot(col, vec3(0.299, 0.587, 0.114));
            vec3 shadows = vec3(0.97, 0.99, 1.03);
            vec3 highlights = vec3(1.03, 1.01, 0.98);
            col *= mix(shadows, highlights, smoothstep(0.2, 0.85, lum));
            // Smart Vibrance (boosts muted colors more than already-saturated ones)
            float maxC = max(col.r, max(col.g, col.b));
            float minC = min(col.r, min(col.g, col.b));
            float satAmt = maxC - minC;
            col = mix(vec3(lum), col, 1.0 + uVibrance * (1.0 - satAmt));
            col = mix(vec3(lum), col, uSaturation);

            float dist = distance(vUv, vec2(0.5, 0.5));
            col *= smoothstep(1.0, max(0.05, uFxViewField * 0.72), dist * uVignette);

            // Subtle 8-bit dither to prevent gradient banding
            col += (noise - 0.5) / 255.0;

            gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
          }
        `,
        depthWrite: false,
        depthTest: false
      });

      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
      this.orthoScene.add(quad);
    }

    setSize(w, h) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.renderTarget.setSize(w * dpr, h * dpr);
      this.uniforms.uResolution.value.set(w * dpr, h * dpr);
    }

    setAct(act) {
      const tints = { 1: 0xfff3c4, 2: 0xfbcfe8, 3: 0x99f6e4, 4: 0x38bdf8 };
      this.uniforms.uGodRayTint.value.setHex(tints[act] || 0xfff3c4);
    }

    setCutsceneDoF(active) {
      this.uniforms.uDoFScale.value = active ? 1.85 : 1.0;
      this.uniforms.uFocusDist.value = active ? 9.0 : 48.0;
    }

    render(time = 0) {
      if (!this.enabled) {
        this.renderer.render(this.scene, this.camera);
        return;
      }
      this.uniforms.uTime.value = time;
      this.renderer.setRenderTarget(this.renderTarget);
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.orthoScene, this.orthoCam);
    }
  }

  global.CinematicComposer = CinematicComposer;
})(window);

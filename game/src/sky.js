// The dusk sky: a huge inside-out dome whose shader fades deep indigo overhead
// into a warm plum horizon with a low sun glow, so the island always sits in
// that last-minute-of-sunset light.
export function createSky(scene) {
  const geometry = new THREE.SphereGeometry(520, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new THREE.Color(0x150e28) },
      horizon: { value: new THREE.Color(0x6a3d63) },
      glow: { value: new THREE.Color(0xf0a065) },
      sunDir: { value: new THREE.Vector3(-0.58, 0.3, -0.52).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 glow;
      uniform vec3 sunDir;
      void main() {
        float up = max(vDir.y, 0.0);
        vec3 col = mix(horizon, zenith, pow(up, 0.55));
        col = mix(vec3(0.055, 0.035, 0.095), col, smoothstep(-0.42, 0.02, vDir.y));
        float d = max(dot(vDir, sunDir), 0.0);
        col += glow * pow(d, 5.0) * 0.24;
        col += glow * pow(clamp(1.0 - abs(vDir.y) / 0.26, 0.0, 1.0), 2.0) * 0.14;
        col += vec3(1.0, 0.86, 0.62) * pow(d, 80.0) * 1.1;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(geometry, material);
  dome.name = 'dusk-sky';
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);
  return dome;
}

// Owns the three.js renderer, scene and camera, and the lights that make the dusk
// read: a low warm sun on one side, cool sky light on the other.
import { createSky } from './sky.js';

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x2a1d3d, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1d3d);
  scene.fog = new THREE.Fog(0x4a335f, 55, 190);

  const camera = new THREE.PerspectiveCamera(74, 1, 0.1, 700);
  camera.position.set(0, 6, 0);

  const skyDome = createSky(scene);

  const sky = new THREE.HemisphereLight(0xb69ad6, 0x33222f, 0.72);
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffb178, 1.02);
  sun.position.set(-34, 26, -30);
  scene.add(sun);

  const afterglow = new THREE.DirectionalLight(0x7a6bd8, 0.42);
  afterglow.position.set(26, -6, 22);
  scene.add(afterglow);

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    renderer,
    scene,
    camera,
    sun,
    resize,
    sky,
    skyDome,
    render() {
      skyDome.position.copy(camera.position);
      renderer.render(scene, camera);
    },
  };
}

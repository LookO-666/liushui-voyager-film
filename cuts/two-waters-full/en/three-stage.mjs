import {WebGLRenderer, PCFSoftShadowMap, SRGBColorSpace} from './vendor/three.module.js';

// Shots own their models and lights. Share one transparent WebGL surface per
// browser so nested paintings (the river reprise) do not consume extra contexts.
let renderer;
export function renderModel(scene, camera, width = 1920, height = 1080) {
  if (!renderer) {
    renderer = new WebGLRenderer({alpha:true, antialias:true, powerPreference:'high-performance'});
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
  }
  if (renderer.domElement.width !== width || renderer.domElement.height !== height) {
    renderer.setSize(width, height, false);
  }
  renderer.render(scene, camera);
  return renderer.domElement;
}

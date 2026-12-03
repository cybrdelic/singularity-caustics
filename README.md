# Singularity Caustics

An interactive WebGPU study of how smooth optical surfaces concentrate rays into sharp lines, cusps, and branching patterns. Change the projection distance and unfolding parameters to explore the five catastrophe presets or switch to the procedural water surface.

[![Aether Reference frame showing the lens, beam, and projected caustic](media/aether-reference.jpg)](media/aether-reference.mp4)

[Watch the 6.5-second MP4](media/aether-reference.mp4). This is a separate Aether Reference render: 78 frames at 768 × 432 and 12 fps. It shows a continuous lens deformation, then a receiver moving through focus. The realtime browser app below uses its own ray-density visualization; it does not reproduce the cinematic lighting or render the video.

## Run locally

Use Node.js 20.19+ in the Node 20 line, or Node.js 22.12+. Use a WebGPU-enabled desktop browser with hardware acceleration.

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. The build has no API-key requirement, no runtime CDN dependency, and no external requests. To build static assets:

```sh
npm run build
npm run preview
```

## What the app computes

- `webgpu/shaders.ts` evaluates a surface potential and its gradient for each point in the aperture. The simple gradient-to-receiver map accumulates ray density on the projection plane.
- `webgpu/CausticRenderer.ts` owns the WebGPU drawing, frame loop, and resource teardown. The surface mesh toggle shows the analytic surface used by the map.
- Cusp and Swallowtail vary across both aperture axes; their potentials and the gradients used for projection agree. The water mode is a visualization of procedural waves, not a fluid solver.

The browser visualization models geometric concentration, not wave diffraction, a measured lens, or calibrated optical energy. The Aether video is supplemental visual evidence, not a GPU performance benchmark or validation of the new browser shader.

## Checks

```sh
npm run test
npm run build
```

The shader tests check numeric derivatives of the Cusp and Swallowtail potentials at signed sample points and verify that the two axes interact. They do not replace browser/device tests.

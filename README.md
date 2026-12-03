# Singularity Caustics

An interactive WebGPU optics lab. Change a freeform surface or move the receiver through focus to see broad folds pinch into cusps and split into sharper light patterns.

<p align="center">
  <a href="https://github.com/cybrdelic/singularity-caustics/blob/ac8b816d8064c1f4fd59969b68ed173ee6e29507/media/aether-reference.mp4"><img src="https://raw.githubusercontent.com/cybrdelic/singularity-caustics/ac8b816d8064c1f4fd59969b68ed173ee6e29507/media/readme-hero.gif" alt="Changing lens, rays and bright caustic on the receiver" width="100%" /></a><br />
  <sub><b>Changing glass · Aether Reference</b> &middot; 78 actual frames at 12 fps &middot; <a href="https://github.com/cybrdelic/singularity-caustics/blob/ac8b816d8064c1f4fd59969b68ed173ee6e29507/media/aether-reference.mp4">Watch full clip (MP4)</a></sub>
</p>

## Gallery
<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://github.com/cybrdelic/singularity-caustics/blob/ac8b816d8064c1f4fd59969b68ed173ee6e29507/media/readme-detail-a.jpg"><img src="https://raw.githubusercontent.com/cybrdelic/singularity-caustics/ac8b816d8064c1f4fd59969b68ed173ee6e29507/media/readme-detail-a.jpg" alt="A fold comes into focus" width="300" /></a><br />
      <b>A fold comes into focus</b><br />
      <sub>The lens and receiver are visible together in the Reference film.</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://github.com/cybrdelic/singularity-caustics/blob/ac8b816d8064c1f4fd59969b68ed173ee6e29507/media/readme-detail-b.jpg"><img src="https://raw.githubusercontent.com/cybrdelic/singularity-caustics/ac8b816d8064c1f4fd59969b68ed173ee6e29507/media/readme-detail-b.jpg" alt="A different light pattern" width="300" /></a><br />
      <b>A different light pattern</b><br />
      <sub>Changing the optical surface reshapes the caustic.</sub>
    </td>
  </tr>
</table>

**Runnable demo:** [Singularity Caustics review branch](https://github.com/cybrdelic/singularity-caustics/tree/fix/caustics-repro-media). The Quick Start below uses the verified branch, not the older default code.

## Highlights

- **Explore five catastrophe presets.** Change the unfolding parameters and receiver distance in a WebGPU ray-density viewer.
- **See the surface behind the pattern.** Toggle the lens mesh, or try procedural water as a different optical surface.
- **Keep the two renderers distinct.** The linked film is a separate Aether Reference study. The browser shows the geometric concentration directly, not that film’s lighting.

## Quick start

Use Node.js 20.19+ in the Node 20 line, or Node.js 22.12+, and a hardware-accelerated WebGPU browser.

```sh
git clone --branch fix/caustics-repro-media https://github.com/cybrdelic/singularity-caustics.git
cd singularity-caustics
npm ci
npm run dev
```

Open Vite’s printed address. No API key or runtime CDN is required.

## Project layout

- [`webgpu/shaders.ts`](https://github.com/cybrdelic/singularity-caustics/blob/ac8b816d8064c1f4fd59969b68ed173ee6e29507/webgpu/shaders.ts) — potentials, gradients, and the receiver map.
- [`webgpu/CausticRenderer.ts`](https://github.com/cybrdelic/singularity-caustics/blob/ac8b816d8064c1f4fd59969b68ed173ee6e29507/webgpu/CausticRenderer.ts) — surface drawing, frame loop, and resource lifetime.
- [`tests/`](https://github.com/cybrdelic/singularity-caustics/tree/ac8b816d8064c1f4fd59969b68ed173ee6e29507/tests/) — numerical gradient and axis-coupling checks.

## Verify

Run `npm test` and `npm run build`. The browser is a geometric optics study, not a diffraction or manufacturing tolerance simulator.
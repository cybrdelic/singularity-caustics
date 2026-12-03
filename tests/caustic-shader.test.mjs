import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const shader = readFileSync(new URL('../webgpu/shaders.ts', import.meta.url), 'utf8');
const start = shader.indexOf('  let x2 = x*x;');
const end = shader.indexOf('  // Elliptic Umbilic', start);
assert(start >= 0 && end > start);
const program = shader.slice(start, end)
  .replaceAll('let ', 'const ')
  .replaceAll('uniforms.typeId', 'typeId')
  .replaceAll('return vec3<f32>(', 'return Array.of(');
// Evaluate the actual scalar WGSL expressions (a JS-compatible subset), not
// a second implementation that could accidentally omit a shader regression.
const evaluate = new Function('x', 'y', 'a', 'b', 'typeId', program);

for (const [name, type] of [['Cusp', 1], ['Swallowtail', 2]]) {
  test(name + ' returns a finite, coupled gradient that matches the potential', () => {
    const a = -0.71;
    const b = 0.36;
    const h = 1e-5;
    const at = (x, y) => evaluate(x, y, a, b, type);
    for (const x of [-1.9, -0.7, 0, 0.6, 1.85]) {
      for (const y of [-1.4, -0.4, 0.3, 1.5]) {
        const result = at(x, y);
        assert(result.every(Number.isFinite));
        const [, gx, gy] = result;
        assert(Math.abs(gx - (at(x+h, y)[0] - at(x-h, y)[0]) / (2*h)) < 1e-7);
        assert(Math.abs(gy - (at(x, y+h)[0] - at(x, y-h)[0]) / (2*h)) < 1e-7);
      }
    }
    assert.notEqual(at(-0.7, 1)[1], at(-0.7, -1)[1]);
    assert.notEqual(at(0, 1)[2], at(1, 1)[2]);
  });
}

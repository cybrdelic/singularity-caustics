import { useEffect, useRef, useState } from 'react';
import { Controls } from './components/Controls';
import { CatastropheType, type SimulationParams } from './types';
import { CausticRenderer } from './webgpu/CausticRenderer';
import './style.css';

const initialParams: SimulationParams = {
  type: CatastropheType.EllipticUmbilic,
  intensity: 1.5,
  scale: 0.45,
  paramA: 0,
  paramB: 0,
  distortion: 0.8,
  pointCount: 1_000_000,
  showSurface: true,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CausticRenderer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState(initialParams);
  const latestParams = useRef(params);

  useEffect(() => {
    latestParams.current = params;
    rendererRef.current?.updateParams(params);
  }, [params]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let live = true;
    const showError = (reason: unknown) => {
      if (live) setError(reason instanceof Error ? reason.message : String(reason));
    };
    const renderer = new CausticRenderer(canvas, showError);
    const resize = () => renderer.resize(canvas.clientWidth, canvas.clientHeight);
    const observer = new ResizeObserver(resize);
    renderer.init().then(() => {
      if (!live) return;
      rendererRef.current = renderer;
      renderer.updateParams(latestParams.current);
      resize();
      observer.observe(canvas);
    }).catch((reason) => {
      if (!live) return;
      renderer.dispose();
      showError(reason);
    });
    return () => {
      live = false;
      observer.disconnect();
      rendererRef.current = null;
      renderer.dispose();
    };
  }, []);

  return (
    <main>
      <canvas ref={canvasRef} aria-label="Caustic density projection" />
      {error ? (
        <aside className="panel" role="alert">
          <h1>WebGPU unavailable</h1>
          <p>{error}</p>
          <p>Use a WebGPU-enabled browser on HTTPS or localhost and enable hardware acceleration.</p>
        </aside>
      ) : <Controls params={params} setParams={setParams} />}
    </main>
  );
}

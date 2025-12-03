
import React, { useEffect, useRef, useState } from 'react';
import { CausticRenderer } from './webgpu/CausticRenderer';
import { Controls } from './components/Controls';
import { GeminiPanel } from './components/GeminiPanel';
import { SimulationParams, CatastropheType } from './types';
import { explainSingularity } from './services/geminiService';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CausticRenderer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [loadingExplanation, setLoadingExplanation] = useState(false);

  // Initial State
  const [params, setParams] = useState<SimulationParams>({
    type: CatastropheType.EllipticUmbilic,
    intensity: 1.5,
    scale: 0.45,
    paramA: 0,
    paramB: 0,
    distortion: 0.8,
    pointCount: 1000000, 
    showSurface: true 
  });

  useEffect(() => {
    const initWebGPU = async () => {
      if (!canvasRef.current) return;
      
      try {
        const renderer = new CausticRenderer(canvasRef.current);
        await renderer.init();
        rendererRef.current = renderer;
        
        // Handle Resize
        const handleResize = () => {
           if (canvasRef.current && rendererRef.current) {
             const { clientWidth, clientHeight } = canvasRef.current;
             rendererRef.current.resize(clientWidth, clientHeight);
           }
        };
        
        window.addEventListener('resize', handleResize);
        handleResize(); // Initial size

      } catch (err: any) {
        console.error(err);
        setError(err.message || "Failed to initialize WebGPU");
      }
    };

    initWebGPU();

    return () => {
      rendererRef.current?.dispose();
    };
  }, []);

  // Update renderer when params change
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.updateParams(params);
    }
  }, [params]);

  const handleExplain = async () => {
    setLoadingExplanation(true);
    const text = await explainSingularity(params);
    setExplanation(text);
    setLoadingExplanation(false);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* WebGPU Canvas */}
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block touch-none"
      />

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-50">
          <div className="max-w-md p-6 bg-red-900/20 border border-red-500 rounded-lg text-center">
            <h2 className="text-2xl font-bold text-red-500 mb-2">WebGPU Error</h2>
            <p className="text-gray-300 mb-4">{error}</p>
            <p className="text-sm text-gray-500">Please ensure you are using a compatible browser (Chrome 113+, Edge) and hardware acceleration is enabled.</p>
          </div>
        </div>
      )}

      {/* Interface */}
      {!error && (
        <>
          <Controls 
            params={params} 
            setParams={setParams} 
            onExplain={handleExplain}
            loading={loadingExplanation}
          />
          <GeminiPanel 
            content={explanation} 
            onClose={() => setExplanation(null)} 
          />
        </>
      )}
    </div>
  );
};

export default App;

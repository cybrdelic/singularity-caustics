
import React from 'react';
import { CatastropheType, SimulationParams } from '../types';
import { Settings, Info, Grid } from 'lucide-react';

interface ControlsProps {
  params: SimulationParams;
  setParams: (p: SimulationParams) => void;
  onExplain: () => void;
  loading: boolean;
}

export const Controls: React.FC<ControlsProps> = ({ params, setParams, onExplain, loading }) => {
  const handleChange = (key: keyof SimulationParams, value: any) => {
    setParams({ ...params, [key]: value });
  };

  return (
    <div className="absolute top-4 left-4 w-80 bg-black/80 backdrop-blur-md border border-white/10 p-6 rounded-xl text-white shadow-2xl z-10">
      <div className="flex items-center gap-2 mb-6 border-b border-white/10 pb-4">
        <Settings className="text-cyan-400" size={24} />
        <h1 className="text-xl font-bold tracking-tight">Settings</h1>
      </div>

      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">Simulation Type</label>
          <select 
            value={params.type}
            onChange={(e) => handleChange('type', e.target.value as CatastropheType)}
            className="w-full bg-white/5 border border-white/20 rounded-md p-2 text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
          >
            {Object.values(CatastropheType).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Surface Toggle */}
        <div className="flex items-center justify-between bg-white/5 p-3 rounded-lg border border-white/10">
          <div className="flex items-center gap-2">
            <Grid size={16} className="text-cyan-400" />
            <span className="text-sm font-medium">Show Surface Mesh</span>
          </div>
          <button 
            onClick={() => handleChange('showSurface', !params.showSurface)}
            className={`w-10 h-5 rounded-full relative transition-colors ${params.showSurface ? 'bg-cyan-600' : 'bg-gray-600'}`}
          >
            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${params.showSurface ? 'left-6' : 'left-1'}`} />
          </button>
        </div>

        <div>
          <label className="flex justify-between text-xs font-medium text-gray-400 mb-1">
            <span>Projection Distance</span>
            <span className="text-cyan-400 font-mono">{params.distortion.toFixed(2)}</span>
          </label>
          <input 
            type="range" min="0" max="2" step="0.01"
            value={params.distortion}
            onChange={(e) => handleChange('distortion', parseFloat(e.target.value))}
            className="w-full accent-cyan-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div>
          <label className="flex justify-between text-xs font-medium text-gray-400 mb-1">
            <span>Parameter A</span>
            <span className="text-pink-400 font-mono">{params.paramA.toFixed(2)}</span>
          </label>
          <input 
            type="range" min="-5" max="5" step="0.1"
            value={params.paramA}
            onChange={(e) => handleChange('paramA', parseFloat(e.target.value))}
            className="w-full accent-pink-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>

         <div>
          <label className="flex justify-between text-xs font-medium text-gray-400 mb-1">
            <span>Parameter B</span>
            <span className="text-purple-400 font-mono">{params.paramB.toFixed(2)}</span>
          </label>
          <input 
            type="range" min="-5" max="5" step="0.1"
            value={params.paramB}
            onChange={(e) => handleChange('paramB', parseFloat(e.target.value))}
            className="w-full accent-purple-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>
        
        <div>
           <label className="flex justify-between text-xs font-medium text-gray-400 mb-1">
            <span>Brightness</span>
             <span className="text-yellow-400 font-mono">{params.intensity.toFixed(1)}</span>
          </label>
          <input 
            type="range" min="0.1" max="5.0" step="0.1"
            value={params.intensity}
            onChange={(e) => handleChange('intensity', parseFloat(e.target.value))}
            className="w-full accent-yellow-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <button 
          onClick={onExplain}
          disabled={loading}
          className="w-full mt-4 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white p-3 rounded-lg font-medium transition-all shadow-lg hover:shadow-cyan-500/20 disabled:opacity-50"
        >
          {loading ? (
             <span className="animate-pulse">Processing...</span>
          ) : (
            <>
              <Info size={18} />
              <span>Explain Physics</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

import { CatastropheType, type SimulationParams } from '../types';

const about: Record<CatastropheType, string> = {
  [CatastropheType.Fold]: 'A family of rays folds over itself and concentrates along a line.',
  [CatastropheType.Cusp]: 'Two fold branches meet at a pointed tip. Sweep A or the projection distance to see the unfolding.',
  [CatastropheType.Swallowtail]: 'A higher-order deformation creates several fold branches. Sweep A and B to change how they meet.',
  [CatastropheType.EllipticUmbilic]: 'A cubic surface with threefold symmetry produces a three-branch pattern.',
  [CatastropheType.HyperbolicUmbilic]: 'A different cubic surface produces intersecting groups of folds.',
  [CatastropheType.Water]: 'Stacked moving waves bend rays into a changing network. This is a procedural surface, not a fluid solver.',
};

interface Props {
  params: SimulationParams;
  setParams: (params: SimulationParams) => void;
}

export function Controls({ params, setParams }: Props) {
  function change<K extends keyof SimulationParams>(key: K, value: SimulationParams[K]) {
    setParams({ ...params, [key]: value });
  }

  const sliders = [
    ['distortion', 'Projection distance', 0, 2, 0.01],
    ['paramA', 'Parameter A', -5, 5, 0.1],
    ['paramB', 'Parameter B', -5, 5, 0.1],
    ['intensity', 'Brightness', 0.1, 5, 0.1],
  ] as const;

  return (
    <aside className="panel" aria-label="Simulation controls">
      <span className="eyebrow">Optics study / 01</span>
      <h1>Singularity Caustics</h1>
      <label>Simulation type
        <select value={params.type} onChange={event => change('type', event.target.value as CatastropheType)}>
          {Object.values(CatastropheType).map(type => <option key={type}>{type}</option>)}
        </select>
      </label>
      {sliders.map(([key, label, min, max, step]) => (
        <label key={key}>
          <span>{label} <output>{params[key].toFixed(2)}</output></span>
          <input type="range" min={min} max={max} step={step} value={params[key]}
            onChange={event => change(key, event.target.valueAsNumber)} />
        </label>
      ))}
      <label className="checkbox">
        <input type="checkbox" checked={params.showSurface} onChange={event => change('showSurface', event.target.checked)} />
        Show surface mesh
      </label>
      <details>
        <summary>About this pattern</summary>
        <p>{about[params.type]}</p>
      </details>
    </aside>
  );
}

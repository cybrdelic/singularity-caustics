
export enum CatastropheType {
  Fold = 'Fold (A2)',
  Cusp = 'Cusp (A3)',
  Swallowtail = 'Swallowtail (A4)',
  EllipticUmbilic = 'Elliptic Umbilic (D4-)',
  HyperbolicUmbilic = 'Hyperbolic Umbilic (D4+)',
  Water = 'Deep Water Network'
}

export interface SimulationParams {
  type: CatastropheType;
  intensity: number;
  scale: number;
  paramA: number;
  paramB: number;
  distortion: number;
  pointCount: number;
  showSurface: boolean;
}

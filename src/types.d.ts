declare module "fastnoise-lite" {
  export default class FastNoiseLite {
    constructor(seed: number);
    static FractalType: { FBm: string };
    SetFrequency(v: number): void;
    SetFractalType(v: string): void;
    SetFractalOctaves(v: number): void;
    GetNoise(x: number, y: number): number;
  }
}

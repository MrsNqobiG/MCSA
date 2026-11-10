/** The security watchers' shared shapes (S1–S4). The config is config/security-watch.v0.json. */
export type Ev = { at: number; kind: string; key: string };
export type Method = 'ceiling' | 'ewma' | 'cusum' | 'iforest';
export type Flag = { at: number; key: string; kind: string; method: Method; value: number; limit: number };
export type WatchCfg = {
  bucketSeconds: number;
  ceilingPerBucket: Record<string, number>;
  ewma: { lambda: number; sigma: number; minSamples: number; floor: number };
  cusum: { k: number; h: number; minSamples: number; floorMean: number; floorSd: number };
  kinds: Record<string, string[]>;
  group?: { episodeBuckets?: number; threshold?: number; weights?: { kind: number; speed: number; rhythm: number; hours: number } };
  iforest: { trees: number; sample: number; threshold: number; nightHoursUtc: number[] };
};
export type Rng = () => number;

// The package ships no types. Only what pitch-shift.ts uses (README of signalsmith-stretch 1.3.2).
declare module "signalsmith-stretch" {
  type StretchNode = AudioWorkletNode & {
    /** Changes from now on; fields left out keep their value. */
    schedule: (change: { active?: boolean; semitones?: number }) => Promise<void>;
    start: () => Promise<void>;
    /** Seconds between the input and the output, for live input. */
    latency: () => Promise<number>;
  };
  type SignalsmithStretch = ((context: BaseAudioContext) => Promise<StretchNode>) & {
    /** Where the worklet loads the library from. Default: a blob: URL. */
    moduleUrl?: string;
  };
  const signalsmithStretch: SignalsmithStretch;
  // oxlint-disable-next-line import/no-default-export -- the library's own shape
  export default signalsmithStretch;
}

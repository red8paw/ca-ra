import workletUrl from "signalsmith-stretch?url";

declare global {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- declaration merging
  interface Navigator {
    /** Safari only. Its default for Web Audio is muted by the silent switch; an <audio> element isn't. */
    audioSession?: { type: string };
  }
}

/** The key goes from −6 to +6 semitones (D57). */
export const maxSemitones = 6;

export type PitchShift = {
  setSemitones: (semitones: number) => void;
  /** Seconds the sound comes out after `audio.currentTime`: the lyrics wait for it. */
  delay: number;
  close: () => Promise<void>;
};

// D57: with a CSP that blocks the WASM, the worklet never answers.
const timeout = (ms: number) =>
  new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("The pitch shift worklet did not load")), ms),
  );

/**
 * D57: routes the element through Signalsmith Stretch (WASM in an AudioWorklet). Call it from a click: browsers
 * start an AudioContext only after a user gesture. After this, the element plays only through the graph.
 */
export const createPitchShift = async (audio: HTMLMediaElement): Promise<PitchShift> => {
  if (navigator.audioSession) navigator.audioSession.type = "playback";
  const context = new AudioContext();
  try {
    const { default: signalsmithStretch } = await import("signalsmith-stretch");
    // Our own copy of the file: the default, a blob: URL, would need blob: in script-src.
    signalsmithStretch.moduleUrl = workletUrl;
    const stretch = await Promise.race([signalsmithStretch(context), timeout(10_000)]);
    const delay = await stretch.latency();
    await stretch.start();
    // Last, so a failure above leaves the element playing on its own.
    context.createMediaElementSource(audio).connect(stretch).connect(context.destination);
    // iOS stops the context after a call or Siri ("interrupted") and never restarts it. Play is a gesture: restart it.
    audio.addEventListener("play", () => void context.resume());
    return {
      setSemitones: (semitones) => void stretch.schedule({ semitones }),
      delay,
      close: () => context.close(),
    };
  } catch (error) {
    await context.close();
    throw error;
  }
};

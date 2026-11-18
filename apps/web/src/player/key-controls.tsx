import { useEffect, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { blurAfterMouseClick, segment, segmentGroup } from "../components/controls";
import { createPitchShift, maxSemitones, type PitchShift } from "./pitch-shift";

/**
 * D57: − / + change the key one semitone (−6 … +6). Each song starts in its own
 * key. The pitch shift loads on the first change, so a song that is never transposed doesn't download it.
 */
export const KeyControls = ({
  audioRef,
  delayRef,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  /** Set to the pitch shift's delay, for the lyrics. */
  delayRef: RefObject<number>;
}) => {
  const { t } = useTranslation();
  const [semitones, setSemitones] = useState(0);
  const [failed, setFailed] = useState(false);
  // The promise, not the result: a second click while it loads reuses it, and an unmount closes it either way.
  const pitchRef = useRef<Promise<PitchShift> | null>(null);

  useEffect(
    () => () => {
      pitchRef.current?.then((pitch) => pitch.close()).catch(() => {});
    },
    [],
  );

  // Every key, also those chosen while it loads, reaches the pitch shift in order: last one wins.
  useEffect(() => {
    pitchRef.current?.then(
      (pitch) => {
        delayRef.current = pitch.delay;
        pitch.setSemitones(semitones);
      },
      () => setFailed(true),
    );
  }, [semitones, delayRef]);

  const change = (next: number) => {
    const audio = audioRef.current;
    const clamped = Math.max(-maxSemitones, Math.min(maxSemitones, next));
    if (!audio || clamped === semitones) return;
    // In the click: browsers start an AudioContext only from a user gesture.
    pitchRef.current ??= createPitchShift(audio);
    setSemitones(clamped);
  };

  if (failed) return <p className="text-sm text-ink-muted">{t("player.key.unavailable")}</p>;

  // − and + as bold 16 px icons: the text characters were too small to see and hit.
  const button = (label: string, path: string, next: number) => (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        blurAfterMouseClick(event);
        change(next);
      }}
      className={segment}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        aria-hidden
      >
        <path d={path} />
      </svg>
    </button>
  );

  return (
    <fieldset className={`${segmentGroup} items-center`}>
      <legend className="sr-only">{t("player.key.title")}</legend>
      <span aria-hidden className="px-2 text-sm font-bold text-ink-muted">
        {t("player.key.title")}
      </span>
      {button(t("player.key.down"), "M5 12h14", semitones - 1)}
      <output className="w-8 text-center text-sm font-bold tabular-nums">
        {semitones > 0 ? `+${semitones}` : semitones}
      </output>
      {button(t("player.key.up"), "M12 5v14M5 12h14", semitones + 1)}
    </fieldset>
  );
};

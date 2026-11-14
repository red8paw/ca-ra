import type { LyricLine } from "@ca-ra/lyrics-core/synced-lyrics";
import { currentLineIndex } from "@ca-ra/lyrics-core/timeline";
import { useEffect, useState, type CSSProperties, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { formatTime } from "./format-time";

type Lines = readonly Pick<LyricLine, "start">[];

export const seekStepSeconds = 5;

/** Where ← / → (5 s) and ↑ / ↓ (the previous / next line) move the song from `now`. */
const keyTarget = (key: string, now: number, lines: Lines): number | undefined => {
  const line = currentLineIndex(lines, now);
  if (key === "ArrowLeft") return Math.max(0, now - seekStepSeconds);
  // The browser stops a seek at the end.
  if (key === "ArrowRight") return now + seekStepSeconds;
  // Before the first line or in it, ↑ goes to the song's start.
  if (key === "ArrowUp") return line > 0 ? lines[line - 1]?.start : 0;
  if (key === "ArrowDown") return lines[line + 1]?.start;
  return undefined;
};

const togglePlay = (audio: HTMLAudioElement) => {
  // A refused play() (autoplay rules) leaves the button on Play.
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
};

/** Play / pause, the time slider and the times. React state here changes ~4 times a second (timeupdate). */
export const PlaybackControls = ({
  audioRef,
  lines,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  /** The lyrics' lines, for ↑ / ↓. */
  lines: Lines;
}) => {
  const { t } = useTranslation();
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const controller = new AbortController();
    const { signal } = controller;
    // D42: while a new source loads, `currentTime` reads 0 and `duration` NaN: keep the last good values.
    audio.addEventListener(
      "timeupdate",
      () => {
        if (audio.readyState > HTMLMediaElement.HAVE_NOTHING) setTime(audio.currentTime);
      },
      { signal },
    );
    const readDuration = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    };
    // The metadata may have loaded before this effect ran.
    readDuration();
    audio.addEventListener("durationchange", readDuration, { signal });
    audio.addEventListener("play", () => setPlaying(true), { signal });
    audio.addEventListener("pause", () => setPlaying(false), { signal });
    // A new source (D42) pauses the element without a `pause` event; `canplay` plays it again.
    audio.addEventListener("emptied", () => setPlaying(false), { signal });

    // Space plays / pauses, arrows seek (keyTarget). Each key keeps its own meaning where it has one: typing in a field,
    // Space on a button or link (the timing editor taps Space on its own button, D51), arrows on the slider.
    // Modifiers are browser shortcuts (Shift+Space scrolls up); a held key would toggle again and again.
    window.addEventListener(
      "keydown",
      (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const keepsKey =
          target?.closest("input:not([type=range]), textarea, select, [contenteditable]") ||
          (event.key === " " && target?.closest("button, a")) ||
          (event.key !== " " && target?.closest("input[type=range]"));
        if (
          keepsKey ||
          event.repeat ||
          event.defaultPrevented ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        ) {
          return;
        }
        const seekTo = keyTarget(event.key, audio.currentTime, lines);
        if (event.key === " ") togglePlay(audio);
        // D42: no seek while a new source loads.
        else if (seekTo !== undefined && audio.readyState > HTMLMediaElement.HAVE_NOTHING) {
          audio.currentTime = seekTo;
        } else return;
        event.preventDefault();
      },
      { signal },
    );
    return () => controller.abort();
  }, [audioRef, lines]);

  const toggle = () => {
    if (audioRef.current) togglePlay(audioRef.current);
  };

  const seek = (seconds: number) => {
    const audio = audioRef.current;
    // D42: while a new source loads, switchSource restores the old time on `loadedmetadata`.
    if (!audio || audio.readyState === HTMLMediaElement.HAVE_NOTHING) return;
    audio.currentTime = seconds;
    setTime(seconds);
  };

  return (
    <div className="flex items-center gap-3 text-sm text-ink/70 tabular-nums">
      <button
        type="button"
        aria-label={playing ? t("player.pause") : t("player.play")}
        onClick={toggle}
        aria-keyshortcuts="Space"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg transition-transform active:scale-95"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
          {playing ? (
            <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
          ) : (
            <path d="M8 5.5v13l11-6.5z" />
          )}
        </svg>
      </button>
      <span>{formatTime(time)}</span>
      <input
        type="range"
        min={0}
        max={duration}
        step="any"
        value={time}
        onChange={(e) => seek(e.currentTarget.valueAsNumber)}
        aria-label={t("player.position")}
        aria-valuetext={`${formatTime(time)} / ${formatTime(duration)}`}
        // React's style type has no custom properties.
        style={{ "--progress": `${duration > 0 ? (time / duration) * 100 : 0}%` } as CSSProperties}
        className="time-slider min-w-0 flex-1"
      />
      <span>{formatTime(duration)}</span>
    </div>
  );
};

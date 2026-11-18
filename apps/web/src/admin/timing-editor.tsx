import type { AdminSong } from "@ca-ra/supabase-api";
import { retimeLine } from "@ca-ra/lyrics-core/retime";
import type { SyncedLyrics } from "@ca-ra/lyrics-core/synced-lyrics";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { usePlayback } from "../player/use-playback";
import { primaryButton } from "../components/controls";

// D51: the line plays from a little before it, slowly, so each word is easy to catch.
const leadInSeconds = 2;
const tapRate = 0.75;
// shortcut: one fixed reaction time for everyone; make it a setting if taps feel late or early.
const reactionSeconds = 0.1;

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;

type Tapping = { lineIndex: number; taps: number[] };

type LineTapperProps = {
  songId: string;
  lyrics: SyncedLyrics;
  onRetimed: (lyrics: SyncedLyrics) => void;
};

/** The lines with their start times; Re-tap plays one line and records a tap per word. */
const LineTapper = ({ songId, lyrics, onRetimed }: LineTapperProps) => {
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement>(null);
  const { sources } = usePlayback(songId);
  const [tapping, setTapping] = useState<Tapping | null>(null);
  const [badTaps, setBadTaps] = useState(false);
  const retapButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const tappedLine = useRef<number | null>(null);

  // When tapping ends, the Tap button goes away: give the focus back to the line's Re-tap button, so the next
  // Space doesn't land on the page (where it would play the review player).
  useEffect(() => {
    if (tapping !== null || tappedLine.current === null) return;
    retapButtons.current[tappedLine.current]?.focus();
    tappedLine.current = null;
  }, [tapping]);

  const start = (lineIndex: number) => {
    tappedLine.current = lineIndex;
    const audio = audioRef.current;
    const line = lyrics.lines[lineIndex];
    if (!audio || !line) return;
    audio.currentTime = Math.max(0, line.start - leadInSeconds);
    audio.playbackRate = tapRate; // preservesPitch is on by default: the voice stays natural
    void audio.play();
    setBadTaps(false);
    setTapping({ lineIndex, taps: [] });
  };

  const stop = () => {
    audioRef.current?.pause();
    setTapping(null);
  };

  const tap = () => {
    const audio = audioRef.current;
    const line = tapping && lyrics.lines[tapping.lineIndex];
    if (!audio || !tapping || !line) return;
    // Song time runs at tapRate, so the reaction time is shorter in song time.
    const taps = [...tapping.taps, Math.max(0, audio.currentTime - reactionSeconds * tapRate)];
    if (taps.length <= line.wordEndIndex - line.wordStartIndex) {
      setTapping({ ...tapping, taps });
      return;
    }
    stop();
    try {
      onRetimed(retimeLine(lyrics, tapping.lineIndex, taps));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      setBadTaps(true);
    }
  };

  // A button clicks on Space's keyup: the time the key is held would be in every tap. Tap on keydown.
  const onTapKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) tap();
  };

  const tappingLine = tapping && lyrics.lines[tapping.lineIndex];
  const nextWord = tappingLine && lyrics.words[tappingLine.wordStartIndex + tapping.taps.length];

  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- the admin listens to tap the words; the words are on screen */}
      <audio ref={audioRef} src={sources.data?.originalUrl} preload="auto" />
      {tappingLine && (
        <div className="rounded-lg border border-accent p-4">
          <p className="mb-3 text-lg">
            {lyrics.words
              .slice(tappingLine.wordStartIndex, tappingLine.wordEndIndex + 1)
              .map((word, i) => (
                <span
                  key={word.wordIndex}
                  className={i < (tapping?.taps.length ?? 0) ? "text-accent" : undefined}
                >
                  {i > 0 && " "}
                  {word.text}
                </span>
              ))}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              // Mounted when tapping starts: the focus moves here, so Space taps at once.
              ref={(button) => button?.focus()}
              onKeyDown={onTapKey}
              onPointerDown={tap}
              aria-describedby="timing-next-word"
              className="rounded-full border border-transparent bg-accent px-6 py-3 font-bold text-bg"
            >
              {t("admin.timing.tap")}
            </button>
            <button
              type="button"
              onClick={stop}
              className="rounded-lg border border-line px-4 py-2"
            >
              {t("admin.timing.cancel")}
            </button>
          </div>
          <p id="timing-next-word" className="mt-2 text-sm text-ink-muted">
            {nextWord && t("admin.timing.next", { word: nextWord.text })}
          </p>
        </div>
      )}
      {badTaps && (
        <p role="alert" className="text-danger">
          {t("admin.timing.badTaps")}
        </p>
      )}
      <ol className="divide-y divide-line">
        {lyrics.lines.map((line, index) => (
          <li key={index} className="flex items-center gap-3 py-1.5">
            <span className="w-14 shrink-0 text-sm text-ink-muted tabular-nums">
              {formatTime(line.start)}
            </span>
            <span className="min-w-0 flex-1">{line.text}</span>
            <button
              type="button"
              ref={(button) => {
                retapButtons.current[index] = button;
              }}
              onClick={() => start(index)}
              disabled={tapping !== null || !sources.data}
              aria-label={t("admin.timing.retapLine", { line: line.text })}
              className="shrink-0 rounded-lg border border-line px-3 py-1 text-sm disabled:opacity-60"
            >
              {t("admin.timing.retap")}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
};

const ReviewTimingEditor = ({ song }: { song: AdminSong }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { lyrics } = usePlayback(song.id);
  // Edits stay here until saved: several lines can be re-tapped, then saved as one file.
  const [edited, setEdited] = useState<SyncedLyrics | null>(null);
  const save = useMutation({
    mutationFn: (syncedLyrics: SyncedLyrics) =>
      api.saveSyncedLyrics({ songId: song.id, syncedLyrics }),
    onSuccess: async () => {
      setEdited(null);
      // The song points to a new file: new signed URLs, and the review player loads it.
      await queryClient.invalidateQueries({ queryKey: ["playback-sources", song.id] });
    },
  });

  const current = edited ?? lyrics.data;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">{t("admin.timing.title")}</h2>
      <p className="text-sm text-ink-muted">{t("admin.timing.help")}</p>
      {lyrics.isError && (
        <p role="alert" className="text-danger">
          {t("admin.song.playerError")}
        </p>
      )}
      {current && (
        <LineTapper
          songId={song.id}
          lyrics={current}
          onRetimed={(retimed) => {
            setEdited(retimed);
            save.reset();
          }}
        />
      )}
      {edited && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => save.mutate(edited)}
            disabled={save.isPending}
            className={primaryButton}
          >
            {t("admin.timing.save")}
          </button>
          <button
            type="button"
            onClick={() => setEdited(null)}
            className="rounded-lg border border-line px-4 py-2"
          >
            {t("admin.timing.discard")}
          </button>
        </div>
      )}
      {/* Always in the page: a live region added with its text isn't announced. */}
      <output className="block text-success empty:hidden">
        {save.isSuccess && t("admin.timing.saved")}
      </output>
      {save.isError && (
        <p role="alert" className="text-danger">
          {t("admin.timing.saveError")}
        </p>
      )}
    </section>
  );
};

/** Fix the word timings of a song in review, line by line (D51). Other stages have no files to load. */
export const TimingEditor = ({ song }: { song: AdminSong }) =>
  song.stage === "review" ? <ReviewTimingEditor song={song} /> : null;

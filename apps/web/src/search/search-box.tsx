import type { Song } from "@ca-ra/supabase-api";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Fragment,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useTranslation } from "react-i18next";
import { songsQuery } from "../songs/songs-query";
import { Thumbnail } from "../songs/thumbnail";
import { isTyping } from "../components/controls";
import { highlight } from "./highlight";
import { RequestSong } from "./request-song";
import { createSongSearch } from "./song-search";

// Enough to choose from, and the DOM stays small with 1000 songs.
const maxOptions = 8;

const Highlighted = ({ text, terms }: { text: string; terms: string[] }) => (
  <>
    {highlight(text, terms).map((part, i) =>
      // The parts of one text never move, so the index is a stable key.
      part.match ? (
        // D66: a yellow marker over the matched letters; ink text on it in both themes.
        <mark key={i} className="bg-yellow text-on-pop">
          {part.text}
        </mark>
      ) : (
        <Fragment key={i}>{part.text}</Fragment>
      ),
    )}
  </>
);

type SearchBoxProps = {
  /** The query from the URL when the page opens. */
  initialQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Instead of opening the song: a room adds it to its queue (D62), and the box clears for the next one. */
  onChoose?: (song: Song) => void;
};

/** A combobox (WAI-ARIA list autocomplete): the focus stays in the input, arrows move the active song. */
export const SearchBox = ({ initialQuery = "", onQueryChange, onChoose }: SearchBoxProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  // INTERVIEW: derived from server data → derive it in Query's select, not useMemo. No dependency list to get wrong.
  // `select` builds the index once per song list: Query keeps the result until the data changes.
  const { data: search } = useQuery({ ...songsQuery, select: createSongSearch });

  // The input updates on every key; the results follow when React has time (D23).
  const [query, setQuery] = useState(initialQuery);
  // INTERVIEW: the input is urgent (every key shows at once); the search results are not, so React may delay them.
  const deferredQuery = useDeferredValue(query);
  // useMemo: the urgent render on each key keeps the old deferred query, so it must not search again.
  // INTERVIEW: the one useMemo kept: the urgent render has the OLD deferredQuery, so without memo it would search again for nothing.
  const matches = useMemo(
    () => search?.(deferredQuery).slice(0, maxOptions) ?? [],
    [search, deferredQuery],
  );

  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" focuses the search from anywhere on the page (as on GitHub and YouTube), unless the user is typing.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== "/" ||
        isTyping(event.target) ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [active, setActive] = useState({ query: "", index: 0 });
  // New results start on the first song, so Enter opens the best match.
  const activeIndex = active.query === deferredQuery ? active.index : 0;
  const expanded = open && matches.length > 0;
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const change = (value: string) => {
    setQuery(value);
    setOpen(true);
    onQueryChange?.(value);
  };

  const choose = (song: Song) => {
    if (onChoose) {
      onChoose(song);
      change("");
    } else {
      void navigate({ to: "/songs/$songId", params: { songId: song.id } });
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (matches.length === 0) return;
        event.preventDefault(); // keep the caret where it is
        const step = event.key === "ArrowDown" ? 1 : -1;
        // Closed: open on the first song. Open: move, wrapping at both ends.
        const index = expanded ? (activeIndex + step + matches.length) % matches.length : 0;
        setOpen(true);
        setActive({ query: deferredQuery, index });
        return;
      }
      case "Enter": {
        const match = expanded ? matches[activeIndex] : undefined;
        if (match) choose(match.song);
        return;
      }
      case "Escape":
        // First Escape closes the list, the second clears the input.
        if (expanded) setOpen(false);
        else change("");
    }
  };

  const noResults = search !== undefined && deferredQuery.trim() !== "" && matches.length === 0;

  return (
    <div className="relative mb-6">
      <label htmlFor={`${id}-input`} className="sr-only">
        {t("search.label")}
      </label>
      <input
        id={`${id}-input`}
        type="text"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={expanded ? optionId(activeIndex) : undefined}
        autoComplete="off"
        enterKeyHint="search"
        aria-keyshortcuts="/"
        spellCheck={false}
        placeholder={t("search.placeholder")}
        value={query}
        onChange={(event) => change(event.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        ref={inputRef}
        // D66: an ink frame with a hard shadow. Focused, the shadow turns accent pink instead of the dashed ring (the
        // two overlap here); the accent keeps 4.5:1 on the paper, so the focus stays clear.
        className="h-14 w-full border-2 border-ink bg-surface pr-12 pl-12 text-lg shadow-hard transition-shadow placeholder:text-ink-muted focus:shadow-[6px_6px_0_var(--color-accent)] focus-visible:outline-none"
      />
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-4 left-4 size-6 text-ink-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      {query && (
        <button
          type="button"
          aria-label={t("search.clear")}
          // Keep the focus (and a phone's keyboard) in the input; the click puts it back for keyboard users.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            change("");
            inputRef.current?.focus();
          }}
          className="absolute top-2 right-2 grid size-10 place-items-center text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
      {/* oxlint-disable jsx-a11y/prefer-tag-over-role, jsx-a11y/interactive-supports-focus, jsx-a11y/click-events-have-key-events -- focus and keys stay in the input (aria-activedescendant); <datalist> can't hold markup */}
      {expanded && (
        <div
          id={listId}
          role="listbox"
          aria-label={t("search.results")}
          // Keep the focus in the input, so blur doesn't close the list before the click lands.
          onMouseDown={(event) => event.preventDefault()}
          // p-1.5 and the gap: the ink-filled active song never touches the ink border (they would merge).
          className="absolute z-10 mt-3 grid w-full gap-1 overflow-hidden border-2 border-ink bg-surface p-1.5 shadow-hard"
        >
          {matches.map((match, index) => (
            <div
              key={match.song.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              onClick={() => choose(match.song)}
              // The active song is filled with ink (the arrows and Enter act on it); hover is a light tint.
              className="group flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-ink/5 aria-selected:bg-ink aria-selected:text-bg"
            >
              <Thumbnail
                thumbnail={match.song.thumbnail}
                sizes="64px"
                className="w-16 border-2 border-ink group-aria-selected:border-bg"
              />
              <span className="min-w-0">
                <span className="block truncate font-bold">
                  <Highlighted text={match.song.title} terms={match.terms} />
                </span>
                <span className="block truncate text-sm text-ink-muted group-aria-selected:text-bg/75">
                  <Highlighted text={match.song.artist} terms={match.terms} />
                </span>
              </span>
            </div>
          ))}
        </div>
      )}
      {/* oxlint-enable jsx-a11y/prefer-tag-over-role, jsx-a11y/interactive-supports-focus, jsx-a11y/click-events-have-key-events */}
      {/* <output> is a live region (role status). Always in the DOM, so screen readers announce the message. */}
      {/* D66: in the accent colour with an icon, so it's noticed; the request form follows it. */}
      <output className="mt-4 flex items-center gap-2 font-bold text-accent empty:hidden">
        {noResults ? (
          <>
            <svg
              viewBox="0 0 24 24"
              className="size-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5M8.5 8.5l5 5M13.5 8.5l-5 5" />
            </svg>
            {t("search.noResults", { query: deferredQuery.trim() })}
          </>
        ) : null}
      </output>
      {/* Not in a room: there the search fills the queue, and the form would push the queue away. */}
      {noResults && !onChoose && <RequestSong />}
    </div>
  );
};

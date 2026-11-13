import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Fragment, useDeferredValue, useId, useMemo, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { highlight } from "./highlight";
import { createSongSearch } from "./song-search";

// Enough to choose from, and the DOM stays small with 1000 songs.
const maxOptions = 8;

const Highlighted = ({ text, terms }: { text: string; terms: string[] }) => (
  <>
    {highlight(text, terms).map((part, i) =>
      // The parts of one text never move, so the index is a stable key.
      part.match ? (
        <mark key={i} className="bg-transparent text-accent">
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
  initialQuery: string;
  onQueryChange: (query: string) => void;
};

/** A combobox (WAI-ARIA list autocomplete): the focus stays in the input, arrows move the active song. */
export const SearchBox = ({ initialQuery, onQueryChange }: SearchBoxProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  const songs = useQuery({ queryKey: ["songs"], queryFn: api.listSongs });
  const search = useMemo(() => songs.data && createSongSearch(songs.data), [songs.data]);

  // The input updates on every key; the results follow when React has time (D23).
  const [query, setQuery] = useState(initialQuery);
  const deferredQuery = useDeferredValue(query);
  const matches = useMemo(
    () => search?.(deferredQuery).slice(0, maxOptions) ?? [],
    [search, deferredQuery],
  );

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState({ query: "", index: 0 });
  // New results start on the first song, so Enter opens the best match.
  const activeIndex = active.query === deferredQuery ? active.index : 0;
  const expanded = open && matches.length > 0;
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const change = (value: string) => {
    setQuery(value);
    setOpen(true);
    onQueryChange(value);
  };

  const choose = (songId: string) => void navigate({ to: "/songs/$songId", params: { songId } });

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
        if (match) choose(match.song.id);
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
        spellCheck={false}
        placeholder={t("search.placeholder")}
        value={query}
        onChange={(event) => change(event.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="w-full rounded-lg border border-line bg-surface px-4 py-3 placeholder:text-ink-muted focus:border-accent focus:outline-none"
      />
      {/* oxlint-disable jsx-a11y/prefer-tag-over-role, jsx-a11y/interactive-supports-focus, jsx-a11y/click-events-have-key-events -- focus and keys stay in the input (aria-activedescendant); <datalist> can't hold markup */}
      {expanded && (
        <div
          id={listId}
          role="listbox"
          aria-label={t("search.results")}
          // Keep the focus in the input, so blur doesn't close the list before the click lands.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-line bg-surface"
        >
          {matches.map((match, index) => (
            <div
              key={match.song.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              onClick={() => choose(match.song.id)}
              className="cursor-pointer px-4 py-2 aria-selected:bg-line"
            >
              <span className="block font-medium">
                <Highlighted text={match.song.title} terms={match.terms} />
              </span>
              <span className="block text-sm text-ink-muted">
                <Highlighted text={match.song.artist} terms={match.terms} />
              </span>
            </div>
          ))}
        </div>
      )}
      {/* oxlint-enable jsx-a11y/prefer-tag-over-role, jsx-a11y/interactive-supports-focus, jsx-a11y/click-events-have-key-events */}
      {/* <output> is a live region (role status). Always in the DOM, so screen readers announce the message. */}
      <output className="mt-3 block empty:hidden">
        {noResults && (
          <>
            <span className="block">{t("search.noResults", { query: deferredQuery.trim() })}</span>
            {/* shortcut: requestSong needs a signed-in user and a YouTube id; wire it in the auth slice (D43). */}
            <button type="button" disabled className="mt-2 block text-ink-muted">
              {t("search.request")}
            </button>
          </>
        )}
      </output>
    </div>
  );
};

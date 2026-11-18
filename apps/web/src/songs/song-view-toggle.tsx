import { useTranslation } from "react-i18next";
import { iconButton } from "../components/controls";
import { songViews, type SongView } from "./song-view";

const icons: Record<SongView, string> = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  list: "M4 6h16M4 12h16M4 18h16",
};

/** Two icon buttons: songs as a grid of cards or a list of rows (D60). */
export const SongViewToggle = ({
  view,
  onChange,
}: {
  view: SongView;
  onChange: (view: SongView) => void;
}) => {
  const { t } = useTranslation();
  return (
    <fieldset className="flex gap-1">
      <legend className="sr-only">{t("songs.view")}</legend>
      {songViews.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={view === option}
          aria-label={t(`songs.views.${option}`)}
          onClick={() => onChange(option)}
          className={`${iconButton} aria-pressed:bg-ink aria-pressed:text-bg`}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d={icons[option]} />
          </svg>
        </button>
      ))}
    </fieldset>
  );
};

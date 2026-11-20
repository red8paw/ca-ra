import { languages, type SongInfo } from "@ca-ra/supabase-api";
import { useTranslation } from "react-i18next";
import { field, fieldLabel, primaryButton } from "../../components/controls";
import { RequiredMark } from "../../components/required-mark";

type SongInfoFormProps = {
  defaultValues?: SongInfo;
  submitLabel: string;
  pending: boolean;
  onSubmit: (form: FormData) => void;
};

export const SongInfoForm = ({
  defaultValues,
  submitLabel,
  pending,
  onSubmit,
}: SongInfoFormProps) => {
  const { t } = useTranslation();

  return (
    // A container query: in the song page's half-width card the window is wide, but the card isn't.
    <div className="@container">
      <form
        className="mt-3 grid gap-3 @md:grid-cols-2 @md:items-end @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(new FormData(e.currentTarget));
        }}
      >
        <label className={fieldLabel}>
          <span>
            {t("admin.songInfo.title")}
            <RequiredMark />
          </span>
          <input
            name="title"
            defaultValue={defaultValues?.title}
            required
            autoComplete="off"
            className={field}
          />
        </label>
        <label className={fieldLabel}>
          <span>
            {t("admin.songInfo.artist")}
            <RequiredMark />
          </span>
          <input
            name="artist"
            defaultValue={defaultValues?.artist}
            required
            autoComplete="off"
            className={field}
          />
        </label>
        <label className={fieldLabel}>
          {t("admin.songInfo.language")}
          <select name="language" defaultValue={defaultValues?.language} className={field}>
            {languages.map((language) => (
              <option key={language} value={language}>
                {t(`admin.songInfo.languages.${language}`)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className={`${primaryButton} h-11 justify-self-start`}
        >
          {submitLabel}
        </button>
      </form>
    </div>
  );
};

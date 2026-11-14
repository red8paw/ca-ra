import { languages } from "@ca-ra/supabase-api";
import { useTranslation } from "react-i18next";

type SongInfoFormProps = {
  submitLabel: string;
  pending: boolean;
  onSubmit: (form: FormData) => void;
};

export const SongInfoForm = ({ submitLabel, pending, onSubmit }: SongInfoFormProps) => {
  const { t } = useTranslation();
  const field = "rounded border border-line bg-surface px-2 py-1 text-ink";

  return (
    <form
      className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(new FormData(e.currentTarget));
      }}
    >
      <label className="grid gap-1 text-sm">
        {t("admin.songInfo.title")}
        <input name="title" required autoComplete="off" className={field} />
      </label>
      <label className="grid gap-1 text-sm">
        {t("admin.songInfo.artist")}
        <input name="artist" required autoComplete="off" className={field} />
      </label>
      <label className="grid gap-1 text-sm">
        {t("admin.songInfo.language")}
        <select name="language" className={field}>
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
        className="rounded-lg bg-accent px-4 py-2 font-medium text-bg disabled:opacity-60"
      >
        {submitLabel}
      </button>
    </form>
  );
};

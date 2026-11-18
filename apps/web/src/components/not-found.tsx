import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { primaryButton } from "./controls";

/** A page or a song that doesn't exist, with the way back. */
export const NotFound = ({ title }: { title: string }) => {
  const { t } = useTranslation();
  return (
    <div className="grid justify-items-center gap-4 py-24 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <Link to="/" className={primaryButton}>
        {t("player.backToSongs")}
      </Link>
    </div>
  );
};

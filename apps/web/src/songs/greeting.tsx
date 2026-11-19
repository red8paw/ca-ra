import { Trans } from "react-i18next";
import { useProfile } from "../auth/use-profile";
import { highlight } from "../components/controls";

/** "Hi Sam Doan," above the home page's title: the full name Google gives (D78). No name: nothing. */
export const Greeting = () => {
  const name = useProfile().data?.name;
  if (!name) return null;
  return (
    <p className="mb-4 text-xl font-bold sm:text-2xl">
      <Trans
        i18nKey="songs.greeting"
        values={{ name }}
        components={{ mark: <mark className={highlight} /> }}
      />
    </p>
  );
};

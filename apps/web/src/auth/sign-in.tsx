import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Trans, useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Alert } from "../components/alert";
import { GoogleButton } from "../components/google-button";
import { LogoMark } from "../components/logo-mark";
import { Circle, Squiggle, Stripes, Triangle } from "../components/memphis-shapes";
import { clearBootDarkMark } from "../ui/theme";
import { profileKey } from "./use-profile";

// D66: the singing chicken on a Memphis scene. Static, so built once (no props, no state).
const heroArt = (
  <div aria-hidden className="relative mx-auto aspect-square w-60 sm:w-72 lg:w-full lg:max-w-sm">
    <Circle className="absolute top-0 right-0 size-[70%] bg-yellow" />
    <Stripes className="absolute bottom-[4%] -left-[2%] h-[38%] w-[16%] -rotate-12" />
    <Triangle className="absolute -top-[4%] left-[6%] size-[22%] -rotate-12 bg-teal motion-safe:animate-float" />
    <Squiggle className="absolute right-[2%] bottom-[2%] w-[38%] text-coral motion-safe:animate-float motion-safe:[animation-delay:-3.5s]" />
    <div className="absolute inset-[14%] grid place-items-center rounded-full border-4 border-ink bg-surface shadow-hard-lg">
      <LogoMark className="w-[68%] origin-bottom text-pink motion-safe:animate-wiggle" />
    </div>
    <Circle className="absolute top-[12%] right-[4%] size-[9%] bg-periwinkle" />
  </div>
);

// One Memphis colour, tilt and entrance delay per card; ink text on every colour (on-pop keeps 4.5:1).
const features = [
  {
    key: "lyrics",
    look: "bg-pink -rotate-1 sm:-rotate-2",
    icon: <path d="M4 6h16M4 12h10M4 18h13" />,
  },
  {
    key: "sound",
    look: "bg-yellow rotate-1 sm:translate-y-3 [animation-delay:120ms]",
    icon: (
      <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
    ),
  },
  {
    key: "languages",
    look: "bg-teal -rotate-1 [animation-delay:240ms]",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </>
    ),
  },
] as const;

/** Signed out, every page shows this (D16): what ca-ra is, and the one action, Sign in with Google. */
export const SignIn = () => {
  const { t } = useTranslation();
  // A signed-out visitor on a song link: the sign-in page follows the theme, not the player's dark (D54).
  useEffect(clearBootDarkMark, []);
  const queryClient = useQueryClient();
  // Supabase leaves the page for Google and comes back to this URL; the fake signs in at once.
  const signIn = useMutation({
    mutationFn: () => api.signIn(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileKey }),
  });

  return (
    // overflow-x-clip: the shapes may stick out of the column, never out of a phone's screen.
    <section className="overflow-x-clip pb-12">
      <div className="grid items-center gap-10 py-6 sm:py-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div className="grid justify-items-start gap-6">
          <p className="text-sm font-bold tracking-[0.18em] text-accent uppercase">
            {t("auth.eyebrow")}
          </p>
          <h1 className="text-5xl leading-[1.1] font-black tracking-tight text-balance uppercase sm:text-7xl">
            <Trans
              i18nKey="auth.title"
              components={{
                mark: (
                  <mark className="mx-1 inline-block -rotate-3 bg-yellow px-3 pt-[0.12em] leading-[0.9] text-on-pop shadow-hard" />
                ),
              }}
            />
          </h1>
          <p className="max-w-md text-lg text-pretty text-ink-muted sm:text-xl">
            {t("auth.pitch")}
          </p>
          <GoogleButton
            onClick={() => signIn.mutate()}
            disabled={signIn.isPending}
            aria-busy={signIn.isPending}
          >
            {signIn.isPending ? t("auth.signingIn") : t("auth.signIn")}
          </GoogleButton>
          {signIn.isError ? (
            <Alert title={t("auth.signInError.title")}>{t("auth.signInError.hint")}</Alert>
          ) : null}
        </div>
        {/* On a phone the art comes first, smaller: the welcome, then the text. */}
        <div className="-order-1 lg:order-none">{heroArt}</div>
      </div>
      <ul className="mt-8 grid gap-6 px-1 sm:mt-14 sm:px-0 sm:grid-cols-3 sm:gap-8">
        {features.map(({ key, look, icon }) => (
          <li
            key={key}
            className={`flex items-start gap-3 border-2 border-ink p-5 text-on-pop shadow-hard motion-safe:animate-pop-in ${look}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="mt-0.5 size-6 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              {icon}
            </svg>
            <span className="text-lg leading-snug font-bold text-pretty">
              {t(`auth.features.${key}`)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

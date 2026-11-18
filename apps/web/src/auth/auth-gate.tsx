import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { profileKey, useProfile } from "./use-profile";
import { MicIcon } from "../components/mic-icon";
import { clearBootDarkMark } from "../ui/theme";

const SignIn = () => {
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
    <section className="relative grid justify-items-center py-12 text-center sm:py-20">
      {/* A warm glow behind the welcome, in the accent colour. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -z-10 size-[32rem] max-w-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--color-accent)_22%,transparent),transparent)]"
      />
      <MicIcon className="mb-6 size-16 text-accent" />
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{t("auth.title")}</h1>
      <p className="mt-4 max-w-md text-lg text-ink-muted">{t("auth.pitch")}</p>
      <button
        type="button"
        onClick={() => signIn.mutate()}
        disabled={signIn.isPending}
        // Google's sign-in button style: white, with the "G". Not theme colours (D54): Google's own.
        className="mt-8 flex items-center gap-3 rounded-full border border-[#747775] bg-[#fff] px-6 py-3 font-medium text-[#1f1f1f] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
      >
        <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
          <path
            fill="#EA4335"
            d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"
          />
          <path
            fill="#FBBC05"
            d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6.1z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"
          />
        </svg>
        {t("auth.signIn")}
      </button>
      {signIn.isError && (
        <p role="alert" className="mt-4 text-danger">
          {t("auth.signInError")}
        </p>
      )}
      <ul className="mt-12 grid gap-3 text-left text-sm text-ink-muted sm:grid-cols-3 sm:gap-6">
        {(["lyrics", "sound", "languages"] as const).map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />
            {t(`auth.features.${feature}`)}
          </li>
        ))}
      </ul>
    </section>
  );
};

/** Signed out, every page shows the sign-in screen (D16). RLS is the real guard; this is the UI. */
export const AuthGate = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const profile = useProfile();

  // Data first: a failed background check keeps the old answer, and the page (and the song) stay.
  if (profile.data) return children;
  if (profile.data === null) return <SignIn />;
  if (profile.isError)
    return (
      <p role="alert" className="text-danger">
        {t("auth.loadError")}
      </p>
    );
  // Still loading. The session is in localStorage, so this is short.
  return null;
};

export const SignOutButton = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const profile = useProfile();
  // resetQueries drops every cached answer, so nothing of this user stays in memory.
  const signOut = useMutation({
    mutationFn: () => api.signOut(),
    onSuccess: () => queryClient.resetQueries(),
  });

  if (!profile.data) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => signOut.mutate()}
        disabled={signOut.isPending}
        className="rounded-full px-3 py-1.5 text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink disabled:opacity-60"
      >
        {t("auth.signOut")}
      </button>
      {/* supabase-js keeps the session when the request fails (offline): say so, don't look signed out. */}
      {signOut.isError && (
        <p role="alert" className="basis-full text-right whitespace-normal text-danger">
          {t("auth.signOutError")}
        </p>
      )}
    </>
  );
};

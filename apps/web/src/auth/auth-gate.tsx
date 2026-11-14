import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";

const profileKey = ["profile"];

// `() => api.x()` looks the method up at call time, so a test can spy on it after the first render (D39).
const useProfile = () => useQuery({ queryKey: profileKey, queryFn: () => api.getCurrentProfile() });

const SignIn = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // Supabase leaves the page for Google and comes back to this URL; the fake signs in at once.
  const signIn = useMutation({
    mutationFn: () => api.signIn(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileKey }),
  });

  return (
    <section className="py-12 text-center">
      <h1 className="mb-6 text-2xl font-bold">{t("auth.title")}</h1>
      <button
        type="button"
        onClick={() => signIn.mutate()}
        disabled={signIn.isPending}
        className="rounded-lg bg-accent px-5 py-3 font-medium text-bg disabled:opacity-60"
      >
        {t("auth.signIn")}
      </button>
      {signIn.isError && (
        <p role="alert" className="mt-4">
          {t("auth.signInError")}
        </p>
      )}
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
  if (profile.isError) return <p role="alert">{t("auth.loadError")}</p>;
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
        className="text-ink-muted"
      >
        {t("auth.signOut")}
      </button>
      {/* supabase-js keeps the session when the request fails (offline): say so, don't look signed out. */}
      {signOut.isError && <p role="alert">{t("auth.signOutError")}</p>}
    </>
  );
};

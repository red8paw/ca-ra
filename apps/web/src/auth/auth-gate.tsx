import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/api";
import { Alert } from "../components/alert";
import { secondaryButton } from "../components/controls";
import { SignIn } from "./sign-in";
import { useProfile } from "./use-profile";

/** Signed out, every page shows the sign-in screen (D16). RLS is the real guard; this is the UI. */
export const AuthGate = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const profile = useProfile();

  // Data first: a failed background check keeps the old answer, and the page (and the song) stay.
  if (profile.data) return children;
  if (profile.data === null) return <SignIn />;
  if (profile.isError)
    return (
      <div className="grid justify-items-center py-16">
        <Alert
          title={t("auth.loadError.title")}
          action={
            <button
              type="button"
              onClick={() => void profile.refetch()}
              disabled={profile.isFetching}
              className={secondaryButton}
            >
              {t("auth.tryAgain")}
            </button>
          }
        >
          {t("auth.loadError.hint")}
        </Alert>
      </div>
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

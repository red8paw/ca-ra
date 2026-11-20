import { useQuery } from "@tanstack/react-query";
import { api } from "../api/api";

export const profileKey = ["profile"];

// `() => api.x()` looks the method up at call time, so a test can spy on it after the first render (D39).
export const useProfile = () =>
  // INTERVIEW: staleTime 0 on purpose (D80): a refetch on tab focus is how this tab learns it was signed out in another tab.
  useQuery({ queryKey: profileKey, queryFn: () => api.getCurrentProfile() });

/** The UI's check only; RLS is the real guard (D47). Admin queries wait for it, so a user never sends them. */
export const useIsAdmin = () => useProfile().data?.role === "admin";

import { useQuery } from "@tanstack/react-query";
import { api } from "../api/api";

export const profileKey = ["profile"];

// `() => api.x()` looks the method up at call time, so a test can spy on it after the first render (D39).
export const useProfile = () =>
  useQuery({ queryKey: profileKey, queryFn: () => api.getCurrentProfile() });

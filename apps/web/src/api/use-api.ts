import type { Api } from "@ca-ra/supabase-api";
import { createContext, use } from "react";

// The app gets its Api from here, so tests and dev can pass the fake (D28).
export const ApiContext = createContext<Api | null>(null);

export const useApi = (): Api => {
  const api = use(ApiContext);
  if (!api) throw new Error("useApi must be used inside <ApiProvider>");
  return api;
};

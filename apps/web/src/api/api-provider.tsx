import type { Api } from "@ca-ra/supabase-api";
import type { ReactNode } from "react";
import { ApiContext } from "./use-api";

export const ApiProvider = ({ api, children }: { api: Api; children: ReactNode }) => (
  <ApiContext value={api}>{children}</ApiContext>
);

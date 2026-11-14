import { ApiError } from "@ca-ra/supabase-api";

/**
 * TanStack Query's `retry`. An ApiError is the server's answer (signed out, forbidden, not found):
 * asking again gives the same answer. Network and server errors get 3 more tries.
 */
export const retry = (failureCount: number, error: Error) =>
  !(error instanceof ApiError) && failureCount < 3;

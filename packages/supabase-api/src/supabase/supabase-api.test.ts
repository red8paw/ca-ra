import { PostgrestError } from "@supabase/supabase-js";
import { describe, expect, test } from "vitest";
import { ApiError } from "../api";
import { toApiError } from "./supabase-api";

const postgrestError = (code: string) =>
  new PostgrestError({ code, message: code, details: "", hint: "" });

describe("toApiError", () => {
  test.each([
    ["42501", 401, "unauthenticated"],
    ["PGRST301", 401, "unauthenticated"],
    ["42501", 403, "forbidden"],
    ["PT403", 403, "forbidden"],
    ["PT404", 404, "not_found"],
    ["PT409", 409, "conflict"],
    ["23505", 409, "conflict"],
    ["23514", 400, "invalid_input"],
    ["PT422", 422, "invalid_input"],
  ])("%s (HTTP %i) → %s", (code, status, apiCode) => {
    expect(toApiError(postgrestError(code), status)).toMatchObject({ code: apiCode });
  });

  test.each([
    ["an unknown function", "PGRST202", 404],
    ["a bad query", "PGRST100", 400],
    ["a server error", "XX000", 500],
  ])("%s is a bug, not an ApiError", (_, code, status) => {
    expect(toApiError(postgrestError(code), status)).not.toBeInstanceOf(ApiError);
  });
});

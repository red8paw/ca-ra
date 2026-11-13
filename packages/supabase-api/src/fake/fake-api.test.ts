import { expect, test } from "vitest";
import { createFakeApi } from "./fake-api";

// The shared rules are in ../contract.test.ts. Only the fake signs in without Google.

test("signIn signs in as a user, signOut signs out", async () => {
  const api = createFakeApi();

  await api.signIn();
  expect(await api.getCurrentProfile()).toMatchObject({ role: "user" });

  await api.signOut();
  expect(await api.getCurrentProfile()).toBeNull();
});

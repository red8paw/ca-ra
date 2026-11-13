import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
// Components need an initialised i18n; jsdom's browser language is en-US, so tests render English.
import "../i18n/i18n";

// Testing Library only auto-cleans when Vitest globals are on; we import explicitly instead.
afterEach(cleanup);

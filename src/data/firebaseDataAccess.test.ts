import { screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { renderAt } from "../test/renderAt.tsx";
import { createFirebaseDataAccess } from "./firebaseDataAccess.ts";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("Nannies shows an error when the settings are missing", async () => {
  renderAt(
    "/nannies",
    createFirebaseDataAccess({ apiKey: undefined, databaseURL: undefined }),
  );

  expect(await screen.findByRole("alert")).toBeDefined();
  expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
});

test("Nannies shows an error when the database does not answer in time", async () => {
  renderAt(
    "/nannies",
    createFirebaseDataAccess(
      { apiKey: "test", databaseURL: "http://127.0.0.1:1?ns=test" },
      50,
    ),
  );

  expect(screen.getByRole("status")).toBeDefined();
  expect(await screen.findByRole("alert")).toBeDefined();
  expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
});

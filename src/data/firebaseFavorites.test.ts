import { screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { deleteApp, getApps } from "firebase/app";
import { toast } from "react-hot-toast";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createDataAccessWithUser } from "../test/account.ts";
import { startDatabaseServer } from "../test/databaseServer.ts";
import { findHeart, heartState } from "../test/heart.ts";
import { anna } from "../test/nanniesPage.ts";
import { renderAt } from "../test/renderAt.tsx";
import type { DataAccess } from "./dataAccess.ts";
import { createFirebaseDataAccess } from "./firebaseDataAccess.ts";

type DatabaseServer = Awaited<ReturnType<typeof startDatabaseServer>>;

const WRITE_ERROR = /^Could not update Favorites/;

let server: DatabaseServer;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(async () => {
  await Promise.all(getApps().map(deleteApp));
  await server.stop();
  vi.restoreAllMocks();
  // Toasts live outside of React.
  toast.remove();
});

/** Shows Anna's heart after the real SDK has loaded the favorites. */
async function renderHeart(isSaved: boolean, timeoutMs: number) {
  server = await startDatabaseServer(...(isSaved ? ["nanny-01"] : []));
  const { observeFavorites, setFavorite } = createFirebaseDataAccess(
    { apiKey: undefined, databaseURL: server.url },
    timeoutMs,
  );
  renderAt("/nannies", {
    ...(await createDataAccessWithUser({ "nanny-01": anna })),
    observeFavorites,
    setFavorite,
  });
  const heart = await findHeart();
  await expectHeart(heart, isSaved);
  return { heart, setFavorite };
}

function expectHeart(heart: HTMLElement, isSaved: boolean) {
  return waitFor(() =>
    expect(heartState(heart)).toBe(isSaved ? "saved" : "not saved"),
  );
}

async function clickUntilTimeout(heart: HTMLElement) {
  await userEvent.click(heart);
  await screen.findByText(WRITE_ERROR);
  toast.remove();
  await waitFor(() => expect(screen.queryByText(WRITE_ERROR)).toBeNull());
}

function setOnAnotherDevice(isSaved: boolean) {
  if (isSaved) server.favorites.add("nanny-01");
  else server.favorites.delete("nanny-01");
}

/** Reconnects, and waits until the server has answered the earlier writes. */
async function settle(setFavorite: DataAccess["setFavorite"]) {
  // The SDK sends writes in order, and an undo follows the answer to a write.
  for (const isFavorite of [true, false, true]) {
    await waitFor(() => setFavorite("user-1", "nanny-02", isFavorite), {
      timeout: 5000,
    });
  }
}

test.each([
  ["saved on another device", false, true],
  ["removed on another device", true, false],
  ["still not saved", false, false],
  ["still saved", true, true],
])(
  "a write that timed out offline leaves a nanny %s",
  async (_name, isSavedAtFirst, isSavedLater) => {
    const { heart, setFavorite } = await renderHeart(isSavedAtFirst, 200);
    await server.stop();
    setOnAnotherDevice(isSavedLater);

    await clickUntilTimeout(heart);
    await expectHeart(heart, isSavedAtFirst);
    await server.start();
    await settle(setFavorite);

    expect(server.favorites.has("nanny-01")).toBe(isSavedLater);
    await expectHeart(heart, isSavedLater);
  },
);

test("two writes that timed out offline leave the nanny as it was", async () => {
  const { heart, setFavorite } = await renderHeart(false, 200);
  await server.stop();

  await clickUntilTimeout(heart);
  await clickUntilTimeout(heart);
  await server.start();
  await settle(setFavorite);

  expect(server.favorites.has("nanny-01")).toBe(false);
});

test("a new click wins over a write that timed out offline", async () => {
  const { heart, setFavorite } = await renderHeart(false, 1000);
  await server.stop();
  await clickUntilTimeout(heart);

  await userEvent.click(heart);
  await server.start();
  await settle(setFavorite);

  expect(server.favorites.has("nanny-01")).toBe(true);
  await expectHeart(heart, true);
  expect(screen.queryByText(WRITE_ERROR)).toBeNull();
});

test("a write is undone when the answer comes too late", async () => {
  const { heart, setFavorite } = await renderHeart(true, 200);
  server.hold();

  await clickUntilTimeout(heart);
  await expectHeart(heart, true);
  server.release();
  await settle(setFavorite);

  expect(server.favorites.has("nanny-01")).toBe(true);
  await expectHeart(heart, true);
});

test("a write that timed out on a dead connection is not sent again", async () => {
  const { heart, setFavorite } = await renderHeart(false, 200);
  server.hold();
  await clickUntilTimeout(heart);

  await server.stop();
  setOnAnotherDevice(true);
  await server.start();
  await settle(setFavorite);

  expect(server.favorites.has("nanny-01")).toBe(true);
});

test("a write survives a short loss of the connection", async () => {
  const { heart } = await renderHeart(false, 8000);
  server.hold();
  await userEvent.click(heart);
  await waitFor(() => expect(server.heldRequests()).toBeGreaterThan(0));

  await server.stop();
  await server.start();

  await waitFor(() => expect(server.favorites.has("nanny-01")).toBe(true), {
    timeout: 5000,
  });
  await expectHeart(heart, true);
  expect(screen.queryByText(WRITE_ERROR)).toBeNull();
}, 10_000);

test("the heart returns when the rules deny the write", async () => {
  const { heart } = await renderHeart(true, 5000);
  server.denyWrites();

  await userEvent.click(heart);

  expect(await screen.findByText(WRITE_ERROR)).toBeDefined();
  await expectHeart(heart, true);
  expect(server.favorites.has("nanny-01")).toBe(true);
});

import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { toast } from "react-hot-toast";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { DataAccess, User } from "../data/dataAccess.ts";
import {
  createDataAccessWithAccount,
  createDataAccessWithUser,
} from "../test/account.ts";
import { header } from "../test/header.ts";
import { findHeart, heartState } from "../test/heart.ts";
import { fillAndSubmitLogIn, openLogIn } from "../test/login.ts";
import { anna } from "../test/nanniesPage.ts";
import { fillAndSubmit, openRegistration } from "../test/registration.ts";
import { renderAt } from "../test/renderAt.tsx";

const nannies = { "nanny-01": anna };
const WRITE_ERROR = /^Could not update Favorites/;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  // Toasts live outside of React.
  toast.remove();
});

interface Write {
  isFavorite: boolean;
  /** Lets the write reach the stored favorites. */
  accept: () => Promise<void>;
  reject: () => Promise<void>;
}

/** Holds every write until the test answers it. */
function holdWrites(dataAccess: DataAccess) {
  const writes: Write[] = [];
  const held: DataAccess = {
    ...dataAccess,
    setFavorite: (userId, nannyId, isFavorite) =>
      new Promise((resolve, reject) => {
        writes.push({
          isFavorite,
          accept: () =>
            act(async () =>
              resolve(dataAccess.setFavorite(userId, nannyId, isFavorite)),
            ),
          reject: () => act(async () => reject(new Error("denied"))),
        });
      }),
  };
  return { dataAccess: held, writes };
}

async function logOut() {
  await userEvent.click(header().getByRole("button", { name: "Log out" }));
}

test("saves and removes a nanny, and keeps the state after a refresh", async () => {
  const dataAccess = await createDataAccessWithUser(nannies);
  renderAt("/nannies", dataAccess);
  expect(heartState(await findHeart())).toBe("not saved");

  await userEvent.click(await findHeart());
  expect(heartState(await findHeart())).toBe("saved");
  cleanup();
  renderAt("/nannies", dataAccess);
  expect(heartState(await findHeart())).toBe("saved");

  await userEvent.click(await findHeart());
  expect(heartState(await findHeart())).toBe("not saved");
  cleanup();
  renderAt("/nannies", dataAccess);
  expect(heartState(await findHeart())).toBe("not saved");
});

test("keeps the favorites after logout and a new login, and clears the hearts between them", async () => {
  renderAt("/nannies", await createDataAccessWithUser(nannies));
  await userEvent.click(await findHeart());

  await logOut();
  expect(heartState(await findHeart())).toBe("not saved");

  await openLogIn();
  await fillAndSubmitLogIn();
  expect(heartState(await findHeart())).toBe("saved");
});

test("does not show the favorites to the next user", async () => {
  renderAt("/nannies", await createDataAccessWithUser(nannies));
  await userEvent.click(await findHeart());
  await logOut();

  await openRegistration();
  await fillAndSubmit({ name: "Oksana", email: "oksana@example.com" });

  expect(await header().findByText("Oksana")).toBeDefined();
  expect(heartState(await findHeart())).toBe("not saved");
});

test("a guest's click shows a message and writes nothing", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithAccount(nannies),
  );
  renderAt("/nannies", dataAccess);

  await userEvent.click(await findHeart());

  expect(
    await screen.findByText(/^Favorites is for authorized users only/),
  ).toBeDefined();
  expect(heartState(await findHeart())).toBe("not saved");
  expect(writes).toEqual([]);
});

test("the heart is inactive until the user is known", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithUser(nannies),
  );
  renderAt("/nannies", { ...dataAccess, observeUser: () => () => {} });

  await userEvent.click(await findHeart());

  expect(heartState(await findHeart())).toBe("inactive");
  expect(screen.queryByText(/authorized users only/)).toBeNull();
  expect(writes).toEqual([]);
});

test("the heart is inactive while favorites load, and keeps the focus", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithUser(nannies),
  );
  let load = () => {};
  renderAt("/nannies", {
    ...dataAccess,
    observeFavorites(_userId, listener) {
      load = () => listener(new Set(["nanny-01"]));
      return () => {};
    },
  });
  const heart = await findHeart();
  heart.focus();
  await userEvent.keyboard("{Enter}");
  expect(heartState(heart)).toBe("inactive");
  expect(writes).toEqual([]);

  act(load);

  expect(heartState(heart)).toBe("saved");
  expect(document.activeElement).toBe(heart);
});

test("works from the keyboard", async () => {
  renderAt("/nannies", await createDataAccessWithUser(nannies));
  const heart = await findHeart();
  heart.focus();

  await userEvent.keyboard("{Enter}");
  expect(heartState(heart)).toBe("saved");
  await userEvent.keyboard(" ");
  expect(heartState(heart)).toBe("not saved");
  expect(document.activeElement).toBe(heart);
});

test("changes at once, and returns with a message when the write is rejected", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithUser(nannies),
  );
  renderAt("/nannies", dataAccess);
  const heart = await findHeart();

  await userEvent.click(heart);
  expect(heartState(heart)).toBe("saved");
  await writes[0]!.reject();
  expect(heartState(heart)).toBe("not saved");
  expect(await screen.findByText(WRITE_ERROR)).toBeDefined();

  // Removing a saved nanny can fail too.
  await userEvent.click(heart);
  await writes[1]!.accept();
  act(() => toast.remove());
  await userEvent.click(heart);
  expect(heartState(heart)).toBe("not saved");
  await writes[2]!.reject();
  expect(heartState(heart)).toBe("saved");
  expect(await screen.findByText(WRITE_ERROR)).toBeDefined();
});

test("after a fast double click the last choice wins", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithUser(nannies),
  );
  renderAt("/nannies", dataAccess);
  const heart = await findHeart();

  await userEvent.dblClick(heart);
  expect(heartState(heart)).toBe("not saved");
  await writes[0]!.accept();
  expect(heartState(heart)).toBe("not saved");
  await writes[1]!.accept();

  expect(heartState(heart)).toBe("not saved");
  expect(writes.map(({ isFavorite }) => isFavorite)).toEqual([true, false]);
});

test("a rejected write that a second click cancelled shows no message", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithUser(nannies),
  );
  renderAt("/nannies", dataAccess);
  const heart = await findHeart();

  await userEvent.dblClick(heart);
  await writes[0]!.reject();

  expect(heartState(heart)).toBe("not saved");
  expect(writes).toHaveLength(1);
  expect(screen.queryByText(WRITE_ERROR)).toBeNull();
});

test("an answer after logout changes nothing", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithUser(nannies),
  );
  renderAt("/nannies", dataAccess);
  await userEvent.click(await findHeart());
  await logOut();

  await writes[0]!.reject();

  expect(heartState(await findHeart())).toBe("not saved");
  expect(screen.queryByText(WRITE_ERROR)).toBeNull();
});

test("a switch of the user never shows the favorites of the previous one", async () => {
  let setUser: (user: User) => void = () => {};
  const listeners = new Map<string, (ids: ReadonlySet<string>) => void>();
  renderAt("/nannies", {
    ...(await createDataAccessWithUser(nannies)),
    observeUser(listener) {
      setUser = listener;
      return () => {};
    },
    observeFavorites(userId, listener) {
      listeners.set(userId, listener);
      return () => {};
    },
  });
  const heart = await findHeart();
  act(() => setUser({ id: "a", name: "A" }));
  act(() => listeners.get("a")!(new Set(["nanny-01"])));
  expect(heartState(heart)).toBe("saved");

  act(() => setUser({ id: "b", name: "B" }));
  expect(heartState(heart)).toBe("inactive");
  // A late report of the first user.
  act(() => listeners.get("a")!(new Set(["nanny-01"])));
  expect(heartState(heart)).toBe("inactive");

  act(() => listeners.get("b")!(new Set()));
  expect(heartState(heart)).toBe("not saved");
});

test("a new report about the same user does not load the favorites again", async () => {
  const dataAccess = await createDataAccessWithUser(nannies);
  let setUser: (user: User) => void = () => {};
  const observeFavorites = vi.fn(dataAccess.observeFavorites);
  renderAt("/nannies", {
    ...dataAccess,
    observeFavorites,
    observeUser(listener) {
      setUser = listener;
      return () => {};
    },
  });

  act(() => setUser({ id: "user-1", name: "Olena" }));
  act(() => setUser({ id: "user-1", name: "Olena Bondar" }));

  expect(observeFavorites).toHaveBeenCalledTimes(1);
});

test("a click loads the favorites again after a failure", async () => {
  const dataAccess = await createDataAccessWithUser(nannies);
  await dataAccess.setFavorite("user-1", "nanny-01", true);
  let isBroken = true;
  renderAt("/nannies", {
    ...dataAccess,
    observeFavorites(userId, listener, onError) {
      if (!isBroken) {
        return dataAccess.observeFavorites(userId, listener, onError);
      }
      onError(new Error("denied"));
      return () => {};
    },
  });
  const heart = await screen.findByRole("button", {
    name: "Could not load favorites. Try again",
  });
  expect(heart.hasAttribute("aria-pressed")).toBe(false);

  isBroken = false;
  await userEvent.click(heart);

  expect(
    await screen.findByText(/^Could not load your favorites/),
  ).toBeDefined();
  await waitFor(() => expect(heartState(heart)).toBe("saved"));
});

import { cleanup, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { deleteApp, getApps } from "firebase/app";
import { toast } from "react-hot-toast";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  createDataAccessWithFavorites,
  createDataAccessWithUser,
} from "../test/account.ts";
import { header } from "../test/header.ts";
import { findHeart, heartState } from "../test/heart.ts";
import { fillAndSubmitLogIn, openLogIn } from "../test/login.ts";
import { anna } from "../test/nanniesPage.ts";
import { fillAndSubmit, openRegistration } from "../test/registration.ts";
import { renderAt } from "../test/renderAt.tsx";
import { createFirebaseDataAccess } from "./firebaseDataAccess.ts";

const sdkFetch = vi.hoisted(() => {
  const stub = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", stub);
  return stub;
});

beforeEach(() => {
  sdkFetch.mockRejectedValue(new TypeError("offline"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(async () => {
  await Promise.all(getApps().map(deleteApp));
  vi.restoreAllMocks();
  toast.remove();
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

const brokenDatabases = [
  ["the settings are missing", undefined],
  ["the database does not answer in time", "http://127.0.0.1:1?ns=test"],
] as const;

test.each(brokenDatabases)(
  "the heart offers to load the favorites again when %s",
  async (_name, databaseURL) => {
    const { observeFavorites } = createFirebaseDataAccess(
      { apiKey: undefined, databaseURL },
      50,
    );
    renderAt("/nannies", {
      ...(await createDataAccessWithUser({ "nanny-01": anna })),
      observeFavorites,
    });

    expect(
      await screen.findByRole("button", {
        name: "Could not load favorites. Try again",
      }),
    ).toBeDefined();
  },
);

test.each(brokenDatabases)(
  "the heart returns with a message when %s",
  async (_name, databaseURL) => {
    const { setFavorite } = createFirebaseDataAccess(
      { apiKey: undefined, databaseURL },
      50,
    );
    renderAt("/nannies", {
      ...(await createDataAccessWithUser({ "nanny-01": anna })),
      setFavorite,
    });

    await userEvent.click(await findHeart());

    expect(
      await screen.findByText(/^Could not update Favorites/),
    ).toBeDefined();
    expect(heartState(await findHeart())).toBe("not saved");
  },
);

test.each(brokenDatabases)(
  "Favorites shows an error when %s",
  async (_name, databaseURL) => {
    const { getNanniesByIds } = createFirebaseDataAccess(
      { apiKey: undefined, databaseURL },
      50,
    );
    renderAt("/favorites", {
      ...(await createDataAccessWithFavorites("nanny-01", "nanny-02")),
      getNanniesByIds,
    });

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Could not load nannies",
    );
  },
);

test("stopped favorites do not report a missing answer", async () => {
  const onError = vi.fn();
  const stop = createFirebaseDataAccess(
    { apiKey: undefined, databaseURL: "http://127.0.0.1:1?ns=test" },
    20,
  ).observeFavorites("user-1", vi.fn(), onError);

  stop();
  await new Promise((resolve) => setTimeout(resolve, 60));

  expect(onError).not.toHaveBeenCalled();
});

function stubAuthServer() {
  const names = new Map<string, string | undefined>();
  const passwords = new Map<string, string | undefined>();
  const server = {
    beforeUpdate: async () => {},
    beforeDelete: async () => {},
    afterDelete: async () => {},
    beforeLogIn: (async () => {}) as (email: string) => Promise<void>,
    logInError: undefined as string | undefined,
  };

  function tokens(email: string) {
    const now = Math.floor(Date.now() / 1000);
    const payload = { sub: email, user_id: email, iat: now, exp: now + 3600 };
    return {
      idToken: `e30.${btoa(JSON.stringify(payload))}.`,
      refreshToken: "refresh",
      expiresIn: "3600",
      localId: email,
      email,
    };
  }

  async function answer(method: string, body: Record<string, string>) {
    if (method === "signUp") {
      const email = body.email?.toLowerCase() ?? "";
      if (names.has(email)) throw new Error("EMAIL_EXISTS");
      names.set(email, undefined);
      passwords.set(email, body.password);
      return tokens(email);
    }
    if (method === "signInWithPassword") {
      const email = body.email?.toLowerCase() ?? "";
      await server.beforeLogIn(email);
      if (server.logInError) throw new Error(server.logInError);
      if (!names.has(email) || passwords.get(email) !== body.password) {
        throw new Error("INVALID_LOGIN_CREDENTIALS");
      }
      return tokens(email);
    }
    const payload = body.idToken?.split(".")[1] ?? "";
    const email: string = JSON.parse(atob(payload)).sub;
    switch (method) {
      case "lookup":
        return {
          users: [{ localId: email, email, displayName: names.get(email) }],
        };
      case "update":
        await server.beforeUpdate();
        names.set(email, body.displayName);
        return { ...tokens(email), displayName: body.displayName };
      case "delete":
        await server.beforeDelete();
        names.delete(email);
        await server.afterDelete();
        return {};
      default:
        throw new Error(`UNEXPECTED_${method}`);
    }
  }

  sdkFetch.mockImplementation(async (url, init) => {
    const method = /accounts:(\w+)/.exec(String(url))?.[1] ?? String(url);
    try {
      return Response.json(
        await answer(method, JSON.parse(String(init?.body))),
      );
    } catch (error) {
      const { message } = error as Error;
      return Response.json({ error: { code: 400, message } }, { status: 400 });
    }
  });
  return server;
}

let projects = 0;

function newProject() {
  projects++;
  return {
    apiKey: `test-${projects}`,
    databaseURL: "http://127.0.0.1:1?ns=auth",
  };
}

test("shows the guest buttons when the settings are missing, and registration fails clearly", async () => {
  renderAt(
    "/",
    createFirebaseDataAccess({ apiKey: undefined, databaseURL: undefined }),
  );
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();

  await fillAndSubmit();

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not register",
  );
});

test("does not show a new user before the name is saved", async () => {
  const server = stubAuthServer();
  let save = () => {};
  const isSaving = new Promise<void>((resolve) => {
    server.beforeUpdate = () => {
      resolve();
      return new Promise((respond) => {
        save = respond;
      });
    };
  });
  renderAt("/", createFirebaseDataAccess(newProject()));
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();

  await fillAndSubmit();
  await isSaving;
  await new Promise((resolve) => setTimeout(resolve));
  expect(header().queryByRole("button", { name: "Log out" })).toBeNull();
  save();

  expect(await header().findByText("Olena Bondar")).toBeDefined();
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("the same email can be registered again when the name was not saved", async () => {
  const server = stubAuthServer();
  server.beforeUpdate = async () => {
    throw new Error("INTERNAL");
  };
  renderAt("/", createFirebaseDataAccess(newProject()));
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();

  await fillAndSubmit();
  await screen.findByRole("alert");
  expect(header().queryByRole("button", { name: "Log out" })).toBeNull();

  server.beforeUpdate = async () => {};
  await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));
  expect(await header().findByText("Olena Bondar")).toBeDefined();
});

async function fail() {
  throw new Error("INTERNAL");
}

async function renderWithUnfinishedAccount(
  deletion: "beforeDelete" | "afterDelete" = "beforeDelete",
) {
  const server = stubAuthServer();
  const { beforeUpdate } = server;
  server.beforeUpdate = fail;
  server[deletion] = fail;
  renderAt("/", createFirebaseDataAccess(newProject()));
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();
  await fillAndSubmit();
  await screen.findByRole("alert");
  server.beforeUpdate = beforeUpdate;
}

test.each([
  ["the account was not deleted", "beforeDelete"],
  ["the answer about the deletion was lost", "afterDelete"],
] as const)(
  "a retry finishes the registration when the name was not saved and %s",
  async (_name, deletion) => {
    await renderWithUnfinishedAccount(deletion);
    expect(header().queryByRole("button", { name: "Log out" })).toBeNull();

    await fillAndSubmit({ name: "Olena B", email: "Olena@example.com" });
    expect(await header().findByText("Olena B")).toBeDefined();

    await userEvent.click(header().getByRole("button", { name: "Log out" }));
    await header().findByRole("button", { name: "Registration" });
    await openRegistration();
    await fillAndSubmit();
    expect(await screen.findByText(/already registered/)).toBeDefined();
  },
);

test("a retry with a wrong password does not open the unfinished account", async () => {
  await renderWithUnfinishedAccount();

  await fillAndSubmit({ password: "secret2" });
  expect(await screen.findByText(/already registered/)).toBeDefined();
  expect(header().getByRole("button", { name: "Log In" })).toBeDefined();
  expect(header().queryByRole("button", { name: "Log out" })).toBeNull();

  await fillAndSubmit();
  expect(await header().findByText("Olena Bondar")).toBeDefined();
});

test("logs out, and says that the email is already registered", async () => {
  stubAuthServer();
  renderAt("/", createFirebaseDataAccess(newProject()));
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();
  await fillAndSubmit();

  await userEvent.click(
    await header().findByRole("button", { name: "Log out" }),
  );
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();
  await fillAndSubmit();

  expect(await screen.findByText(/already registered/)).toBeDefined();
});

test("a refresh keeps the session and does not show the guest buttons", async () => {
  stubAuthServer();
  const project = newProject();
  renderAt("/", createFirebaseDataAccess(project));
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();
  await fillAndSubmit();
  await header().findByText("Olena Bondar");

  cleanup();
  await Promise.all(getApps().map(deleteApp));
  let wasGuest = false;
  const dataAccess = createFirebaseDataAccess(project);
  renderAt("/", {
    ...dataAccess,
    observeUser: (listener) =>
      dataAccess.observeUser((user) => {
        wasGuest ||= user === null;
        listener(user);
      }),
  });

  expect(header().queryByRole("button", { name: "Registration" })).toBeNull();
  expect(await header().findByText("Olena Bondar")).toBeDefined();
  expect(wasGuest).toBe(false);
});

async function renderWithAccount() {
  renderAt("/", createFirebaseDataAccess(newProject()));
  await header().findByRole("button", { name: "Registration" });
  await openRegistration();
  await fillAndSubmit();
  await userEvent.click(
    await header().findByRole("button", { name: "Log out" }),
  );
  await header().findByRole("button", { name: "Log In" });
}

test("the last login wins, even when an earlier one is slower", async () => {
  const server = stubAuthServer();
  const dataAccess = createFirebaseDataAccess(newProject());
  const first = {
    name: "First",
    email: "first@example.com",
    password: "secret1",
  };
  const second = {
    name: "Second",
    email: "second@example.com",
    password: "secret2",
  };
  await dataAccess.register(first);
  await dataAccess.register(second);
  await dataAccess.logOut();
  const listener = vi.fn();
  const stop = dataAccess.observeUser(listener);
  server.beforeLogIn = async (email) => {
    if (email === first.email) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };

  await Promise.all([dataAccess.logIn(first), dataAccess.logIn(second)]);

  await vi.waitFor(() =>
    expect(listener).toHaveBeenLastCalledWith({
      id: second.email,
      name: "Second",
    }),
  );
  stop();
});

test("logs in with the saved name, and moves the focus to it", async () => {
  stubAuthServer();
  await renderWithAccount();
  await openLogIn();

  await fillAndSubmitLogIn();

  expect(await header().findByText("Olena Bondar")).toBeDefined();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement?.textContent).toBe("Olena Bondar");

  await userEvent.click(header().getByRole("button", { name: "Log out" }));
  const logIn = await header().findByRole("button", { name: "Log In" });
  expect(document.activeElement).toBe(logIn);
});

test.each([
  ["INVALID_LOGIN_CREDENTIALS", "Wrong email or password."],
  ["EMAIL_NOT_FOUND", "Wrong email or password."],
  ["INVALID_PASSWORD", "Wrong email or password."],
  ["INVALID_EMAIL", "Wrong email or password."],
  ["TOO_MANY_ATTEMPTS_TRY_LATER", "Could not log in."],
  ["USER_DISABLED", "Could not log in."],
])("explains the login error %s", async (code, message) => {
  const server = stubAuthServer();
  server.logInError = code;
  renderAt("/", createFirebaseDataAccess(newProject()));
  await header().findByRole("button", { name: "Log In" });
  await openLogIn();

  await fillAndSubmitLogIn();

  expect((await screen.findByRole("alert")).textContent).toContain(message);
});

test("a login without a connection fails with a general message", async () => {
  renderAt("/", createFirebaseDataAccess(newProject()));
  await header().findByRole("button", { name: "Log In" });
  await openLogIn();

  await fillAndSubmitLogIn();

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not log in.",
  );
});

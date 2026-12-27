import { cleanup, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { deleteApp, getApps } from "firebase/app";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  fillAndSubmit,
  header,
  openRegistration,
} from "../test/registration.ts";
import { renderAt } from "../test/renderAt.tsx";
import { createFirebaseDataAccess } from "./firebaseDataAccess.ts";

// The SDK keeps the fetch function that it finds when it is imported.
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

/** Answers the SDK's requests like Firebase Authentication. */
function stubAuthServer() {
  const names = new Map<string, string | undefined>();
  const server = {
    /** Called before a name is saved. */
    beforeUpdate: async () => {},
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
      const email = body.email ?? "";
      if (names.has(email)) throw new Error("EMAIL_EXISTS");
      names.set(email, undefined);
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
        names.delete(email);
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

/** The SDK keeps a session for every API key. */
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

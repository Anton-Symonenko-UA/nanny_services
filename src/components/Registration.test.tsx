import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { User } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { messageOf } from "../test/form.ts";
import { header, openMenu } from "../test/header.ts";
import { fillAndSubmit, openRegistration } from "../test/registration.ts";
import { renderAt } from "../test/renderAt.tsx";

afterEach(() => {
  vi.restoreAllMocks();
});

test("logs in after registration and shows the trimmed name in the header", async () => {
  renderAt("/nannies");
  await openRegistration();

  await fillAndSubmit({ name: "  Olena Bondar " });

  expect(await header().findByText("Olena Bondar")).toBeDefined();
  expect(header().getByRole("button", { name: "Log out" })).toBeDefined();
  expect(header().queryByRole("button", { name: "Log In" })).toBeNull();
  expect(header().queryByRole("button", { name: "Registration" })).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
});

const nameMessage = "Enter a name from 2 to 50 characters.";
const emailMessage = "Enter a valid email, for example name@example.com.";
const passwordMessage = "Enter a password of at least 6 characters.";

test.each([
  ["Name", { name: "" }, nameMessage],
  ["Name", { name: " O " }, nameMessage],
  ["Name", { name: "O".repeat(51) }, nameMessage],
  ["Email", { email: "" }, emailMessage],
  ["Email", { email: "olena" }, emailMessage],
  ["Email", { email: "olena@example" }, emailMessage],
  ["Password", { password: "" }, passwordMessage],
  ["Password", { password: "12345" }, passwordMessage],
])("shows a message next to %s for %j", async (label, values, message) => {
  renderAt("/");
  await openRegistration();

  await fillAndSubmit(values);

  for (const other of ["Name", "Email", "Password"]) {
    expect(messageOf(other)).toBe(other === label ? message : undefined);
  }
  expect(document.activeElement).toBe(screen.getByLabelText(label));
  expect(header().queryByRole("button", { name: "Log out" })).toBeNull();
});

test.each([
  { name: "Ot", email: "a@b.co", password: "123456" },
  { name: ` ${"O".repeat(50)} ` },
])("accepts the limit values %j", async (values) => {
  renderAt("/");
  await openRegistration();

  await fillAndSubmit(values);

  expect(
    await header().findByRole("button", { name: "Log out" }),
  ).toBeDefined();
});

test("shows and hides the password", async () => {
  renderAt("/");
  await openRegistration();
  const password = screen.getByLabelText("Password");
  await userEvent.type(password, "secret1");
  expect(password.getAttribute("type")).toBe("password");

  await userEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(password.getAttribute("type")).toBe("text");

  await userEvent.click(screen.getByRole("button", { name: "Hide password" }));
  expect(password.getAttribute("type")).toBe("password");
  expect(password).toHaveProperty("value", "secret1");
});

function expectKeptData() {
  expect(screen.getByLabelText("Name")).toHaveProperty("value", "Olena Bondar");
  expect(screen.getByLabelText("Email")).toHaveProperty(
    "value",
    "olena@example.com",
  );
  expect(screen.getByLabelText("Password")).toHaveProperty("value", "secret1");
}

test("says that the email is already registered and keeps the data", async () => {
  const dataAccess = createInMemoryDataAccess({});
  await dataAccess.register({
    name: "Somebody",
    email: "Olena@example.com",
    password: "secret0",
  });
  await dataAccess.logOut();
  renderAt("/", dataAccess);
  await openRegistration();

  await fillAndSubmit();

  await screen.findByText(/already registered/);
  expect(messageOf("Email")).toBe(
    "This email is already registered. Log in, or use another email.",
  );
  expect(document.activeElement).toBe(screen.getByLabelText("Email"));
  expectKeptData();

  await userEvent.type(screen.getByLabelText("Email"), ".ua");
  expect(messageOf("Email")).toBeUndefined();
  await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));
  expect(await header().findByText("Olena Bondar")).toBeDefined();
});

test("shows a general message after another failure, keeps the data, and can try again", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const dataAccess = createInMemoryDataAccess({});
  let isOffline = true;
  renderAt("/", {
    ...dataAccess,
    async register(registration) {
      if (isOffline) throw new Error("offline");
      return dataAccess.register(registration);
    },
  });
  await openRegistration();

  await fillAndSubmit();

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not register. Check your connection and try again.",
  );
  expectKeptData();

  isOffline = false;
  await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));
  expect(await header().findByText("Olena Bondar")).toBeDefined();
});

test("disables the button and sends one request while it runs", async () => {
  const dataAccess = createInMemoryDataAccess({});
  let respond = () => {};
  let requests = 0;
  renderAt("/", {
    ...dataAccess,
    async register(registration) {
      requests++;
      await new Promise<void>((resolve) => {
        respond = resolve;
      });
      return dataAccess.register(registration);
    },
  });
  await openRegistration();
  await fillAndSubmit();
  const button = screen.getByRole("button", { name: "Sign Up" });

  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(document.activeElement).toBe(button);
  await userEvent.click(button);
  await userEvent.type(screen.getByLabelText("Email"), "{Enter}");
  expect(requests).toBe(1);

  respond();
  expect(await header().findByText("Olena Bondar")).toBeDefined();
});

/** The backdrop has no role: it is not a control for a screen reader. */
function backdrop() {
  return screen.getByRole("dialog").parentElement!;
}

const waysToClose: [string, () => Promise<unknown>][] = [
  [
    "the cross",
    () => userEvent.click(screen.getByRole("button", { name: "Close" })),
  ],
  ["a click on the backdrop", () => userEvent.click(backdrop())],
  ["Escape", () => userEvent.keyboard("{Escape}")],
];

test.each(waysToClose)(
  "%s closes the modal, returns the focus and unlocks scrolling",
  async (_name, close) => {
    renderAt("/nannies");
    await openRegistration();
    expect(document.documentElement.style.overflow).toBe("hidden");

    await close();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(
      header().getByRole("button", { name: "Registration" }),
    );
    expect(document.documentElement.style.overflow).toBe("");
  },
);

test.each(waysToClose)(
  "%s does not close the modal while the request runs, and closes it after a failure",
  async (_name, close) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let fail = () => {};
    renderAt("/", {
      ...createInMemoryDataAccess({}),
      register: () =>
        new Promise((_resolve, reject) => {
          fail = () => reject(new Error("offline"));
        }),
    });
    const dialog = await openRegistration();
    const cross = within(dialog).getByRole("button", { name: "Close" });
    const status = within(dialog).getByRole("status");
    expect(cross.getAttribute("aria-disabled")).toBe("false");
    expect(status.textContent).toBe("");

    await fillAndSubmit();
    expect(document.activeElement).toBe(
      within(dialog).getByRole("button", { name: "Sign Up" }),
    );
    expect(cross.getAttribute("aria-disabled")).toBe("true");
    expect(status.textContent).toBe("Please wait…");

    await close();
    expect(screen.queryByRole("dialog")).toBe(dialog);

    fail();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Could not register.",
    );
    await waitFor(() =>
      expect(cross.getAttribute("aria-disabled")).toBe("false"),
    );
    expect(status.textContent).toBe("");

    await close();
    expect(screen.queryByRole("dialog")).toBeNull();
  },
);

test("a press inside the modal does not close it, even when it ends on the backdrop", async () => {
  renderAt("/");
  const dialog = await openRegistration();

  await userEvent.click(within(dialog).getByRole("heading"));
  await userEvent.pointer([
    { keys: "[MouseLeft>]", target: screen.getByLabelText("Name") },
    { keys: "[/MouseLeft]", target: backdrop() },
  ]);
  // Browsers send this click to the closest common parent.
  fireEvent.click(backdrop());

  expect(screen.getByRole("dialog")).toBe(dialog);
});

test("the focus starts in the first field and stays in the modal", async () => {
  renderAt("/");
  const dialog = await openRegistration();
  const close = within(dialog).getByRole("button", { name: "Close" });
  const signUp = within(dialog).getByRole("button", { name: "Sign Up" });
  expect(document.activeElement).toBe(screen.getByLabelText("Name"));

  signUp.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(close);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(signUp);

  // A click on the text takes the focus from the controls.
  await userEvent.click(within(dialog).getByRole("heading"));
  await userEvent.tab({ shift: true });
  expect(dialog.contains(document.activeElement)).toBe(true);
});

test("the focus moves to the user name after registration", async () => {
  renderAt("/");
  await openRegistration();

  await fillAndSubmit();

  await header().findByText("Olena Bondar");
  expect(document.activeElement?.textContent).toBe("Olena Bondar");
});

test("opens from the burger menu, and returns the focus to the header", async () => {
  renderAt("/");

  await userEvent.click(
    (await openMenu()).getByRole("button", { name: "Registration" }),
  );

  expect(screen.getByRole("dialog", { name: "Registration" })).toBeDefined();
  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();

  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  // Without styles both the burger and the Registration button are visible.
  expect(screen.getByRole("banner").contains(document.activeElement)).toBe(
    true,
  );
});

test("keeps the session after a refresh, and logs out", async () => {
  const dataAccess = createInMemoryDataAccess({});
  renderAt("/", dataAccess);
  await openRegistration();
  await fillAndSubmit();
  await header().findByText("Olena Bondar");

  cleanup();
  renderAt("/", dataAccess);

  expect(header().getByText("Olena Bondar")).toBeDefined();
  await userEvent.click(header().getByRole("button", { name: "Log out" }));
  expect(header().queryByText("Olena Bondar")).toBeNull();
  expect(header().getByRole("button", { name: "Registration" })).toBeDefined();
  expect(header().getByRole("button", { name: "Log In" })).toBeDefined();
});

test("shows neither guest nor user controls until the user is known", () => {
  let report: (user: User | null) => void = () => {};
  renderAt("/", {
    ...createInMemoryDataAccess({}),
    observeUser(listener) {
      report = listener;
      return () => {};
    },
  });

  expect(header().queryByRole("button", { name: "Log In" })).toBeNull();
  expect(header().queryByRole("button", { name: "Registration" })).toBeNull();
  expect(header().queryByRole("button", { name: "Log out" })).toBeNull();

  act(() => report({ id: "user-1", name: "Olena Bondar" }));

  expect(header().getByText("Olena Bondar")).toBeDefined();
  expect(header().queryByRole("button", { name: "Log In" })).toBeNull();
});

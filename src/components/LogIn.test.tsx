import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { toast } from "react-hot-toast";
import { afterEach, expect, test, vi } from "vitest";
import { createDataAccessWithAccount } from "../test/account.ts";
import { messageOf } from "../test/form.ts";
import { header, openMenu } from "../test/header.ts";
import { fillAndSubmitLogIn, openLogIn, submitButton } from "../test/login.ts";
import { createDeferred } from "../test/deferred.ts";
import { openRegistration } from "../test/registration.ts";
import { renderAt } from "../test/renderAt.tsx";

afterEach(() => {
  vi.restoreAllMocks();
  toast.remove();
});

test("logs in and shows the name in the header", async () => {
  renderAt("/nannies", await createDataAccessWithAccount());
  await openLogIn();

  await fillAndSubmitLogIn({ email: " Olena@example.com " });

  expect(await header().findByText("Olena Bondar")).toBeDefined();
  expect(header().getByRole("button", { name: "Log out" })).toBeDefined();
  expect(header().queryByRole("button", { name: "Log In" })).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
});

function expectValues(email: string, password: string) {
  expect(screen.getByLabelText("Email")).toHaveProperty("value", email);
  expect(screen.getByLabelText("Password")).toHaveProperty("value", password);
}

test.each([
  ["email", { email: "oksana@example.com", password: "secret1" }],
  ["password", { email: "olena@example.com", password: "wrong" }],
])(
  "shows the same message for a wrong %s, keeps the data, and can try again",
  async (_name, credentials) => {
    renderAt("/", await createDataAccessWithAccount());
    await openLogIn();

    await fillAndSubmitLogIn(credentials);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Wrong email or password. Check them and try again.",
    );
    expectValues(credentials.email, credentials.password);
    expect(header().queryByRole("button", { name: "Log out" })).toBeNull();

    await fillAndSubmitLogIn();
    expect(await header().findByText("Olena Bondar")).toBeDefined();
  },
);

test("shows a general message after another failure, keeps the data, and can try again", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const dataAccess = await createDataAccessWithAccount();
  let isOffline = true;
  renderAt("/", {
    ...dataAccess,
    async logIn(credentials) {
      if (isOffline) throw new Error("offline");
      return dataAccess.logIn(credentials);
    },
  });
  await openLogIn();

  await fillAndSubmitLogIn();

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not log in. Check your connection, or try again later.",
  );
  expectValues("olena@example.com", "secret1");

  isOffline = false;
  await userEvent.click(submitButton());
  expect(await header().findByText("Olena Bondar")).toBeDefined();
});

const emailMessage = "Enter a valid email, for example name@example.com.";
const passwordMessage = "Enter your password.";

test.each([
  ["Email", { email: "" }, emailMessage],
  ["Email", { email: "olena@example" }, emailMessage],
  ["Password", { password: "" }, passwordMessage],
])("shows a message next to %s for %j", async (label, values, message) => {
  renderAt("/", await createDataAccessWithAccount());
  await openLogIn();

  await fillAndSubmitLogIn(values);

  for (const other of ["Email", "Password"]) {
    expect(messageOf(other)).toBe(other === label ? message : undefined);
  }
  expect(document.activeElement).toBe(screen.getByLabelText(label));
});

test("disables the button and sends one request while it runs", async () => {
  const dataAccess = await createDataAccessWithAccount();
  let respond = () => {};
  let requests = 0;
  renderAt("/", {
    ...dataAccess,
    async logIn(credentials) {
      requests++;
      await new Promise<void>((resolve) => {
        respond = resolve;
      });
      return dataAccess.logIn(credentials);
    },
  });
  await openLogIn();
  await fillAndSubmitLogIn();

  expect(submitButton().getAttribute("aria-disabled")).toBe("true");
  await userEvent.click(submitButton());
  await userEvent.type(screen.getByLabelText("Email"), "{Enter}");
  expect(requests).toBe(1);
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();

  respond();
  expect(await header().findByText("Olena Bondar")).toBeDefined();
  expect(document.activeElement?.textContent).toBe("Olena Bondar");
});

test("a late login keeps a form opened after it, and its data", async () => {
  const dataAccess = await createDataAccessWithAccount();
  const answer = createDeferred();
  renderAt("/", {
    ...dataAccess,
    async logIn(credentials) {
      await answer.promise;
      return dataAccess.logIn(credentials);
    },
  });
  await openLogIn();
  await fillAndSubmitLogIn();
  await userEvent.keyboard("{Escape}");
  await openRegistration();
  await userEvent.type(screen.getByLabelText("Name"), "Olena");

  answer.resolve();

  expect(await header().findByText("Olena Bondar")).toBeDefined();
  expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Olena");
});

test("the focus returns to Log In after closing, and moves to the user name after login", async () => {
  renderAt("/", await createDataAccessWithAccount());
  await openLogIn();
  expect(document.activeElement).toBe(screen.getByLabelText("Email"));

  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(
    header().getByRole("button", { name: "Log In" }),
  );

  await openLogIn();
  await fillAndSubmitLogIn();
  await header().findByText("Olena Bondar");
  expect(document.activeElement?.textContent).toBe("Olena Bondar");
});

test("logs out and moves the focus to Log In", async () => {
  renderAt("/", await createDataAccessWithAccount());
  await openLogIn();
  await fillAndSubmitLogIn();

  await userEvent.click(
    await header().findByRole("button", { name: "Log out" }),
  );

  const logIn = await header().findByRole("button", { name: "Log In" });
  expect(document.activeElement).toBe(logIn);
  expect(header().getByRole("button", { name: "Registration" })).toBeDefined();
  expect(header().queryByText("Olena Bondar")).toBeNull();
});

test("shows a message when the logout fails, and can try again", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const dataAccess = await createDataAccessWithAccount();
  let isBroken = true;
  renderAt("/", {
    ...dataAccess,
    async logOut() {
      if (isBroken) throw new Error("storage");
      return dataAccess.logOut();
    },
  });
  await openLogIn();
  await fillAndSubmitLogIn();
  const logOut = await header().findByRole("button", { name: "Log out" });

  await userEvent.click(logOut);

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not log out. Try again.",
  );
  expect(header().getByText("Olena Bondar")).toBeDefined();
  expect(document.activeElement).toBe(logOut);

  isBroken = false;
  await userEvent.click(logOut);
  expect(await header().findByRole("button", { name: "Log In" })).toBeDefined();
});

test("logs in and logs out in the burger menu", async () => {
  renderAt("/", await createDataAccessWithAccount());

  await userEvent.click(
    (await openMenu()).getByRole("button", { name: "Log In" }),
  );
  expect(screen.getByRole("dialog", { name: "Log In" })).toBeDefined();
  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();
  await fillAndSubmitLogIn();
  await header().findByText("Olena Bondar");

  const menu = await openMenu();
  expect(menu.getByText("Olena Bondar")).toBeDefined();
  await userEvent.click(menu.getByRole("button", { name: "Log out" }));

  await header().findByRole("button", { name: "Log In" });
  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();
  expect(screen.getByRole("banner").contains(document.activeElement)).toBe(
    true,
  );
});

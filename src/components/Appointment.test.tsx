import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { toast } from "react-hot-toast";
import { afterEach, expect, test, vi } from "vitest";
import seed from "../../database/nannies.json";
import type { DataAccess } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../test/inMemoryDataAccess.ts";
import { createDataAccessWithFavorites } from "../test/account.ts";
import {
  appointment,
  fillAndSend,
  fillAppointment,
  openAppointment,
  openButton,
  recordAppointments,
  sendButton,
  timeField,
} from "../test/appointment.ts";
import { fieldOf, messageOf } from "../test/form.ts";
import { anna } from "../test/nanniesPage.ts";
import { createDeferred, type Deferred } from "../test/deferred.ts";
import { renderAt } from "../test/renderAt.tsx";

const SUCCESS = "Your request to meet Anna Shevchenko was sent.";

afterEach(() => {
  vi.restoreAllMocks();
  toast.remove();
});

test("a guest sends a request for the nanny of the card, and gets a confirmation", async () => {
  const { dataAccess, appointments } = recordAppointments();
  renderAt("/nannies", dataAccess);
  const dialog = within(await openAppointment());
  expect(dialog.getByText("Anna Shevchenko")).toBeDefined();
  expect(
    dialog
      .getByRole("img", { name: "Photo of Anna Shevchenko" })
      .getAttribute("src"),
  ).toBe(anna.avatar_url);

  await fillAndSend();

  expect(await screen.findByText(SUCCESS)).toBeDefined();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(openButton());
  expect(appointments).toEqual([appointment]);
});

const messages = {
  Address: "Enter an address from 3 to 200 characters.",
  Phone: "Enter +380 and 9 digits, for example +380671234567.",
  "Child's age": "Enter an age from 1 to 30 characters, for example 8 months.",
  "Meeting time": "Choose a meeting time.",
  Email: "Enter a valid email, for example name@example.com.",
  "Father's or mother's name": "Enter a name from 2 to 50 characters.",
  Comment: "Enter a comment from 1 to 1000 characters.",
};

type Label = keyof typeof messages;

const labels = Object.keys(messages) as Label[];

test("shows a message next to every empty field, and moves the focus to the first one", async () => {
  const { dataAccess, appointments } = recordAppointments();
  renderAt("/nannies", dataAccess);
  await openAppointment();

  await userEvent.click(sendButton());

  await screen.findByText(messages.Address);
  for (const label of labels) expect(messageOf(label)).toBe(messages[label]);
  expect(document.activeElement).toBe(screen.getByLabelText("Address"));
  expect(appointments).toEqual([]);
});

const longEmail = `${"a".repeat(242)}@example.com`;

test.each<[Label, Partial<typeof appointment>, string?]>([
  ["Address", { address: " ab " }],
  ["Address", { address: "a".repeat(201) }],
  ["Phone", { phone: "+38000000000" }],
  ["Phone", { phone: "+3800000000000" }],
  ["Phone", { phone: "0000000000" }],
  ["Child's age", { childAge: "  " }],
  ["Child's age", { childAge: "a".repeat(31) }],
  ["Meeting time", { meetingTime: "" }],
  ["Email", { email: "test@example" }],
  ["Email", { email: `a${longEmail}` }, "Enter an email up to 254 characters."],
  ["Father's or mother's name", { parentName: " a " }],
  ["Father's or mother's name", { parentName: "a".repeat(51) }],
  ["Comment", { comment: "  " }],
])(
  "shows a message only next to %s for %j, and focuses it",
  async (label, values, message = messages[label]) => {
    const { dataAccess, appointments } = recordAppointments();
    renderAt("/nannies", dataAccess);
    await openAppointment();

    await fillAndSend(values);

    await screen.findByText(message);
    for (const other of labels) {
      expect(messageOf(other)).toBe(other === label ? message : undefined);
    }
    expect(document.activeElement).toBe(fieldOf(label));
    expect(appointments).toEqual([]);
  },
);

test("accepts a comment of 1000 characters, but not a longer one", async () => {
  const { dataAccess, appointments } = recordAppointments();
  renderAt("/nannies", dataAccess);
  await openAppointment();
  await fillAppointment();
  const comment = screen.getByLabelText("Comment");

  fireEvent.change(comment, { target: { value: "a".repeat(1001) } });
  await userEvent.click(sendButton());
  await screen.findByText(messages.Comment);
  expect(messageOf("Comment")).toBe(messages.Comment);
  expect(appointments).toEqual([]);

  fireEvent.change(comment, { target: { value: ` ${"a".repeat(1000)}\n` } });
  await userEvent.click(sendButton());
  await screen.findByText(SUCCESS);
  expect(appointments[0]?.comment).toBe("a".repeat(1000));
});

test.each([
  {
    address: "abc",
    childAge: "1",
    meetingTime: "08:00",
    parentName: "Ot",
    comment: "a",
  },
  {
    address: "a".repeat(200),
    childAge: "a".repeat(30),
    meetingTime: "20:00",
    email: longEmail,
    parentName: "a".repeat(50),
  },
])("trims and accepts the limit values %#", async (values) => {
  const { dataAccess, appointments } = recordAppointments();
  renderAt("/nannies", dataAccess);
  await openAppointment();
  const { meetingTime, ...texts } = { ...appointment, ...values };
  const padded = Object.fromEntries(
    Object.entries(texts).map(([field, text]) => [field, ` ${text} `]),
  );

  await fillAndSend({ ...padded, meetingTime });

  await screen.findByText(SUCCESS);
  expect(appointments).toEqual([{ ...appointment, ...values }]);
});

test("the message of the time disappears when a time is chosen", async () => {
  renderAt("/nannies", recordAppointments().dataAccess);
  await openAppointment();
  await fillAndSend({ meetingTime: "" });
  await waitFor(() => expect(document.activeElement).toBe(timeField()));

  await userEvent.keyboard("{Enter}{ArrowDown}{Enter}");

  expect(timeField().textContent).toBe("08:30");
  await waitFor(() => expect(messageOf("Meeting time")).toBeUndefined());
});

test("after a failure keeps the form open with the data, and can send again", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { dataAccess, appointments } = recordAppointments();
  let isOffline = true;
  renderAt("/nannies", {
    ...dataAccess,
    async createAppointment(created) {
      if (isOffline) throw new Error("offline");
      return dataAccess.createAppointment(created);
    },
  });
  await openAppointment();

  await fillAndSend();

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not send the request to meet Anna Shevchenko. Check your connection and try again.",
  );
  expect(
    labels.map((label) => {
      const field = fieldOf(label);
      return "value" in field ? field.value : field.textContent;
    }),
  ).toEqual([
    appointment.address,
    appointment.phone,
    appointment.childAge,
    appointment.meetingTime,
    appointment.email,
    appointment.parentName,
    appointment.comment,
  ]);
  expect(screen.queryByText(SUCCESS)).toBeNull();

  isOffline = false;
  await userEvent.click(sendButton());
  expect(await screen.findByText(SUCCESS)).toBeDefined();
  expect(appointments).toEqual([appointment]);
});

test("disables the button, and sends one request while it runs", async () => {
  let respond = () => {};
  const createAppointment = vi.fn<DataAccess["createAppointment"]>(
    () =>
      new Promise((resolve) => {
        respond = resolve;
      }),
  );
  renderAt("/nannies", {
    ...createInMemoryDataAccess({ "nanny-01": anna }),
    createAppointment,
  });
  await openAppointment();
  await fillAppointment();

  await userEvent.dblClick(sendButton());

  expect(sendButton().getAttribute("aria-disabled")).toBe("true");
  await userEvent.type(screen.getByLabelText("Email"), "{Enter}");
  expect(createAppointment).toHaveBeenCalledTimes(1);

  respond();
  expect(await screen.findByText(SUCCESS)).toBeDefined();
  expect(createAppointment).toHaveBeenCalledTimes(1);
});

test.each([
  ["a success", (settle: Deferred) => settle.resolve(), SUCCESS],
  [
    "a failure",
    (settle: Deferred) => settle.reject(new Error("offline")),
    "Could not send the request to meet Anna Shevchenko. Check your connection and try again.",
  ],
])(
  "closes while the request runs, and %s does not touch a form opened later",
  async (_name, finish, message) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const answer = createDeferred();
    renderAt("/nannies", {
      ...createInMemoryDataAccess({ "nanny-01": anna }),
      createAppointment: () => answer.promise,
    });
    await openAppointment();
    await fillAndSend();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(openButton());
    await userEvent.type(screen.getByLabelText("Address"), "New street");
    finish(answer);

    expect(await screen.findByText(message)).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Address").value).toBe(
      "New street",
    );
  },
);

test("offers the times from 08:00 to 20:00 every 30 minutes, without a chosen one", async () => {
  renderAt("/nannies", recordAppointments().dataAccess);
  await openAppointment();

  await userEvent.click(timeField());

  const times = screen.getAllByRole("option").map((time) => time.textContent);
  expect(times).toHaveLength(25);
  expect(times.slice(0, 3)).toEqual(["08:00", "08:30", "09:00"]);
  expect(times.slice(-2)).toEqual(["19:30", "20:00"]);
  expect(screen.queryByRole("option", { selected: true })).toBeNull();
});

test("the time is chosen with the keyboard", async () => {
  renderAt("/nannies", recordAppointments().dataAccess);
  await openAppointment();
  screen.getByLabelText("Child's age").focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(timeField());

  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(timeField().textContent).toBe("08:30");
  await userEvent.keyboard("14:3{Enter}");
  expect(timeField().textContent).toBe("14:30");

  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByLabelText("Email"));
});

test("Escape closes an open time list first, and the modal on the next press", async () => {
  renderAt("/nannies", recordAppointments().dataAccess);
  const dialog = await openAppointment();
  await userEvent.click(timeField());

  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(screen.queryByRole("dialog")).toBe(dialog);

  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(openButton());
});

test.each<[string, (dialog: HTMLElement) => Promise<unknown>]>([
  [
    "the cross",
    (dialog) =>
      userEvent.click(within(dialog).getByRole("button", { name: "Close" })),
  ],
  [
    "a click on the backdrop",
    (dialog) => userEvent.click(dialog.parentElement!),
  ],
])("%s closes the form, and returns the focus", async (_name, close) => {
  renderAt("/nannies", recordAppointments().dataAccess);
  const dialog = await openAppointment();
  expect(document.activeElement).toBe(screen.getByLabelText("Address"));

  await close(dialog);

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(openButton());
});

test("a logged-in user sends a request from Favorites for the nanny of that card", async () => {
  const { dataAccess, appointments } = recordAppointments(
    await createDataAccessWithFavorites("nanny-01", "nanny-02"),
  );
  const { name } = seed["nanny-02"];
  renderAt("/favorites", dataAccess);
  const dialog = await openAppointment(name);
  expect(within(dialog).getByText(name)).toBeDefined();

  await fillAndSend();

  await screen.findByText(`Your request to meet ${name} was sent.`);
  expect(appointments).toEqual([{ ...appointment, nannyId: "nanny-02" }]);
});

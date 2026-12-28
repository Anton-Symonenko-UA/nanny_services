import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { deleteApp, getApps } from "firebase/app";
import { toast } from "react-hot-toast";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  appointment,
  fillAndSend,
  openAppointment,
  sendButton,
} from "../test/appointment.ts";
import { startAppointmentsServer } from "../test/appointmentsServer.ts";
import { anna } from "../test/nanniesPage.ts";
import { renderAt } from "../test/renderAt.tsx";
import { UnconfirmedAppointmentError } from "./dataAccess.ts";
import { createFirebaseDataAccess } from "./firebaseDataAccess.ts";
import { createInMemoryDataAccess } from "../test/inMemoryDataAccess.ts";

type AppointmentsServer = Awaited<ReturnType<typeof startAppointmentsServer>>;

let server: AppointmentsServer;

const record = { ...appointment, createdAt: { ".sv": "timestamp" } };

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  server = await startAppointmentsServer();
});

afterEach(async () => {
  await Promise.all(getApps().map(deleteApp));
  await server.stop();
  vi.restoreAllMocks();
  toast.remove();
});

function connect(databaseURL: string | undefined = server.url) {
  return createFirebaseDataAccess({ apiKey: undefined, databaseURL }, 200);
}

test("saves the appointment with the time of the server", async () => {
  await connect().createAppointment(appointment);

  expect(server.records()).toEqual([record]);
});

test("the same appointment can be created again after a success", async () => {
  const { createAppointment } = connect();

  await createAppointment(appointment);
  await createAppointment(appointment);

  expect(server.records()).toEqual([record, record]);
});

test("the form shows a failure when the answer is late, and a retry does not create a duplicate", async () => {
  server.setMode("loseAnswers");
  const { createAppointment } = connect();
  renderAt("/nannies", {
    ...createInMemoryDataAccess({ "nanny-01": anna }),
    createAppointment,
  });
  await openAppointment();

  await fillAndSend();
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not send the request to meet Anna Shevchenko.",
  );

  server.setMode("answer");
  await userEvent.click(sendButton());
  expect(await screen.findByText(/was probably sent/)).toBeDefined();
  expect(screen.queryByText(/was sent\.$/)).toBeNull();
  expect(server.records()).toEqual([record]);
});

test("the same appointment sent twice at once is one record", async () => {
  const { createAppointment } = connect();

  await Promise.all([
    createAppointment(appointment),
    createAppointment(appointment),
  ]);

  expect(server.records()).toEqual([record]);
});

test("a request that arrives after its retry does not create a duplicate", async () => {
  const { createAppointment } = connect();
  server.setMode("hold");
  await expect(createAppointment(appointment)).rejects.toThrow();

  server.setMode("answer");
  await createAppointment(appointment);
  server.release();

  expect(server.records()).toEqual([record]);
});

test("a retry with corrected data is a second record when the first one was saved", async () => {
  const { createAppointment } = connect();
  server.setMode("loseAnswers");
  await expect(createAppointment(appointment)).rejects.toThrow();

  server.setMode("answer");
  const corrected = { ...appointment, phone: "+380111111111" };
  await createAppointment(corrected);

  expect(server.records()).toEqual([record, { ...record, ...corrected }]);
});

test.each(["deny", "break"] as const)(
  "rejects when the database answers with an error (%s), and can try again",
  async (mode) => {
    const { createAppointment } = connect();
    server.setMode(mode);
    await expect(createAppointment(appointment)).rejects.toThrow();
    expect(server.records()).toEqual([]);

    server.setMode("answer");
    await createAppointment(appointment);
    expect(server.records()).toEqual([record]);
  },
);

test.each([
  ["breaks", "break"],
  ["times out", "hold"],
] as const)(
  "a denied retry is unconfirmed when the first request %s, and a new attempt is a new request",
  async (_name, mode) => {
    const { createAppointment } = connect();
    server.setMode(mode);
    await expect(createAppointment(appointment)).rejects.toThrow();

    server.setMode("deny");
    await expect(createAppointment(appointment)).rejects.toThrow(
      UnconfirmedAppointmentError,
    );
    await expect(createAppointment(appointment)).rejects.not.toThrow(
      UnconfirmedAppointmentError,
    );
    expect(server.records()).toEqual([]);

    server.setMode("answer");
    await createAppointment(appointment);
    expect(server.records()).toEqual([record]);
  },
);

test("a denial stays an error when the browser was offline before", async () => {
  const { createAppointment } = connect();
  const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  await expect(createAppointment(appointment)).rejects.toThrow();

  onLine.mockReturnValue(true);
  server.setMode("deny");
  await expect(createAppointment(appointment)).rejects.toThrow();
});

test.each([
  ["the settings are missing", ""],
  ["the database cannot be reached", "http://127.0.0.1:1?ns=t"],
])("rejects when %s", async (_name, databaseURL) => {
  await expect(
    connect(databaseURL).createAppointment(appointment),
  ).rejects.toThrow();
});

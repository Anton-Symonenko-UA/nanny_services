import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { Appointment, DataAccess } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { fillFields } from "./form.ts";
import { anna } from "./nanniesPage.ts";

export const appointment: Appointment = {
  nannyId: "nanny-01",
  address: "Test street 1",
  phone: "+380000000000",
  childAge: "3 years",
  meetingTime: "09:30",
  email: "test@example.com",
  parentName: "Test Parent",
  comment: "Please call first.",
};

/** Records the created appointments, because the interface cannot read them. */
export function recordAppointments(
  dataAccess = createInMemoryDataAccess({ "nanny-01": anna }),
) {
  const appointments: Appointment[] = [];
  const recording: DataAccess = {
    ...dataAccess,
    async createAppointment(created) {
      await dataAccess.createAppointment(created);
      appointments.push(created);
    },
  };
  return { dataAccess: recording, appointments };
}

/** Expands the nanny's card, and opens the form. */
export async function openAppointment(name = "Anna Shevchenko") {
  const card = within(await screen.findByRole("article", { name }));
  await userEvent.click(card.getByRole("button", { name: "Read more" }));
  await userEvent.click(openButton());
  return screen.getByRole("dialog", {
    name: "Make an appointment with a babysitter",
  });
}

export function openButton() {
  return screen.getByRole("button", { name: "Make an appointment" });
}

export function sendButton() {
  return screen.getByRole("button", { name: "Send" });
}

export function timeField() {
  return screen.getByRole("combobox", { name: "Meeting time" });
}

/** Chooses no time when it is empty. */
export async function fillAppointment(values: Partial<Appointment> = {}) {
  const { meetingTime, ...texts } = { ...appointment, ...values };
  await fillFields({
    Address: texts.address,
    Phone: texts.phone,
    "Child's age": texts.childAge,
    Email: texts.email,
    "Father's or mother's name": texts.parentName,
    Comment: texts.comment,
  });
  if (meetingTime) {
    await userEvent.click(timeField());
    await userEvent.click(screen.getByRole("option", { name: meetingTime }));
  }
}

export async function fillAndSend(values?: Partial<Appointment>) {
  await fillAppointment(values);
  await userEvent.click(sendButton());
}

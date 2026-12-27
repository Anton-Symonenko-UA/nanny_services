import { act, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { DataAccess } from "../data/dataAccess.ts";

export function findHeart(name = "Anna Shevchenko") {
  return screen.findByRole("button", { name: `Add ${name} to favorites` });
}

export async function removeFromKeyboard(name: string) {
  (await findHeart(name)).focus();
  await userEvent.keyboard("{Enter}");
}

/** What a screen reader announces after the name of the heart. */
export function heartState(heart: HTMLElement) {
  if (heart.getAttribute("aria-disabled") === "true") {
    // The unknown state must not look like "not saved".
    return heart.hasAttribute("aria-pressed") ? "contradictory" : "inactive";
  }
  return heart.getAttribute("aria-pressed") === "true" ? "saved" : "not saved";
}

interface Write {
  isFavorite: boolean;
  /** Lets the write reach the stored favorites. */
  accept: () => Promise<void>;
  reject: () => Promise<void>;
}

/** Holds every write until the test answers it. */
export function holdWrites(dataAccess: DataAccess) {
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

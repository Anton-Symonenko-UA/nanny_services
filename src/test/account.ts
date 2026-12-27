import seed from "../../database/nannies.json";
import type { NannyRecord } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";

export async function createDataAccessWithUser(
  records: Record<string, NannyRecord> = {},
) {
  const dataAccess = createInMemoryDataAccess(records);
  await dataAccess.register({
    name: "Olena Bondar",
    email: "olena@example.com",
    password: "secret1",
  });
  return dataAccess;
}

/** A guest whose account already exists. */
export async function createDataAccessWithAccount(
  records: Record<string, NannyRecord> = {},
) {
  const dataAccess = await createDataAccessWithUser(records);
  await dataAccess.logOut();
  return dataAccess;
}

/** A logged-in user who saved these nannies of the seed. */
export async function createDataAccessWithFavorites(...nannyIds: string[]) {
  const dataAccess = await createDataAccessWithUser(seed);
  for (const nannyId of nannyIds) {
    await dataAccess.setFavorite("user-1", nannyId, true);
  }
  return dataAccess;
}

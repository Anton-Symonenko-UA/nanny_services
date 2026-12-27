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

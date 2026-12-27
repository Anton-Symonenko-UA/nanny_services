import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";

export async function createDataAccessWithUser() {
  const dataAccess = createInMemoryDataAccess({});
  await dataAccess.register({
    name: "Olena Bondar",
    email: "olena@example.com",
    password: "secret1",
  });
  return dataAccess;
}

/** A guest whose account already exists. */
export async function createDataAccessWithAccount() {
  const dataAccess = await createDataAccessWithUser();
  await dataAccess.logOut();
  return dataAccess;
}

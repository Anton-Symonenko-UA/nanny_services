import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { App } from "../App.tsx";
import { DataAccessContext, type DataAccess } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";

export function renderAt(
  path: string,
  dataAccess: DataAccess = createInMemoryDataAccess({}),
) {
  render(
    <DataAccessContext value={dataAccess}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </DataAccessContext>,
  );
}

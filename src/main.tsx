import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App.tsx";
import { DataAccessContext } from "./data/dataAccess.ts";
import { createFirebaseDataAccess } from "./data/firebaseDataAccess.ts";
import "./styles/theme.css";
import "./styles/global.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root element in index.html");
}

const dataAccess = createFirebaseDataAccess({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
});

createRoot(root).render(
  <StrictMode>
    <DataAccessContext value={dataAccess}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DataAccessContext>
  </StrictMode>,
);

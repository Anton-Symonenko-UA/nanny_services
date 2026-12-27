import { Route, Routes } from "react-router";
import { HomePage } from "./pages/HomePage.tsx";
import { NanniesPage } from "./pages/NanniesPage.tsx";
import { FavoritesPage } from "./pages/FavoritesPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/nannies" element={<NanniesPage />} />
      <Route path="/favorites" element={<FavoritesPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

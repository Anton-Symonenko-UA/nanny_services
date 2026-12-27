import { Toaster } from "react-hot-toast";
import { Route, Routes } from "react-router";
import { Header } from "./components/Header.tsx";
import { PageContainer } from "./components/PageContainer.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { NanniesPage } from "./pages/NanniesPage.tsx";
import { FavoritesPage } from "./pages/FavoritesPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";

export function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route element={<PageContainer />}>
          <Route path="/nannies" element={<NanniesPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}

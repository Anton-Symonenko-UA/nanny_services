import { Toaster } from "react-hot-toast";
import { Route, Routes } from "react-router";
import { Header } from "./components/Header.tsx";
import { PageContainer } from "./components/PageContainer.tsx";
import { PrivateRoute } from "./components/PrivateRoute.tsx";
import { useCurrentUser } from "./data/useCurrentUser.ts";
import { HomePage } from "./pages/HomePage.tsx";
import { NanniesPage } from "./pages/NanniesPage.tsx";
import { FavoritesPage } from "./pages/FavoritesPage.tsx";
import { NotFoundPage } from "./pages/NotFoundPage.tsx";

export function App() {
  // The only observer, so that the header and the routes always agree.
  const user = useCurrentUser();

  return (
    <>
      <Header user={user} />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route element={<PageContainer />}>
          <Route path="/nannies" element={<NanniesPage />} />
          <Route element={<PrivateRoute user={user} />}>
            <Route path="/favorites" element={<FavoritesPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}

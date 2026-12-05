import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { RequireAuth } from './components/routing/RequireAuth';
import { ScrollToTop } from './components/routing/ScrollToTop';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AddRecipePage } from './pages/AddRecipePage';
import { EditRecipePage } from './pages/EditRecipePage';
import { MyRecipesPage } from './pages/MyRecipesPage';
import { AdminPage } from './pages/AdminPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { useAuthStore } from './store/authStore';

function App() {
  const bootstrap = useAuthStore((s) => s.bootstrap);

  // Восстанавливаем сессию один раз при старте приложения
  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/add-recipe"
            element={
              <RequireAuth>
                <AddRecipePage />
              </RequireAuth>
            }
          />
          <Route
            path="/edit-recipe/:id"
            element={
              <RequireAuth>
                <EditRecipePage />
              </RequireAuth>
            }
          />
          <Route
            path="/my-recipes"
            element={
              <RequireAuth>
                <MyRecipesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth adminOnly>
                <AdminPage />
              </RequireAuth>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;

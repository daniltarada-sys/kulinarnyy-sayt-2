import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Возвращает страницу к началу при смене маршрута. */
export const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return null;
};

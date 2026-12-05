import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { Toaster } from '../ui/Toaster';

export const Layout = () => (
  <div className="flex min-h-screen flex-col bg-surface">
    <Header />
    <main className="flex-grow">
      <Outlet />
    </main>
    <Footer />
    <Toaster />
  </div>
);

import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export const NotFoundPage = () => (
  <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
    <span className="font-display text-7xl font-extrabold text-brand-200">404</span>
    <h1 className="mt-4 font-display text-2xl font-extrabold text-ink-900">
      Такой страницы нет
    </h1>
    <p className="mt-2 text-ink-500">
      Возможно, ссылка устарела. Вернитесь к рецептам — там всё на месте.
    </p>
    <Link to="/" className="mt-8">
      <Button>К рецептам</Button>
    </Link>
  </div>
);

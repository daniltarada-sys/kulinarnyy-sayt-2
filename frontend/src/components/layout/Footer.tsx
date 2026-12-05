import { Link } from 'react-router-dom';

export const Footer = () => (
  <footer className="mt-auto border-t border-ink-100 bg-white">
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-fade text-base">
            🍳
          </span>
          <span className="font-display text-base font-extrabold text-ink-900">Кулинар</span>
        </div>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-500">
          Рецепты с расчётом КБЖУ и подсказками по замене ингредиентов.
        </p>
      </div>

      <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-600">
        <Link to="/" className="transition-colors hover:text-brand-600">
          Главная
        </Link>
        <Link to="/add-recipe" className="transition-colors hover:text-brand-600">
          Добавить рецепт
        </Link>
        <Link to="/my-recipes" className="transition-colors hover:text-brand-600">
          Мои рецепты
        </Link>
      </nav>

      <p className="text-xs text-ink-400">
        © {new Date().getFullYear()} Кулинар. Учебный проект.
      </p>
    </div>
  </footer>
);

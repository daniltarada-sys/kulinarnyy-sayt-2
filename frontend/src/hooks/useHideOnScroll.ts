import { useEffect, useRef, useState } from 'react';

interface ScrollState {
  /** Шапку нужно спрятать (прокрутка вниз) */
  hidden: boolean;
  /** Страница уже прокручена — можно добавить тень */
  scrolled: boolean;
}

/**
 * Прячет шапку при прокрутке вниз и возвращает при прокрутке вверх.
 *
 * Особенности:
 * - небольшой «мёртвый» порог, чтобы шапка не дёргалась от микроколебаний;
 * - вверху страницы шапка всегда видна;
 * - обработчик навешивается один раз и снимается при размонтировании;
 * - чтение scrollY идёт через requestAnimationFrame, чтобы не нагружать браузер.
 */
export function useHideOnScroll(threshold = 12, topOffset = 96): ScrollState {
  const [state, setState] = useState<ScrollState>({ hidden: false, scrolled: false });

  const lastY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    lastY.current = window.scrollY;

    const update = () => {
      ticking.current = false;
      const y = window.scrollY;
      const delta = y - lastY.current;

      setState((prev) => {
        const scrolled = y > 8;
        let hidden = prev.hidden;

        if (y <= topOffset) {
          hidden = false; // у верха страницы шапка всегда на месте
        } else if (delta > threshold) {
          hidden = true; // листаем вниз — прячем
        } else if (delta < -threshold) {
          hidden = false; // листаем вверх — показываем
        }

        if (prev.hidden === hidden && prev.scrolled === scrolled) return prev;
        return { hidden, scrolled };
      });

      lastY.current = y;
    };

    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();

    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold, topOffset]);

  return state;
}

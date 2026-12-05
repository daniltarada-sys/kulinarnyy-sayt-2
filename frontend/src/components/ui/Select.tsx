import React, { forwardRef, useId } from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  options: readonly string[];
}

/** Выпадающий список в том же визуальном стиле, что и Input. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, id, className = '', ...props }, ref) => {
    const autoId = useId();
    const selectId = id ?? autoId;

    return (
      <div className="mb-5 flex flex-col">
        <label htmlFor={selectId} className="mb-2 text-sm font-medium text-ink-700">
          {label}
        </label>
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={error ? true : undefined}
            className={[
              'field-base appearance-none pr-10',
              error ? 'border-red-400 focus:border-red-500' : '',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            {...props}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-400"
          >
            ▾
          </span>
        </div>
        {error && (
          <span role="alert" className="mt-1.5 text-xs font-medium text-red-500">
            {error}
          </span>
        )}
      </div>
    );
  },
);

Select.displayName = 'Select';

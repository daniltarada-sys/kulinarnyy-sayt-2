import React, { forwardRef, useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className = '', ...props }, ref) => {
    // Свой id нужен, чтобы клик по подписи фокусировал поле
    const autoId = useId();
    const inputId = id ?? autoId;
    const errorId = `${inputId}-error`;

    return (
      <div className="mb-5 flex flex-col">
        <label htmlFor={inputId} className="mb-2 text-sm font-medium text-ink-700">
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={[
            'field-base',
            error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10' : '',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {hint && !error && <span className="mt-1.5 text-xs text-ink-400">{hint}</span>}
        {error && (
          <span id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-red-500">
            {error}
          </span>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';

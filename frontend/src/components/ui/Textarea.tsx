import React, { forwardRef, useId } from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, id, className = '', ...props }, ref) => {
    const autoId = useId();
    const textareaId = id ?? autoId;

    return (
      <div className="mb-5 flex flex-col">
        <label htmlFor={textareaId} className="mb-2 text-sm font-medium text-ink-700">
          {label}
        </label>
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={error ? true : undefined}
          className={[
            'field-base resize-y leading-relaxed',
            error ? 'border-red-400 focus:border-red-500' : '',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {hint && !error && <span className="mt-1.5 text-xs text-ink-400">{hint}</span>}
        {error && (
          <span role="alert" className="mt-1.5 text-xs font-medium text-red-500">
            {error}
          </span>
        )}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';

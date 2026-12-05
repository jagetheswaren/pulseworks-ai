import { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  { label, error, className = '', rightElement = null, id, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-ink mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          ref={ref}
          className={`w-full h-11 rounded-input bg-white border px-3.5 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none ${
            error ? 'border-coral focus:border-coral' : 'border-line focus:border-ink'
          } ${rightElement ? 'pr-10' : ''} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightElement}</div>
        )}
      </div>
      {error && <p className="mt-1 text-xs font-medium text-coral">{error}</p>}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, className = '', id, rows = 4, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-ink mb-1.5">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        ref={ref}
        rows={rows}
        className={`w-full rounded-input bg-white border p-3.5 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none ${
          error ? 'border-coral focus:border-coral' : 'border-line focus:border-ink'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs font-medium text-coral">{error}</p>}
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, children, className = '', id, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-ink mb-1.5">
          {label}
        </label>
      )}
      <select
        id={inputId}
        ref={ref}
        className={`w-full h-11 rounded-input bg-white border px-3.5 text-sm text-ink transition-colors focus:outline-none ${
          error ? 'border-coral focus:border-coral' : 'border-line focus:border-ink'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs font-medium text-coral">{error}</p>}
    </div>
  );
});

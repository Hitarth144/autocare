import React, { useEffect } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const PageHeader = ({ title, subtitle, icon: Icon, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-5 w-5 shrink-0 text-muted" />}
        <h1 className="truncate text-xl font-bold text-ink">{title}</h1>
      </div>
      {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
  </div>
);

export const Card = ({ children, className = '' }) => (
  <div className={`rounded-xl border border-line bg-surface shadow-sm ${className}`}>{children}</div>
);

export const StatCard = ({ title, value, icon: Icon }) => (
  <Card className="p-4">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-muted">{title}</p>
        <p className="mt-2 text-2xl font-bold text-ink">{value}</p>
      </div>
      {Icon && (
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-subtle">
          <Icon className="h-4 w-4 text-muted" />
        </div>
      )}
    </div>
  </Card>
);

export const Button = ({ children, variant = 'primary', size = 'md', className = '', ...props }) => {
  const variants = {
    primary: 'border-transparent bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm hover:from-blue-700 hover:to-indigo-700',
    secondary: 'border-line bg-surface text-ink hover:bg-hover',
    danger: 'border-danger bg-danger-subtle text-danger',
  };
  const sizes = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-xs' };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const Input = ({ className = '', ...props }) => (
  <input
    className={`h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-subtle ${className}`}
    {...props}
  />
);

export const StatusBadge = ({ children, tone = 'neutral' }) => {
  const tones = {
    neutral: 'border-line bg-subtle text-muted',
    success: 'border-success bg-success-subtle text-success',
    warning: 'border-warning bg-warning-subtle text-warning',
    danger: 'border-danger bg-danger-subtle text-danger',
    info: 'border-primary bg-primary-subtle text-primary',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-1 text-[11px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
};

export const Toolbar = ({ children, search, onSearchChange, searchPlaceholder }) => (
  <Card className="p-3">
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      {search !== undefined && (
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
          className="lg:max-w-sm"
        />
      )}
      {children && <div className="flex flex-wrap items-center gap-2 lg:ml-auto">{children}</div>}
    </div>
  </Card>
);

export const DataTable = ({ columns, rows, loading, emptyTitle = 'No records found', emptyDescription, emptyAction }) => (
  <Card className="overflow-hidden">
    {loading ? (
      <div className="space-y-3 p-4">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-10 animate-pulse rounded-lg bg-subtle" />
        ))}
      </div>
    ) : rows.length === 0 ? (
      <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b border-line bg-subtle text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={`px-4 py-3 font-semibold ${column.align === 'right' ? 'text-right' : ''}`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-muted">
            {rows.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-hover">
                {columns.map((column) => (
                  <td key={column.key} className={`px-4 py-3.5 ${column.align === 'right' ? 'text-right' : ''}`}>
                    {column.render ? column.render(row) : row[column.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Card>
);

export const EmptyState = ({ title, description, action }) => (
  <div className="flex min-h-40 flex-col items-center justify-center px-6 py-10 text-center">
    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted">
      <AlertCircle className="h-5 w-5" />
    </div>
    <p className="text-sm font-semibold text-ink">{title}</p>
    {description && <p className="mt-1 max-w-sm text-xs text-muted">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <Card className="flex items-center justify-between gap-4 border-danger bg-danger-subtle p-4">
    <div className="flex min-w-0 items-center gap-3">
      <AlertCircle className="h-4 w-4 shrink-0 text-danger" />
      <p className="text-xs font-medium text-danger">{message}</p>
    </div>
    {onRetry && (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        <RefreshCw className="h-3.5 w-3.5" />
        Retry
      </Button>
    )}
  </Card>
);

export const Modal = ({ open, title, onClose, children, footer }) => {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
      <div role="dialog" aria-modal="true" className="relative z-[60] max-h-[90vh] w-full max-w-lg overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-sm font-bold text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-lg leading-none text-muted hover:bg-hover hover:text-ink" aria-label="Close">
            ×
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
};

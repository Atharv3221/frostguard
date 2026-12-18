import { useId } from 'react'
import {
  CaretDownIcon, CheckCircleIcon, SnowflakeIcon, SpinnerGapIcon,
  WarningCircleIcon, WarningIcon,
} from '@phosphor-icons/react'

const buttonStyles = {
  primary: 'bg-action text-on-action enabled:hover:brightness-90',
  secondary: 'bg-surface text-action border border-outline enabled:hover:bg-selected',
  danger: 'bg-danger text-surface enabled:hover:brightness-90',
}

export function Button({ variant = 'primary', icon: Icon, busy = false, disabled, children, ...props }) {
  return (
    <button type="button" {...props} disabled={disabled || busy} aria-busy={busy}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 py-3 font-bold transition-[scale,filter] enabled:active:scale-[0.98] disabled:opacity-60 ${buttonStyles[variant]}`}>
      {busy ? <SpinnerGapIcon aria-hidden size={22} className="animate-spin" />
        : Icon && <Icon aria-hidden size={22} />}
      {children}
    </button>
  )
}

export function Field({ label, error, hint, children, ...props }) {
  const id = useId()
  const input = {
    ...props,
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': error || hint ? id + '-note' : undefined,
    className: 'min-h-12 w-full min-w-0 rounded-control border border-outline bg-surface px-3 py-2 text-ink aria-invalid:border-danger disabled:opacity-60',
  }
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="font-semibold">{label}</label>
      {children ? (
        <div className="relative">
          <select {...input} className={input.className + ' appearance-none pr-10'}>{children}</select>
          <CaretDownIcon className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" aria-hidden />
        </div>
      ) : <input {...input} />}
      {(hint || error) && (
        <span id={id + '-note'} className={error ? 'text-danger' : 'text-muted'}>
          {error && <WarningCircleIcon aria-hidden className="mr-1 inline" />}
          {error || hint}
        </span>
      )}
    </div>
  )
}

export function CheckField({ children, ...props }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3">
      <input {...props} type="checkbox" className="size-6 shrink-0 accent-action" />
      {children}
    </label>
  )
}

const riskStyles = {
  high: [SnowflakeIcon, 'bg-danger-bg text-danger'],
  medium: [WarningIcon, 'bg-caution-bg text-caution'],
  low: [CheckCircleIcon, 'bg-selected text-action'],
}

export function RiskLabel({ level, children }) {
  const [Icon, style] = riskStyles[level]
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-bold ${style}`}>
      <Icon aria-hidden size={20} weight="bold" />
      {children}
    </span>
  )
}

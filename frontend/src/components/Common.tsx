import { Alert, AlertDescription } from './ui/alert'
import { Skeleton } from './ui/skeleton'
import { Spinner } from './ui/spinner'
import { useId, type FormHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Film } from 'lucide-react'
import { useUi } from '@/lib/ui'
import { Input } from './ui/input'
import { Button } from './ui/button'
import './loading.css'

export function LoadingTransition({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <div className="loading-view" data-loading={loading}>
      <div className="loading-view-screen" aria-hidden={!loading}>
        <Loading screen />
      </div>
      <div className="loading-view-content" inert={loading}>
        {children}
      </div>
    </div>
  )
}

export function Loading({ cards, screen = false }: { cards?: number; screen?: boolean }) {
  const { t } = useUi()
  const label = t('Yüklənir…', 'Loading…')
  if (cards) {
    return (
      <div role="status" aria-label={label} className="poster-grid">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} aria-hidden="true">
            <Skeleton className="aspect-[2/3] motion-reduce:animate-none" />
            <Skeleton className="mt-2.5 h-4 w-3/4 motion-reduce:animate-none" />
            <Skeleton className="mt-2 h-3 w-1/2 motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    )
  }
  if (screen) {
    return (
      <div role="status" className="loading-screen">
        <Spinner aria-hidden="true" className="loading-spinner" strokeWidth={1.2} />
        <span className="brand loading-brand" aria-hidden="true">
          Meqa<span>Flix</span>
        </span>
        <span className="sr-only">{label}</span>
      </div>
    )
  }
  return (
    <div role="status" className="panel flex items-center gap-3">
      <Spinner aria-hidden="true" className="text-primary motion-reduce:animate-none" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  )
}
export function Failure({ error, retry }: { error: unknown; retry: () => void }) {
  const { t, errorText } = useUi()
  return (
    <Alert variant="destructive" className="empty">
      <AlertDescription>{errorText(error)}</AlertDescription>
      <Button variant="outline" onClick={retry}>
        {t('Yenidən cəhd et', 'Try again')}
      </Button>
    </Alert>
  )
}
export function Empty({ children, showIcon = true }: { children: ReactNode; showIcon?: boolean }) {
  return (
    <div className="empty">
      {showIcon && <Film aria-hidden="true" />}
      <p>{children}</p>
    </div>
  )
}
export function Page({ title, children, extra }: { title: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{title}</h1>
        {extra}
      </div>
      {children}
    </div>
  )
}
export function Section({ title, to, children }: { title: string; to?: string; children: ReactNode }) {
  const { t } = useUi()
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {to && (
          <Link className="more" to={to}>
            {t('Hamısına bax', 'View all')} <ArrowRight size={16} />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
export function Form({ children, ...props }: FormHTMLAttributes<HTMLFormElement>) {
  const { t } = useUi()
  return (
    <form
      {...props}
      onInvalid={(event) => {
        const input = event.target as HTMLInputElement
        input.setCustomValidity(
          input.validity.valueMissing
            ? t('Bu sahəni doldurun.', 'Please fill in this field.')
            : t('Bu sahənin formatını və uzunluğunu yoxlayın.', 'Check the format and length of this field.'),
        )
      }}
      onInput={(event) => {
        const field = event.target as HTMLInputElement
        field.setCustomValidity?.('')
      }}
    >
      {children}
    </form>
  )
}
export function Field({
  label,
  name,
  type = 'text',
  defaultValue,
  minLength,
  maxLength,
  autoComplete,
}: {
  label: string
  name: string
  type?: string
  defaultValue?: string
  minLength?: number
  maxLength?: number
  autoComplete?: string
}) {
  const id = useId()
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <Input
        id={id}
        name={name}
        type={type}
        required
        defaultValue={defaultValue}
        minLength={minLength}
        maxLength={maxLength}
        autoComplete={autoComplete}
      />
    </label>
  )
}

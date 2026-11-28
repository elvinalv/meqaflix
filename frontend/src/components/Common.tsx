import { useId, type FormHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Film } from 'lucide-react'
import { useUi } from '@/lib/ui'
import { Input } from './ui/input'
import { Button } from './ui/button'

export function Loading({ cards = false }: { cards?: boolean }) {
  const { t } = useUi()
  return (
    <div
      role="status"
      aria-label={t('Yüklənir', 'Loading')}
      className={cards ? 'poster-grid busy-grid' : 'panel'}
    >
      {Array.from({ length: cards ? 6 : 2 }, (_, i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  )
}
export function Failure({ error, retry }: { error: unknown; retry: () => void }) {
  const { t, errorText } = useUi()
  return (
    <div className="empty" role="alert">
      <p>{errorText(error)}</p>
      <Button variant="outline" onClick={retry}>
        {t('Yenidən cəhd et', 'Try again')}
      </Button>
    </div>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Film aria-hidden="true" />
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

import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { useUi } from '@/lib/ui'
import { Field, Form, Page } from '@/components/Common'
import { Button } from '@/components/ui/button'
export default function Auth({ register = false }: { register?: boolean }) {
  const { t, act, dispatch } = useUi()
  const location = useLocation()
  const navigate = useNavigate()
  const session = api.useSessionQuery()
  const [login, logging] = api.useLoginMutation()
  const [signup, creating] = api.useRegisterMutation()
  const from = location.state?.from
  const target =
    typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard'
  const heading = register ? t('Qeydiyyat', 'Create account') : t('Daxil ol', 'Sign in')
  if (session.data?.user) return <Navigate to={target} replace />
  return (
    <Page title={heading}>
      <div className="auth-panel panel">
        <Form
          className="form"
          key={heading}
          onSubmit={async (e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const fields = { email: String(data.get('email')), password: String(data.get('password')) }
            if (
              await act(
                register
                  ? signup({ ...fields, name: String(data.get('name')) }).unwrap()
                  : login(fields).unwrap(),
                t('Hesabınıza daxil oldunuz.', 'You are signed in.'),
              )
            ) {
              dispatch(api.util.resetApiState())
              navigate(target, { replace: true })
            }
          }}
        >
          {register && (
            <Field name="name" label={t('Ad', 'Name')} minLength={2} maxLength={80} autoComplete="name" />
          )}
          <Field
            name="email"
            label={t('E-poçt', 'Email')}
            type="email"
            maxLength={254}
            autoComplete="email"
          />
          <Field
            name="password"
            label={
              register
                ? t('Şifrə (ən azı 8 simvol)', 'Password (at least 8 characters)')
                : t('Şifrə', 'Password')
            }
            type="password"
            minLength={register ? 8 : 1}
            autoComplete={register ? 'new-password' : 'current-password'}
          />
          <Button type="submit" disabled={logging.isLoading || creating.isLoading}>
            {heading}
          </Button>
          <Link className="more" to={register ? '/login' : '/register'} state={location.state}>
            {register
              ? t('Hesabınız var? Daxil olun.', 'Already registered? Sign in.')
              : t('Hesabınız yoxdur? Qeydiyyatdan keçin.', 'New here? Create an account.')}
          </Link>
        </Form>
      </div>
    </Page>
  )
}

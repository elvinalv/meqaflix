import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { appearance, language } from '@/lib/store'
import type { Notice } from '@/lib/types'
import { useUi } from '@/lib/ui'
import { Empty, Failure, Field, Form, Loading, Page, Section } from '@/components/Common'
import { Button } from '@/components/ui/button'

export function Profile() {
  const { t, act } = useUi()
  const user = api.useSessionQuery().data?.user
  const [save, state] = api.useEditProfileMutation()
  if (!user) return null
  return (
    <Page title={t('Profil', 'Profile')}>
      <Form
        className="panel form auth-panel"
        onSubmit={async (e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          await act(
            save({ name: String(data.get('name')), email: String(data.get('email')) }).unwrap(),
            t('Profil yeniləndi.', 'Profile updated.'),
          )
        }}
      >
        <Field label={t('Ad', 'Name')} name="name" minLength={2} maxLength={80} defaultValue={user.name} />
        <Field
          label={t('E-poçt', 'Email')}
          name="email"
          type="email"
          defaultValue={user.email}
          maxLength={254}
        />
        <Button type="submit" disabled={state.isLoading}>
          {t('Dəyişiklikləri saxla', 'Save changes')}
        </Button>
      </Form>
    </Page>
  )
}

export function Settings() {
  const { t, act, lang, theme, dispatch } = useUi()
  const user = api.useSessionQuery().data?.user
  const [save, state] = api.useChangePasswordMutation()
  return (
    <Page title={t('Parametrlər', 'Settings')}>
      <div className="split-layout">
        <section className="panel form">
          <h2>{t('Görünüş və dil', 'Appearance and language')}</h2>
          <label className="field">
            <span>{t('Dil', 'Language')}</span>
            <NativeSelect
              className="w-full"
              value={lang}
              onChange={(e) => dispatch(language(e.target.value === 'en' ? 'en' : 'az'))}
            >
              <NativeSelectOption value="az">Azərbaycan dili</NativeSelectOption>
              <NativeSelectOption value="en">English</NativeSelectOption>
            </NativeSelect>
          </label>
          <label className="field">
            <span>{t('Mövzu', 'Theme')}</span>
            <NativeSelect
              className="w-full"
              value={theme}
              onChange={(e) => dispatch(appearance(e.target.value === 'light' ? 'light' : 'dark'))}
            >
              <NativeSelectOption value="dark">{t('Tünd', 'Dark')}</NativeSelectOption>
              <NativeSelectOption value="light">{t('Açıq', 'Light')}</NativeSelectOption>
            </NativeSelect>
          </label>
        </section>
        {user && (
          <Form
            className="panel form"
            onSubmit={async (e) => {
              e.preventDefault()
              const form = e.currentTarget,
                data = new FormData(form)
              if (
                await act(
                  save({
                    currentPassword: String(data.get('current')),
                    newPassword: String(data.get('next')),
                  }).unwrap(),
                  t('Şifrə dəyişdirildi.', 'Password changed.'),
                )
              )
                form.reset()
            }}
          >
            <h2>{t('Şifrəni dəyiş', 'Change password')}</h2>
            <Field
              name="current"
              label={t('Cari şifrə', 'Current password')}
              type="password"
              autoComplete="current-password"
            />
            <Field
              name="next"
              label={t('Yeni şifrə (ən azı 8 simvol)', 'New password (at least 8 characters)')}
              type="password"
              minLength={8}
              autoComplete="new-password"
            />
            <Button type="submit" disabled={state.isLoading}>
              {t('Şifrəni yenilə', 'Update password')}
            </Button>
          </Form>
        )}
      </div>
    </Page>
  )
}

function NoticeList({ list, manage = false }: { list: Notice[]; manage?: boolean }) {
  const { t, date, act } = useUi()
  const [update, state] = api.useUpdateNoticeMutation()
  const labels = {
    welcome: t('MeqaFlix-ə xoş gəlmisiniz.', 'Welcome to MeqaFlix.'),
    role: t('Hesab rolunuz dəyişdirildi.', 'Your account role changed.'),
    password: t('Şifrəniz dəyişdirildi.', 'Your password changed.'),
    profile: t('Profiliniz yeniləndi.', 'Your profile was updated.'),
    favorite: t('Favoritlərə əlavə edildi', 'Added to favorites'),
    removed: t('Şərh silindi.', 'Comment removed.'),
  }
  if (!list.length) return <Empty>{t('Bildiriş yoxdur.', 'No notifications.')}</Empty>
  return (
    <div className="rows">
      {list.map((n) => (
        <div key={n._id} className="row">
          <div>
            {!n.read && <span className="notice-dot" aria-label={t('Oxunmayıb', 'Unread')} />}{' '}
            {labels[n.kind]}{' '}
            {n.link && (
              <Link className="more" to={n.link}>
                {n.title}
              </Link>
            )}
            <div className="meta">{date(n.createdAt)}</div>
          </div>
          {manage && (
            <div className="actions">
              {!n.read && (
                <Button
                  variant="outline"
                  disabled={state.isLoading}
                  onClick={() => act(update({ id: n._id }).unwrap())}
                >
                  {t('Oxunmuş kimi işarələ', 'Mark as read')}
                </Button>
              )}
              <Button
                variant="destructive"
                disabled={state.isLoading}
                onClick={() => act(update({ id: n._id, remove: true }).unwrap())}
              >
                {t('Sil', 'Delete')}
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
export function Notifications() {
  const { t, act } = useUi()
  const q = api.useNoticesQuery()
  const [update, state] = api.useUpdateNoticeMutation()
  return (
    <Page
      title={t('Bildirişlər', 'Notifications')}
      extra={
        q.data?.some((n) => !n.read) && (
          <Button variant="outline" disabled={state.isLoading} onClick={() => act(update({}).unwrap())}>
            {t('Hamısını oxunmuş kimi işarələ', 'Mark all as read')}
          </Button>
        )
      }
    >
      {q.isError ? (
        <Failure error={q.error} retry={q.refetch} />
      ) : q.data ? (
        <NoticeList list={q.data} manage />
      ) : (
        <Loading />
      )}
    </Page>
  )
}
export function Dashboard() {
  const { t, date } = useUi()
  const user = api.useSessionQuery().data?.user
  const q = api.useDashboardQuery()
  return (
    <Page title={t('İstifadəçi paneli', 'My dashboard')}>
      <div className="panel">
        <h2>{user?.name}</h2>
        <p>{user?.email}</p>
        <div className="actions">
          <Link className="more" to="/profile">
            {t('Profili redaktə et', 'Edit profile')}
          </Link>
          <Link className="more" to="/settings">
            {t('Parametrlər', 'Settings')}
          </Link>
        </div>
      </div>
      {q.isError ? (
        <Failure error={q.error} retry={q.refetch} />
      ) : !q.data ? (
        <Loading />
      ) : (
        <>
          <div className="metrics">
            <Link to="/favorites" className="metric">
              <strong>{q.data.favorites}</strong>
              <span>{t('Favoritlər', 'Favorites')}</span>
            </Link>
            <div className="metric">
              <strong>{q.data.comments}</strong>
              <span>{t('Şərhlər', 'Comments')}</span>
            </div>
          </div>
          <Section title={t('Son fəaliyyətlər', 'Recent activity')}>
            {q.data.activity.length ? (
              <div className="rows">
                {q.data.activity.map((a) => (
                  <div className="row" key={a.link + a.date}>
                    <div>
                      <span className="meta">
                        {a.kind === 'comment'
                          ? t('Şərh yazıldı', 'Comment posted')
                          : t('Favoritlərə əlavə edildi', 'Added to favorites')}
                      </span>
                      <Link className="more" to={a.link}>
                        {a.title}
                      </Link>
                    </div>
                    <span className="meta">{date(a.date)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>{t('Hələ fəaliyyət yoxdur.', 'No activity yet.')}</Empty>
            )}
          </Section>
          <Section title={t('Son bildirişlər', 'Recent notifications')} to="/notifications">
            <NoticeList list={q.data.notices} />
          </Section>
        </>
      )}
    </Page>
  )
}

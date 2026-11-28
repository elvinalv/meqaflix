import { useConfirmation } from '@/lib/confirmation'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Checkbox } from '@/components/ui/checkbox'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import AdminTable from '@/components/AdminTable'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '@/lib/api'
import type { Article } from '@/lib/types'
import { useUi } from '@/lib/ui'
import { Empty, Failure, Field, Form, Loading } from '@/components/Common'
import { Bar, BarChart, XAxis, YAxis } from 'recharts'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { LayoutDashboard, Users as UsersIcon, MessageSquare, Newspaper, Home } from 'lucide-react'
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'

function Overview() {
  const q = api.useStatsQuery()
  const { t, lang } = useUi()
  if (q.isError) return <Failure error={q.error} retry={q.refetch} />
  if (!q.data) return <Loading />
  const data = q.data
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [t('İstifadəçilər', 'Users'), data.users],
          [t('Şərhlər', 'Comments'), data.comments],
          [t('Xəbərlər', 'Articles'), data.news],
          [t('Favoritlər', 'Favorites'), data.favorites],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle>{label}</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">{value}</CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t('Son 7 gündə fəaliyyət', 'Activity in the last 7 days')} (UTC)</CardTitle>
        </CardHeader>
        <CardContent className="min-w-0 overflow-hidden">
          <ChartContainer
            className="h-[350px] w-full"
            config={{
              users: { label: t('Qeydiyyatlar', 'Registrations'), color: 'var(--primary)' },
              comments: { label: t('Şərhlər', 'Comments'), color: 'var(--subtle)' },
            }}
          >
            <BarChart data={data.series}>
              <XAxis
                dataKey="date"
                stroke="currentColor"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) =>
                  new Intl.DateTimeFormat(lang === 'az' ? 'az-AZ' : 'en-GB', {
                    day: 'numeric',
                    month: '2-digit',
                    timeZone: 'UTC',
                  }).format(new Date(value))
                }
              />
              <YAxis
                stroke="currentColor"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="users"
                name={t('Qeydiyyatlar', 'Registrations')}
                fill="var(--color-users)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="comments"
                name={t('Şərhlər', 'Comments')}
                fill="var(--color-comments)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}

function Users() {
  const confirm = useConfirmation()
  const q = api.useUsersQuery(),
    me = api.useSessionQuery().data?.user
  const [change, changing] = api.useUpdateUserMutation(),
    [remove, removing] = api.useDeleteUserMutation()
  const { t, act } = useUi()
  if (q.isError) return <Failure error={q.error} retry={q.refetch} />
  if (!q.data) return <Loading />
  return (
    <AdminTable
      data={q.data}
      columns={[
        { accessorKey: 'name', header: t('Ad', 'Name') },
        { accessorKey: 'email', header: t('E-poçt', 'Email') },
        {
          accessorKey: 'active',
          header: t('Vəziyyət', 'Status'),
          cell: ({ row }) => (row.original.active ? t('Aktiv', 'Active') : t('Deaktiv', 'Inactive')),
        },
        {
          id: 'actions',
          header: t('Əməliyyatlar', 'Actions'),
          cell: ({ row }) => {
            const u = row.original
            return (
              <div className="actions">
                <NativeSelect
                  className="w-full"
                  aria-label={t('İstifadəçinin rolu', 'User role') + ' — ' + u.name}
                  disabled={u.id === me?.id || changing.isLoading}
                  value={u.role}
                  onChange={(e) => {
                    const role = e.target.value === 'admin' ? 'admin' : 'user'
                    confirm(t('İstifadəçinin rolu dəyişdirilsin?', 'Change this user’s role?'), () => {
                      void act(change({ id: u.id, role }).unwrap())
                    })
                  }}
                >
                  <NativeSelectOption value="user">{t('İstifadəçi', 'User')}</NativeSelectOption>
                  <NativeSelectOption value="admin">{t('İnzibatçı', 'Administrator')}</NativeSelectOption>
                </NativeSelect>
                {u.id !== me?.id && (
                  <>
                    <Button
                      variant="outline"
                      disabled={changing.isLoading}
                      onClick={() => act(change({ id: u.id, active: !u.active }).unwrap())}
                    >
                      {u.active ? t('Deaktiv et', 'Deactivate') : t('Aktiv et', 'Activate')}
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={removing.isLoading}
                      onClick={() =>
                        confirm(
                          t('Bu hesab və ona aid məlumatlar silinsin?', 'Delete this account and its data?'),
                          () => {
                            void act(remove(u.id).unwrap())
                          },
                        )
                      }
                    >
                      {t('Sil', 'Delete')}
                    </Button>
                  </>
                )}
              </div>
            )
          },
        },
      ]}
    />
  )
}

function Moderation() {
  const confirm = useConfirmation()
  const q = api.useAdminCommentsQuery()
  const [remove, state] = api.useDeleteCommentMutation()
  const { t, date, act } = useUi()
  if (q.isError) return <Failure error={q.error} retry={q.refetch} />
  if (!q.data) return <Loading />
  return q.data.length ? (
    <div className="rows">
      {q.data.map((c) => (
        <div key={c._id} className="row">
          <div>
            <Link className="more" to={'/' + c.type + '/' + c.movieId}>
              {c.title}
            </Link>
            <p>{c.body}</p>
            <span className="meta">
              {c.user?.name} · {date(c.createdAt)}
            </span>
          </div>
          <Button
            variant="destructive"
            disabled={state.isLoading}
            onClick={() =>
              confirm(t('Şərh silinsin?', 'Delete this comment?'), () => {
                void act(remove(c._id).unwrap())
              })
            }
          >
            {t('Sil', 'Delete')}
          </Button>
        </div>
      ))}
    </div>
  ) : (
    <Empty>{t('Şərh yoxdur.', 'No comments.')}</Empty>
  )
}
function Editor() {
  const confirm = useConfirmation()
  const q = api.useAdminNewsQuery()
  const [article, setArticle] = useState<Article | null>(null)
  const [save, saving] = api.useSaveNewsMutation(),
    [remove, removing] = api.useDeleteNewsMutation()
  const { t, act } = useUi()
  return (
    <div className="split-layout">
      <Form
        key={article?._id || 'new'}
        className="panel form"
        onSubmit={async (e) => {
          e.preventDefault()
          const form = e.currentTarget,
            data = new FormData(form)
          const ok = await act(
            save({
              id: article?._id,
              title: String(data.get('title')),
              body: String(data.get('body')),
              published: data.get('published') === 'on',
            }).unwrap(),
            t('Xəbər saxlanıldı.', 'Article saved.'),
          )
          if (ok) {
            form.reset()
            setArticle(null)
          }
        }}
      >
        <h2>{article ? t('Xəbəri redaktə et', 'Edit article') : t('Xəbər əlavə et', 'Create article')}</h2>
        <Field
          name="title"
          label={t('Başlıq', 'Title')}
          defaultValue={article?.title}
          minLength={2}
          maxLength={160}
        />
        <label className="field">
          <span>{t('Mətn', 'Article text')}</span>
          <Textarea
            name="body"
            rows={8}
            minLength={2}
            maxLength={25000}
            required
            defaultValue={article?.body}
          />
        </label>
        <div className="flex items-center gap-2">
          <Checkbox id="publish-article" name="published" value="on" defaultChecked={article?.published} />
          <label htmlFor="publish-article">{t('Yayımla', 'Publish')}</label>
        </div>
        <div className="actions">
          <Button type="submit" disabled={saving.isLoading}>
            {t('Saxla', 'Save')}
          </Button>
          {article && (
            <Button variant="outline" onClick={() => setArticle(null)}>
              {t('Ləğv et', 'Cancel')}
            </Button>
          )}
        </div>
      </Form>
      {q.isError ? (
        <Failure error={q.error} retry={q.refetch} />
      ) : !q.data ? (
        <Loading />
      ) : q.data.length ? (
        <div className="rows">
          {q.data.map((n) => (
            <div className="row" key={n._id}>
              <div>
                <strong>{n.title}</strong>
                <div className="meta">
                  {n.published ? t('Yayımlanıb', 'Published') : t('Qaralama', 'Draft')}
                </div>
              </div>
              <div className="actions">
                <Button variant="outline" onClick={() => setArticle(n)}>
                  {t('Redaktə et', 'Edit')}
                </Button>
                <Button
                  variant="destructive"
                  disabled={removing.isLoading}
                  onClick={() =>
                    confirm(t('Xəbər silinsin?', 'Delete this article?'), async () => {
                      if (await act(remove(n._id).unwrap())) {
                        setArticle((current) => (current?._id === n._id ? null : current))
                      }
                    })
                  }
                >
                  {t('Sil', 'Delete')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty>{t('Hələ xəbər yoxdur.', 'No articles yet.')}</Empty>
      )}
    </div>
  )
}
export default function Admin() {
  const { t } = useUi()
  const [params, setParams] = useSearchParams()
  const section = params.get('section') || 'overview'
  const entries = [
    { key: 'overview', label: t('İcmal', 'Overview'), icon: LayoutDashboard },
    { key: 'users', label: t('İstifadəçilər', 'Users'), icon: UsersIcon },
    { key: 'comments', label: t('Şərhlər', 'Comments'), icon: MessageSquare },
    { key: 'news', label: t('Xəbərlər', 'News'), icon: Newspaper },
  ]
  const current = entries.find((e) => e.key === section) || entries[0]
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <Link to="/" className="p-2 text-lg font-bold">
            MeqaFlix
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {entries.map((e) => (
                  <SidebarMenuItem key={e.key}>
                    <SidebarMenuButton
                      isActive={e.key === current.key}
                      tooltip={e.label}
                      onClick={() => setParams({ section: e.key })}
                    >
                      <e.icon />
                      <span>{e.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenuButton asChild>
            <Link to="/">
              <Home />
              <span>{t('Sayta qayıt', 'Return to site')}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 items-center gap-4 border-b px-5">
          <SidebarTrigger />
          <span>{t('Admin paneli', 'Admin dashboard')}</span>
        </header>
        <div className="min-w-0 flex-1 space-y-6 p-4 md:p-8">
          <h1 className="text-2xl font-bold">{current.label}</h1>
          {current.key === 'users' ? (
            <Users />
          ) : current.key === 'comments' ? (
            <Moderation />
          ) : current.key === 'news' ? (
            <Editor />
          ) : (
            <Overview />
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

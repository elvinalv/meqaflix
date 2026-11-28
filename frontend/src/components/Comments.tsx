import { useConfirmation } from '@/lib/confirmation'
import { Textarea } from '@/components/ui/textarea'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '@/lib/api'
import { useUi } from '@/lib/ui'
import type { TitleKey } from '@/lib/types'
import { Empty, Failure, Form, Loading, Section } from './Common'
import { Button } from './ui/button'

export default function Comments({ item }: { item: TitleKey }) {
  const confirm = useConfirmation()
  const { t, act, date } = useUi()
  const location = useLocation()
  const user = api.useSessionQuery().data?.user
  const query = api.useCommentsQuery(item)
  const [create, creating] = api.useAddCommentMutation()
  const [edit, editing] = api.useEditCommentMutation()
  const [remove, removing] = api.useDeleteCommentMutation()
  const [editId, setEditId] = useState('')
  function editor(id = '', initial = '') {
    return (
      <Form
        className="form"
        key={id}
        onSubmit={async (e) => {
          e.preventDefault()
          const form = e.currentTarget
          const body = String(new FormData(form).get('body') || '').trim()
          const ok = await act(
            id ? edit({ id, body }).unwrap() : create({ ...item, body }).unwrap(),
            t('Şərh saxlanıldı.', 'Comment saved.'),
          )
          if (ok) {
            form.reset()
            setEditId('')
          }
        }}
      >
        <label className="field">
          <span>{id ? t('Şərhi redaktə et', 'Edit comment') : t('Şərhiniz', 'Your comment')}</span>
          <Textarea name="body" rows={3} maxLength={1500} required defaultValue={initial} />
        </label>
        <div className="actions">
          <Button type="submit" disabled={creating.isLoading || editing.isLoading}>
            {id ? t('Saxla', 'Save') : t('Şərh yaz', 'Post comment')}
          </Button>
          {id && (
            <Button variant="outline" onClick={() => setEditId('')}>
              {t('Ləğv et', 'Cancel')}
            </Button>
          )}
        </div>
      </Form>
    )
  }
  return (
    <Section title={t('Şərhlər', 'Comments')}>
      {user ? (
        editor()
      ) : (
        <Link className="more" to="/login" state={{ from: location.pathname }}>
          {t('Şərh yazmaq üçün daxil olun', 'Sign in to comment')}
        </Link>
      )}
      {query.isError ? (
        <Failure error={query.error} retry={query.refetch} />
      ) : !query.data ? (
        <Loading />
      ) : !query.data.length ? (
        <Empty>{t('Hələ şərh yoxdur.', 'No comments yet.')}</Empty>
      ) : (
        <div className="rows">
          {query.data.map((c) => (
            <article className="row" key={c._id}>
              <div>
                <strong>{c.user?.name || t('İstifadəçi', 'User')}</strong>{' '}
                <small className="muted">{date(c.createdAt)}</small>
                {editId === c._id ? editor(c._id, c.body) : <p className="whitespace-pre-wrap">{c.body}</p>}
              </div>
              <div className="actions">
                {user && c.user?._id === user.id && editId !== c._id && (
                  <Button variant="outline" onClick={() => setEditId(c._id)}>
                    {t('Redaktə et', 'Edit')}
                  </Button>
                )}
                {user && (user.role === 'admin' || user.id === c.user?._id) && (
                  <Button
                    variant="destructive"
                    disabled={removing.isLoading}
                    onClick={() =>
                      confirm(t('Şərh silinsin?', 'Delete this comment?'), () => {
                        void act(remove(c._id).unwrap(), t('Şərh silindi.', 'Comment deleted.'))
                      })
                    }
                  >
                    {t('Sil', 'Delete')}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </Section>
  )
}

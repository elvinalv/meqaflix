import { Link, useParams } from 'react-router-dom'
import { api } from '@/lib/api'
import { useUi } from '@/lib/ui'
import { Empty, Failure, Loading, Page } from '@/components/Common'
export function News() {
  const { t, date } = useUi()
  const q = api.useNewsQuery()
  return (
    <Page title={t('Xəbərlər və bloq', 'News and blog')}>
      {q.isError ? (
        <Failure error={q.error} retry={q.refetch} />
      ) : !q.data ? (
        <Loading />
      ) : !q.data.length ? (
        <Empty>{t('Hələ xəbər yayımlanmayıb.', 'No articles have been published yet.')}</Empty>
      ) : (
        <div className="article-list">
          {q.data.map((n) => (
            <article key={n._id} className="panel">
              <small className="muted">{date(n.publishedAt)}</small>
              <h2>
                <Link to={'/news/' + n._id}>{n.title}</Link>
              </h2>
              <p>
                {n.body.slice(0, 220)}
                {n.body.length > 220 && '…'}
              </p>
              <Link className="more" to={'/news/' + n._id}>
                {t('Xəbəri oxu', 'Read article')}
              </Link>
            </article>
          ))}
        </div>
      )}
    </Page>
  )
}
export function ArticlePage() {
  const { id = '' } = useParams()
  const q = api.useArticleQuery(id)
  const { t, date } = useUi()
  return (
    <div className="wrap page">
      {q.isError ? (
        <Failure error={q.error} retry={q.refetch} />
      ) : !q.currentData ? (
        <Loading />
      ) : (
        <article className="article">
          <Link className="more" to="/news">
            {t('Bütün xəbərlər', 'All articles')}
          </Link>
          <h1>{q.currentData.title}</h1>
          <div className="meta">{date(q.currentData.publishedAt)}</div>
          <p className="whitespace-pre-wrap">{q.currentData.body}</p>
        </article>
      )}
    </div>
  )
}

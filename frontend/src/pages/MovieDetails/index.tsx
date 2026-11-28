import { useParams } from 'react-router-dom'
import { Star } from 'lucide-react'
import { api } from '@/lib/api'
import { genres, useUi } from '@/lib/ui'
import type { Kind } from '@/lib/types'
import Comments from '@/components/Comments'
import { FavoriteButton, Poster } from '@/components/MovieCard'
import { Failure, Loading } from '@/components/Common'
export default function MovieDetails({ type }: { type: Kind }) {
  const { id = '' } = useParams()
  const query = api.useMovieQuery({ type, id })
  const { t, lang, date } = useUi()
  const m = query.currentData
  if (!m)
    return (
      <div className="wrap page">
        {query.isError ? <Failure error={query.error} retry={query.refetch} /> : <Loading />}
      </div>
    )
  const facts = [
    [t('Janr', 'Genre'), m.genres.map((g) => (lang === 'az' ? genres[g] || g : g)).join(', ')],
    [t('Buraxılış tarixi', 'Release date'), date(m.released) || m.year],
    [t('Müddət', 'Runtime'), lang === 'az' ? m.runtime.replace(/min(utes)?/i, 'dəq') : m.runtime],
    [t('Rejissor', 'Director'), m.director.join(', ')],
    [t('Aktyorlar', 'Cast'), m.cast.slice(0, 12).join(', ')],
  ]
  return (
    <div className="wrap page">
      <article className="detail-grid">
        <Poster className="details-poster" src={m.poster} title={m.title} />
        <div className="detail-main">
          <div className="eyebrow">{type === 'movie' ? t('Film', 'Film') : t('Serial', 'Series')}</div>
          <h1>{m.title}</h1>
          <div className="meta">
            {m.rating && (
              <span className="rating">
                <Star size={16} /> IMDb {m.rating}
              </span>
            )}{' '}
            {m.year}
          </div>
          <p>{(lang === 'az' && m.descriptionAz) || m.description}</p>
          <dl className="facts">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          <FavoriteButton movie={m} full />
        </div>
      </article>
      <Comments key={type + id} item={{ type, id }} />
    </div>
  )
}

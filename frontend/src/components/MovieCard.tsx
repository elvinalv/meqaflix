import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bookmark, Check, Film, Star } from 'lucide-react'
import { api } from '@/lib/api'
import type { Card, TitleKey } from '@/lib/types'
import { genres, useUi } from '@/lib/ui'

export function FavoriteButton({ movie, full = false }: { movie: TitleKey; full?: boolean }) {
  const { t, act } = useUi()
  const { data } = api.useSessionQuery()
  const list = api.useFavoritesQuery(undefined, { skip: !data?.user })
  const [mutate, state] = api.useFavoriteMutation()
  const navigate = useNavigate()
  const location = useLocation()
  const saved = !!list.data?.some((x) => x.id === movie.id && x.type === movie.type)
  const label = saved
    ? t('Favoritlərdən sil', 'Remove from favorites')
    : t('Favoritlərə əlavə et', 'Add to favorites')
  async function toggle() {
    if (!data?.user) return navigate('/login', { state: { from: location.pathname + location.search } })
    await act(
      mutate({ id: movie.id, type: movie.type, add: !saved }).unwrap(),
      saved
        ? t('Favoritlərdən silindi.', 'Removed from favorites.')
        : t('Favoritlərə əlavə edildi.', 'Added to favorites.'),
    )
  }
  return (
    <Button
      variant={full ? 'secondary' : 'ghost'}
      size={full ? 'default' : 'icon'}
      type="button"
      className={full ? 'button-link secondary' : 'save-button'}
      aria-label={label}
      title={label}
      aria-pressed={saved}
      disabled={state.isLoading || list.isFetching}
      onClick={toggle}
    >
      {saved ? <Check size={18} /> : <Bookmark size={18} />} {full && label}
    </Button>
  )
}
export function Poster({ src, title, className }: { src: string; title: string; className?: string }) {
  const [failed, setFailed] = useState('')
  if (!src || failed === src)
    return (
      <div className={'poster-fallback ' + (className || '')} aria-label={title}>
        <Film size={35} />
      </div>
    )
  return <img className={className} loading="lazy" src={src} alt={title} onError={() => setFailed(src)} />
}
export function MovieGrid({ movies }: { movies: Card[] }) {
  const { lang, t } = useUi()
  return (
    <div className="poster-grid">
      {movies.map((movie) => (
        <article className="movie-card" key={movie.type + movie.id}>
          <div className="poster-wrap">
            <Link to={'/' + movie.type + '/' + movie.id} aria-label={movie.title}>
              <Poster src={movie.poster} title={movie.title} />
            </Link>
            <FavoriteButton movie={movie} />
          </div>
          <div className="card-info">
            <h3>
              <Link to={'/' + movie.type + '/' + movie.id}>{movie.title}</Link>
            </h3>
            <div className="meta">
              {movie.year && <span>{movie.year}</span>}
              <span>
                {(lang === 'az' && genres[movie.genres[0]]) ||
                  movie.genres[0] ||
                  (movie.type === 'movie' ? t('Film', 'Film') : t('Serial', 'Series'))}
              </span>
              {movie.rating && (
                <span className="rating" aria-label={'IMDb ' + movie.rating}>
                  <Star size={12} />
                  {movie.rating}
                </span>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}

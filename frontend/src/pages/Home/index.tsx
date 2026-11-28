import { buttonVariants } from '@/components/ui/button-variants'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Star } from 'lucide-react'
import { api } from '@/lib/api'
import { genres, useUi } from '@/lib/ui'
import type { Kind } from '@/lib/types'
import { Empty, Failure, Loading, Section } from '@/components/Common'
import { FavoriteButton, MovieGrid } from '@/components/MovieCard'

const picks = ['tt0816692', 'tt1375666', 'tt1160419']
function Shelf({ type }: { type: Kind }) {
  const { t } = useUi()
  const query = api.useCatalogQuery({ type, page: 1 })
  return (
    <Section
      title={
        type === 'movie' ? t('Film seçimləri', 'Film selection') : t('Serial seçimləri', 'Series selection')
      }
      to={type === 'movie' ? '/movies' : '/series'}
    >
      {query.isLoading ? (
        <Loading cards={12} />
      ) : query.isError ? (
        <Failure error={query.error} retry={query.refetch} />
      ) : query.data?.items.length ? (
        <MovieGrid movies={query.data.items.slice(0, 12)} />
      ) : (
        <Empty>{t('Nəticə tapılmadı.', 'No results found.')}</Empty>
      )}
    </Section>
  )
}
export default function Home() {
  const { t, lang } = useUi()
  const [index, setIndex] = useState(0)
  const query = api.useMovieQuery({ type: 'movie', id: picks[index] })
  const movie = query.currentData
  return (
    <>
      {query.isLoading && <Loading screen />}
      <div hidden={query.isLoading}>
        <section className="hero" aria-label={t('Redaksiyanın seçimi', 'Editor’s selection')}>
          {(movie?.backdrop || movie?.poster) && (
            <img className="hero-image" src={movie.backdrop || movie.poster} fetchPriority="high" alt="" />
          )}
          <div className="hero-shade" />
          <div className="wrap hero-inner">
            <div className="hero-content">
              {movie ? (
                <>
                  <div className="eyebrow">{t('Redaksiyanın seçimi', 'Editor’s selection')}</div>
                  <h1>{movie.title}</h1>
                  <div className="meta">
                    {movie.rating && (
                      <span className="rating">
                        <Star size={15} /> IMDb {movie.rating}
                      </span>
                    )}
                    <span>{movie.year}</span>
                    <span>
                      {movie.genres
                        .slice(0, 2)
                        .map((g) => (lang === 'az' ? genres[g] || g : g))
                        .join(' · ')}
                    </span>
                  </div>
                  <p>{(lang === 'az' && movie.descriptionAz) || movie.description}</p>
                  <div className="actions">
                    <Link className={buttonVariants({ className: 'button-link' })} to={'/movie/' + movie.id}>
                      {t('Film haqqında', 'Explore film')} <ArrowRight size={17} />
                    </Link>
                    <FavoriteButton movie={movie} full />
                  </div>
                </>
              ) : query.isError ? (
                <Failure error={query.error} retry={query.refetch} />
              ) : (
                <Loading />
              )}
            </div>
            <div className="hero-controls">
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('Əvvəlki film', 'Previous film')}
                onClick={() => setIndex((index + picks.length - 1) % picks.length)}
              >
                <ChevronLeft />
              </Button>
              <span>{String(index + 1).padStart(2, '0')} / 03</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('Növbəti film', 'Next film')}
                onClick={() => setIndex((index + 1) % picks.length)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        </section>
        <div className="wrap">
          <Shelf type="movie" />
          <Shelf type="series" />
        </div>
      </div>
    </>
  )
}

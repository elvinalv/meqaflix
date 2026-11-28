import { useSearchParams } from 'react-router-dom'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { genres, useUi } from '@/lib/ui'
import type { Kind } from '@/lib/types'
import { Empty, Failure, Loading, Page } from './Common'
import { MovieGrid } from './MovieCard'
import { Button } from './ui/button'

export default function Catalog({ type, search = false }: { type: Kind; search?: boolean }) {
  const { t, lang } = useUi()
  const [params, setParams] = useSearchParams()
  const kind = search && params.get('type') === 'series' ? 'series' : type
  const page = Math.max(1, Math.min(9999, Math.floor(Number(params.get('page')) || 1)))
  const q = params.get('q')?.trim() || ''
  const genre = params.get('genre') || ''
  const result = api.useCatalogQuery({ type: kind, genre, q, page }, { skip: search && !q })
  function change(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }
  return (
    <Page
      title={
        search ? t('Axtarış', 'Search') : type === 'movie' ? t('Filmlər', 'Films') : t('Seriallar', 'Series')
      }
    >
      <div className="filters">
        <form
          key={q}
          className="search-form"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            change('q', String(new FormData(event.currentTarget).get('q') || '').trim())
          }}
        >
          <Search size={18} />
          <input
            name="q"
            type="search"
            maxLength={160}
            defaultValue={q}
            placeholder={t('Adına görə axtar…', 'Search by title…')}
            aria-label={t('Adına görə axtar', 'Search by title')}
          />
          <Button type="submit">{t('Axtar', 'Search')}</Button>
        </form>
        {search && (
          <label className="field">
            <span>{t('Kateqoriya', 'Category')}</span>
            <select value={kind} onChange={(e) => change('type', e.target.value)}>
              <option value="movie">{t('Filmlər', 'Films')}</option>
              <option value="series">{t('Seriallar', 'Series')}</option>
            </select>
          </label>
        )}
        <label className="field">
          <span>{t('Janr', 'Genre')}</span>
          <select value={genre} onChange={(e) => change('genre', e.target.value)}>
            <option value="">{t('Bütün janrlar', 'All genres')}</option>
            {Object.entries(genres)
              .filter(([key]) => kind === 'series' || !['Reality-TV', 'Game-Show', 'Talk-Show'].includes(key))
              .map(([en, az]) => (
                <option key={en} value={en}>
                  {lang === 'az' ? az : en}
                </option>
              ))}
          </select>
        </label>
      </div>
      {search && !q ? (
        <Empty>
          {t('Axtarış üçün film və ya serialın adını yazın.', 'Enter a film or series title to search.')}
        </Empty>
      ) : result.isError ? (
        <Failure error={result.error} retry={result.refetch} />
      ) : !result.currentData ? (
        <Loading cards />
      ) : result.currentData.items.length ? (
        <MovieGrid movies={result.currentData.items} />
      ) : (
        <Empty>{t('Nəticə tapılmadı.', 'No results found.')}</Empty>
      )}
      {(!search || q) && (page > 1 || result.currentData?.hasNext) && (
        <nav className="paginator" aria-label={t('Səhifələr', 'Pagination')}>
          <Button variant="outline" disabled={page <= 1} onClick={() => change('page', String(page - 1))}>
            <ChevronLeft />
            {t('Əvvəlki', 'Previous')}
          </Button>
          <span>
            {t('Səhifə', 'Page')} {page}
          </span>
          <Button
            variant="outline"
            disabled={!result.currentData?.hasNext || page === 9999}
            onClick={() => change('page', String(page + 1))}
          >
            {t('Növbəti', 'Next')}
            <ChevronRight />
          </Button>
        </nav>
      )}
    </Page>
  )
}

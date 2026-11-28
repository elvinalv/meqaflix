import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useSearchParams } from 'react-router-dom'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { genres, useUi } from '@/lib/ui'
import type { Kind } from '@/lib/types'
import { Empty, Failure, Loading, LoadingTransition, Page } from './Common'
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
  const items = result.currentData?.items
  const awaitingInput = search && !q
  const loading = !awaitingInput && !result.isError && !items
  const results = awaitingInput ? (
    <Empty showIcon={false}>
      {t('Axtarış üçün film və ya serialın adını yazın.', 'Enter a film or series title to search.')}
    </Empty>
  ) : result.isError ? (
    <Failure error={result.error} retry={result.refetch} />
  ) : items?.length ? (
    <MovieGrid movies={items} />
  ) : items ? (
    <Empty showIcon={!search}>{t('Nəticə tapılmadı.', 'No results found.')}</Empty>
  ) : null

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
          <InputGroup className="h-11 min-w-0 flex-1 rounded-md bg-background">
            <InputGroupAddon className="shrink-0 ps-3">
              <Search aria-hidden="true" className="size-[1.125rem] shrink-0" />
            </InputGroupAddon>
            <InputGroupInput
              name="q"
              type="search"
              maxLength={160}
              defaultValue={q}
              placeholder={t('Adına görə axtar…', 'Search by title…')}
              aria-label={t('Adına görə axtar', 'Search by title')}
            />
          </InputGroup>
          <Button type="submit">{t('Axtar', 'Search')}</Button>
        </form>
        {search && (
          <label className="field">
            <span>{t('Kateqoriya', 'Category')}</span>
            <NativeSelect className="w-full" value={kind} onChange={(e) => change('type', e.target.value)}>
              <NativeSelectOption value="movie">{t('Filmlər', 'Films')}</NativeSelectOption>
              <NativeSelectOption value="series">{t('Seriallar', 'Series')}</NativeSelectOption>
            </NativeSelect>
          </label>
        )}
        <label className="field">
          <span>{t('Janr', 'Genre')}</span>
          <NativeSelect className="w-full" value={genre} onChange={(e) => change('genre', e.target.value)}>
            <NativeSelectOption value="">{t('Bütün janrlar', 'All genres')}</NativeSelectOption>
            {Object.entries(genres)
              .filter(([key]) => kind === 'series' || !['Reality-TV', 'Game-Show', 'Talk-Show'].includes(key))
              .map(([en, az]) => (
                <NativeSelectOption key={en} value={en}>
                  {lang === 'az' ? az : en}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        </label>
      </div>
      {search ? (
        <LoadingTransition loading={loading}>{results}</LoadingTransition>
      ) : loading ? (
        <Loading cards={6} />
      ) : (
        results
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

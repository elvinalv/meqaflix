import { api } from '@/lib/api'
import { useUi } from '@/lib/ui'
import { Empty, Failure, Loading, Page } from '@/components/Common'
import { MovieGrid } from '@/components/MovieCard'
export default function Watchlist() {
  const { t } = useUi()
  const query = api.useFavoritesQuery()
  return (
    <Page title={t('Favoritlər', 'Favorites')}>
      {query.isError ? (
        <Failure error={query.error} retry={query.refetch} />
      ) : !query.data ? (
        <Loading cards={6} />
      ) : query.data.length ? (
        <MovieGrid movies={query.data} />
      ) : (
        <Empty>
          {t(
            'Hələ favoritləriniz yoxdur. Filmləri və serialları əlfəcin düyməsi ilə əlavə edə bilərsiniz.',
            'Your list is empty. Use the bookmark on a film or series to save it here.',
          )}
        </Empty>
      )}
    </Page>
  )
}

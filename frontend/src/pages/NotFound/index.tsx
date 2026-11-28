import { ArrowLeft, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { useUi } from '@/lib/ui'
import './not-found.css'

export default function NotFound() {
  const { t } = useUi()

  return (
    <section className="wrap missing-page" aria-labelledby="missing-title">
      <div className="missing-frame">
        <div className="missing-beam" aria-hidden="true" />
        <div className="missing-content">
          <div className="missing-code" aria-hidden="true">
            <span>4</span>
            <span className="missing-reel">
              <span className="missing-reel-disc" />
            </span>
            <span>4</span>
          </div>
          <h1 id="missing-title">
            <span className="sr-only">404 — </span>
            {t('Səhifə tapılmadı', 'Page not found')}
          </h1>
          <p>
            {t(
              'Bu kadr lentdən çıxıb. Axtardığın səhifənin ünvanı dəyişmiş ola bilər.',
              'This frame is missing. The page you were looking for may have moved.',
            )}
          </p>
          <div className="missing-actions">
            <Link className={buttonVariants({ size: 'lg' })} to="/">
              <ArrowLeft aria-hidden="true" />
              {t('Ana səhifəyə qayıt', 'Return home')}
            </Link>
            <Link className={buttonVariants({ variant: 'outline', size: 'lg' })} to="/search">
              <Search aria-hidden="true" />
              {t('Axtarışa keç', 'Go to search')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

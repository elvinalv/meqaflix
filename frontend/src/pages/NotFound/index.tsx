import { buttonVariants } from '@/components/ui/button-variants'
import { Link } from 'react-router-dom'
import { Page } from '@/components/Common'
import { useUi } from '@/lib/ui'
export default function NotFound() {
  const { t } = useUi()
  return (
    <Page title={t('404 — Səhifə tapılmadı', '404 — Page not found')}>
      <Link className={buttonVariants({ className: 'button-link' })} to="/">
        {t('Ana səhifəyə qayıt', 'Return home')}
      </Link>
    </Page>
  )
}

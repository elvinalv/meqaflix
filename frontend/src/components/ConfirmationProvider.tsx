import { useRef, useState, type ReactNode } from 'react'
import { ConfirmationContext, type ConfirmAction } from '@/lib/confirmation'
import { useUi } from '@/lib/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export default function ConfirmationProvider({ children }: { children: ReactNode }) {
  const { t } = useUi()
  const [action, setAction] = useState<{ title: string; run: () => void | Promise<void> } | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const cancel = useRef<HTMLButtonElement | null>(null)
  const confirm: ConfirmAction = (title, run) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setAction({ title, run })
  }
  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      <AlertDialog
        open={!!action}
        onOpenChange={(open) => {
          if (!open) setAction(null)
        }}
      >
        <AlertDialogContent initialFocus={cancel} finalFocus={() => returnFocus.current}>
          <AlertDialogHeader>
            <AlertDialogTitle>{action?.title}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={cancel}>{t('Ləğv et', 'Cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!action) return
                setAction(null)
                void action.run()
              }}
            >
              {t('Təsdiqlə', 'Confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmationContext.Provider>
  )
}

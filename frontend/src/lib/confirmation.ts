import { createContext, useContext } from 'react'

export type ConfirmAction = (title: string, run: () => void | Promise<void>) => void
export const ConfirmationContext = createContext<ConfirmAction | null>(null)

export function useConfirmation() {
  const confirm = useContext(ConfirmationContext)
  if (!confirm) throw new Error('ConfirmationProvider is required')
  return confirm
}

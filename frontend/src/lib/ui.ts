import { useDispatch, useSelector } from 'react-redux'
import { message, type Dispatch, type State } from './store'

const errors: Record<string, [string, string]> = {
  specific: ['Daha dəqiq film və ya serial adı yazın.', 'Enter a more specific title.'],
  invalid: ['Daxil etdiyiniz məlumatları yoxlayın.', 'Check the information you entered.'],
  email: ['Düzgün e-poçt ünvanı daxil edin.', 'Enter a valid email address.'],
  password: [
    'Şifrə ən azı 8 simvol və ən çoxu 72 bayt olmalıdır.',
    'Use at least 8 characters and at most 72 bytes for your password.',
  ],
  credentials: ['E-poçt və ya şifrə yanlışdır.', 'Incorrect email or password.'],
  currentPassword: ['Cari şifrə yanlışdır.', 'Your current password is incorrect.'],
  duplicate: ['Bu e-poçt ünvanı artıq qeydiyyatdan keçib.', 'This email address is already registered.'],
  session: ['Davam etmək üçün hesabınıza daxil olun.', 'Sign in to continue.'],
  forbidden: ['Bu əməliyyat üçün icazəniz yoxdur.', 'You do not have permission for this action.'],
  missing: ['Axtardığınız məlumat tapılmadı.', 'The requested item could not be found.'],
  self: [
    'Öz inzibatçı hesabınızı bu bölmədən dəyişə bilməzsiniz.',
    'You cannot change your own administrator account here.',
  ],
  reset: ['Bu hesabın şifrəsi əvvəlcə yenilənməlidir.', 'This account requires a password reset first.'],
  conflict: ['Məlumat dəyişib. Səhifəni yeniləyin.', 'The record has changed. Refresh the page.'],
  limit: [
    'Çox sayda sorğu göndərilib. Bir qədər sonra yenidən cəhd edin.',
    'Too many requests. Please try again later.',
  ],
  catalog: ['Kataloq mənbəyinə qoşulmaq alınmadı.', 'The catalog provider could not be reached.'],
  server: [
    'Serverə qoşulmaq alınmadı. Yenidən cəhd edin.',
    'Could not complete the request. Please try again.',
  ],
}
export function useUi() {
  const { lang, theme } = useSelector((s: State) => s.ui)
  const dispatch = useDispatch<Dispatch>()
  const t = (az: string, en: string) => (lang === 'az' ? az : en)
  const date = (value: string | null) =>
    value && !Number.isNaN(Date.parse(value))
      ? new Intl.DateTimeFormat(lang === 'az' ? 'az-AZ' : 'en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          timeZone: value.length === 10 ? 'UTC' : undefined,
        }).format(new Date(value))
      : ''
  function errorText(error: unknown) {
    const code = (error as { data?: { code?: string } } | null)?.data?.code || 'server'
    return t(...(errors[code] ?? errors.server))
  }
  function notify(text: string, error = false) {
    dispatch(message({ text, error, id: Date.now() }))
  }
  async function act(request: Promise<unknown>, success?: string) {
    try {
      await request
      if (success) notify(success)
      return true
    } catch (error) {
      notify(errorText(error), true)
      return false
    }
  }
  return { t, lang, theme, date, dispatch, errorText, notify, act }
}
export const genres: Record<string, string> = {
  Action: 'Döyüş',
  Adventure: 'Macəra',
  Animation: 'Animasiya',
  Biography: 'Bioqrafiya',
  Comedy: 'Komediya',
  Crime: 'Kriminal',
  Documentary: 'Sənədli',
  Drama: 'Dram',
  Family: 'Ailə',
  Fantasy: 'Fantastika',
  History: 'Tarixi',
  Horror: 'Qorxu',
  Mystery: 'Detektiv',
  Romance: 'Romantika',
  'Sci-Fi': 'Elmi fantastika',
  Sport: 'İdman',
  Thriller: 'Triller',
  War: 'Müharibə',
  Western: 'Vestern',
  'Reality-TV': 'Realiti-şou',
  'Talk-Show': 'Tok-şou',
  'Game-Show': 'Oyun şousu',
}

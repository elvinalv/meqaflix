import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { api } from './api'

export type Lang = 'az' | 'en'
export type Theme = 'dark' | 'light'
type Toast = { text: string; error: boolean; id: number }
const ui = createSlice({
  name: 'ui',
  initialState: {
    lang: (localStorage.getItem('meqaflix-lang') === 'en' ? 'en' : 'az') as Lang,
    theme: (localStorage.getItem('meqaflix-theme') === 'light' ? 'light' : 'dark') as Theme,
    toast: null as Toast | null,
  },
  reducers: {
    language(state, action: PayloadAction<Lang>) {
      state.lang = action.payload
    },
    appearance(state, action: PayloadAction<Theme>) {
      state.theme = action.payload
    },
    message(state, action: PayloadAction<Toast | null>) {
      state.toast = action.payload
    },
  },
})
export const { language, appearance, message } = ui.actions
export const store = configureStore({
  reducer: { ui: ui.reducer, [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
})
setupListeners(store.dispatch)
export type State = ReturnType<typeof store.getState>
export type Dispatch = typeof store.dispatch

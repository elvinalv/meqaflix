import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type {
  Article,
  Card,
  CommentItem,
  DashboardData,
  Kind,
  Movie,
  NewsInput,
  Notice,
  Stats,
  TitleKey,
  User,
} from './types'

const base = fetchBaseQuery({ baseUrl: import.meta.env.VITE_API_URL || '/api', credentials: 'include' })
const path = ({ type, id }: TitleKey) => type + '/' + encodeURIComponent(id)
type Account = { user: User }
type Login = { email: string; password: string }
export const api = createApi({
  reducerPath: 'api',
  baseQuery: async (args, context, extra) => {
    const result = await base(args, context, extra)
    if (result.error?.status === 401 && !['session', 'login', 'register'].includes(context.endpoint)) {
      context.dispatch(api.util.invalidateTags(['Session']))
    }
    return result
  },
  tagTypes: ['Session', 'Favorites', 'Comments', 'News', 'Notices', 'Dashboard', 'Users', 'Stats'],
  endpoints: (b) => ({
    catalog: b.query<
      { items: Movie[]; hasNext: boolean },
      { type: Kind; page: number; q?: string; genre?: string }
    >({
      query: (params) => ({ url: '/catalog', params }),
    }),
    movie: b.query<Movie, TitleKey>({ query: (key) => '/catalog/' + path(key) }),
    session: b.query<{ user: User | null }, void>({
      query: () => '/auth/session',
      providesTags: ['Session'],
    }),
    login: b.mutation<Account, Login>({ query: (body) => ({ url: '/auth/login', method: 'POST', body }) }),
    register: b.mutation<Account, Login & { name: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    logout: b.mutation<void, void>({ query: () => ({ url: '/auth/logout', method: 'POST' }) }),
    editProfile: b.mutation<Account, { name: string; email: string }>({
      query: (body) => ({ url: '/auth/me', method: 'PATCH', body }),
      invalidatesTags: ['Session', 'Notices', 'Dashboard', 'Users'],
    }),
    changePassword: b.mutation<Account, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: '/auth/password', method: 'PUT', body }),
      invalidatesTags: ['Session', 'Notices', 'Dashboard'],
    }),
    favorites: b.query<Card[], void>({ query: () => '/users/watchlist', providesTags: ['Favorites'] }),
    favorite: b.mutation<void, TitleKey & { add: boolean }>({
      query: (key) => ({ url: '/users/watchlist/' + path(key), method: key.add ? 'PUT' : 'DELETE' }),
      invalidatesTags: ['Favorites', 'Dashboard', 'Stats', 'Notices'],
    }),
    comments: b.query<CommentItem[], TitleKey>({
      query: (key) => '/comments/' + path(key),
      providesTags: ['Comments'],
    }),
    addComment: b.mutation<{ id: string }, TitleKey & { body: string }>({
      query: (key) => ({ url: '/comments/' + path(key), method: 'POST', body: { body: key.body } }),
      invalidatesTags: ['Comments', 'Dashboard', 'Stats'],
    }),
    editComment: b.mutation<void, { id: string; body: string }>({
      query: ({ id, body }) => ({ url: '/comments/' + id, method: 'PATCH', body: { body } }),
      invalidatesTags: ['Comments', 'Dashboard'],
    }),
    deleteComment: b.mutation<void, string>({
      query: (id) => ({ url: '/comments/' + id, method: 'DELETE' }),
      invalidatesTags: ['Comments', 'Dashboard', 'Stats'],
    }),
    news: b.query<Article[], void>({ query: () => '/news', providesTags: ['News'] }),
    article: b.query<Article, string>({ query: (id) => '/news/' + id, providesTags: ['News'] }),
    notices: b.query<Notice[], void>({ query: () => '/users/notifications', providesTags: ['Notices'] }),
    updateNotice: b.mutation<void, { id?: string; remove?: boolean }>({
      query: ({ id, remove }) => ({
        url: '/users/notifications' + (id ? '/' + id : ''),
        method: remove ? 'DELETE' : 'PATCH',
      }),
      invalidatesTags: ['Notices', 'Dashboard'],
    }),
    dashboard: b.query<DashboardData, void>({ query: () => '/users/dashboard', providesTags: ['Dashboard'] }),
    stats: b.query<Stats, void>({ query: () => '/admin/stats', providesTags: ['Stats'] }),
    users: b.query<User[], void>({ query: () => '/users', providesTags: ['Users'] }),
    updateUser: b.mutation<Account, { id: string; role?: User['role']; active?: boolean }>({
      query: ({ id, ...body }) => ({ url: '/users/' + id + '/role', method: 'PATCH', body }),
      invalidatesTags: ['Users'],
    }),
    deleteUser: b.mutation<void, string>({
      query: (id) => ({ url: '/users/' + id, method: 'DELETE' }),
      invalidatesTags: ['Users', 'Comments', 'Stats'],
    }),
    adminComments: b.query<CommentItem[], void>({
      query: () => '/admin/comments',
      providesTags: ['Comments'],
    }),
    adminNews: b.query<Article[], void>({ query: () => '/admin/news', providesTags: ['News'] }),
    saveNews: b.mutation<Article, NewsInput & { id?: string }>({
      query: ({ id, ...body }) => ({
        url: '/admin/news' + (id ? '/' + id : ''),
        method: id ? 'PUT' : 'POST',
        body,
      }),
      invalidatesTags: ['News', 'Stats'],
    }),
    deleteNews: b.mutation<void, string>({
      query: (id) => ({ url: '/admin/news/' + id, method: 'DELETE' }),
      invalidatesTags: ['News', 'Stats'],
    }),
  }),
})

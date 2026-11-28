export type Kind = 'movie' | 'series'
export type TitleKey = { type: Kind; id: string }
export type Card = TitleKey & {
  title: string
  year: string
  poster: string
  genres: string[]
  rating: string
}
export type Movie = Card & {
  backdrop: string
  description: string
  descriptionAz?: string
  cast: string[]
  director: string[]
  runtime: string
  released: string
}
export type User = {
  id: string
  name: string
  email: string
  role: 'admin' | 'user'
  active: boolean
  createdAt: string
}
export type Notice = {
  _id: string
  kind: 'welcome' | 'password' | 'profile' | 'role' | 'favorite' | 'removed'
  title?: string
  link?: string
  read: boolean
  createdAt: string
}
export type CommentItem = {
  _id: string
  user: { _id: string; name: string } | null
  movieId: string
  type: Kind
  title: string
  body: string
  createdAt: string
}
export type Article = {
  _id: string
  title: string
  body: string
  published: boolean
  publishedAt: string | null
  updatedAt: string
}
export type NewsInput = Pick<Article, 'title' | 'body' | 'published'>
export type DashboardData = {
  favorites: number
  comments: number
  activity: { kind: string; title: string; link: string; date: string }[]
  notices: Notice[]
}
export type Stats = {
  users: number
  comments: number
  news: number
  favorites: number
  series: { date: string; users: number; comments: number }[]
}

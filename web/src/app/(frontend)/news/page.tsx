import type { Metadata } from 'next'

import { canonicalOf, openGraphWithImage } from '../../../lib/site'
import { readPageQuery, type PageSearchParams } from '../../../lib/searchQuery'
import { NewsView } from '../_views/NewsView'

// Лента новостей. Тело — _views/NewsView. ISR.
//
// Описание списка — про ленту, а не про портал вообще: раньше description
// /news дублировал общий из layout (вскрытие 08.10). Одна константа на
// meta-description и og:description, чтобы не разъехались.
const NEWS_DESC =
  'Новости и афиши домов культуры Малмыжского района: анонсы событий, отчёты о прошедшем, жизнь сёл. Свежие — сверху.'

export const revalidate = 60

type Args = { searchParams: PageSearchParams }

export async function generateMetadata({ searchParams }: Args): Promise<Metadata> {
  const { q } = await readPageQuery(searchParams)
  const title = q ? `Поиск «${q}» — Новости` : 'Новости'
  return {
    title,
    description: NEWS_DESC,
    // Каноникал — без `q` и без фильтра раздела: отфильтрованный вид это
    // подмножество ленты, а не отдельная страница. Иначе в индексе плодились бы
    // дубли одного и того же списка.
    alternates: { canonical: canonicalOf('/news') },
    openGraph: openGraphWithImage({ path: '/news', title, description: NEWS_DESC }),
  }
}

export default async function NewsPage({ searchParams }: Args) {
  const { q, institutionSlug } = await readPageQuery(searchParams)
  return <NewsView q={q} institutionSlug={institutionSlug} />
}

import { parseFeedQuery } from './feedShape'

// Разбор параметров страницы с поиском: `/news?q=…&institution=…`.
//
// Правила — те же самые, что у `/api/feed`, потому что разбирает их один
// модуль (`feedShape`): «обрезали до 64», «пустой запрос — обычная страница»,
// «неизвестный раздел — пустая лента, а не вся лента района». Если страница и
// API разбирали бы параметры по-разному, догрузка ленты и первая страница
// показывали бы разное — и это выглядело бы как «лента врёт».
//
// Разница только в обёртке: API получает `URLSearchParams`, страница —
// промис `searchParams` от Next.

export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>

export type PageQuery = {
  /** Поисковый запрос; `null` — обычная страница, без фильтра. */
  q: string | null
  /** Слаг дома культуры-фильтра; `null` — вся лента района. */
  institutionSlug: string | null
}

export async function readPageQuery(params: PageSearchParams | undefined): Promise<PageQuery> {
  const resolved = await params
  const parsed = parseFeedQuery(resolved ?? {})
  return { q: parsed.q, institutionSlug: parsed.institutionSlug }
}

import Link from 'next/link'
import config from '@payload-config'
import { getPayload } from 'payload'

import { FEED_PAGE_SIZE, getFeedPageSafe } from '../../../lib/feed'
import { institutionDisplayName } from '../../../lib/institutions/directory'
import { isMentionFeed } from '../../../lib/institutions/mentionFeed'
import { PostFeed } from '../components/PostFeed'

// Общая лента «Афиша и новости» — карточками с превью, по дате от новых к
// старым, по 20 штук с догрузкой по мере прокрутки (заказ владельца 30.09).
//
// Материалы всех домов культуры и общерайонные — вперемешку, одной лентой: на
// портале это «всё сразу», разбирать по домам — работа адресата `/dk`.
//
// Поиск — обычной GET-формой (`/news?q=…`): работает без JS, адрес sharable,
// кнопка «назад» ведёт куда ждали. `key` у ленты обязателен: без него клиент
// сохранил бы карточки прошлого запроса при переходе на новый.
//
// Фильтр по разделу — тот же адрес плюс `institution=<слаг дома культуры>`.
// Отдельной страницы поиска по разделу не заводим: разделы остаются
// ISR-страницами, а поиск динамический, как у `/news`. Раздел приводит на эту
// страницу формой (обычная GET-форма, без JS) — и человек уходит с адресом,
// который можно переслать.
type FilterInstitution = { id: string | number; name: string }

// Раздел-фильтр читаем один раз: из той же выборки берём и подпись, и id для
// ленты. Второй запрос за тем же учреждением на единственном vCPU — лишняя
// работа без нужды.
async function getFilterInstitution(slug: string): Promise<FilterInstitution | null> {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'institutions',
    where: { slug: { equals: slug }, _status: { equals: 'published' } },
    depth: 0,
    limit: 1,
  })
  const doc = res.docs[0] as
    | { id: string | number; title?: string | null; shortTitle?: string | null; settlement?: string | null }
    | undefined
  if (!doc) return null
  // Подпись — по тем же правилам, что в списке домов культуры: у дома культуры
  // это имя села, у ДШИ и музея — полное название. Своё имя здесь не нужно.
  return { id: doc.id, name: institutionDisplayName(doc) }
}

export async function NewsView({
  q = null,
  institutionSlug = null,
}: {
  q?: string | null
  institutionSlug?: string | null
}) {
  const filter = institutionSlug ? await getFilterInstitution(institutionSlug) : null
  const feed = await getFeedPageSafe({
    limit: FEED_PAGE_SIZE,
    q,
    institutionSlug,
    institutionId: filter?.id,
  })

  // Тупик — это «ничего не нашлось» без выхода. Если в разделе пусто, а по
  // тому же слову в районе материалы есть, говорим об этом и даём ссылку:
  // человек должен либо найти своё, либо понять, где искать дальше.
  const districtTotal =
    q && institutionSlug && feed.docs.length === 0
      ? (await getFeedPageSafe({ limit: 1, q })).totalDocs
      : 0

  const districtSearch = q ? `/news?q=${encodeURIComponent(q)}` : '/news'
  const sectionName = filter?.name ?? institutionSlug ?? ''

  return (
    <section>
      <h1>Новости</h1>
      {/* Классы `dk-search` переиспользуем как есть: вид один, нового CSS нет. */}
      <form className="dk-search" action="/news" method="get" role="search">
        <label className="dk-search__label" htmlFor="news-search-input">
          Поиск по новостям
        </label>
        <input
          id="news-search-input"
          className="dk-search__input"
          type="search"
          name="q"
          defaultValue={q ?? ''}
          maxLength={64}
          autoComplete="off"
          placeholder="например: концерт, ярмарка, Китяк"
        />
        {/* Фильтр раздела — скрытым полем: уточнение запроса внутри раздела его
            не теряет, а снять фильтр можно ссылкой рядом. */}
        {institutionSlug ? <input type="hidden" name="institution" value={institutionSlug} /> : null}
        <p className="dk-search__status" role="status">
          {q ? `Найдено ${feed.totalDocs}` : `Всего ${feed.totalDocs}`}
        </p>
      </form>

      {institutionSlug && filter ? (
        <p className="muted">
          Показан только раздел{' '}
          <Link href={`/dk/${encodeURIComponent(institutionSlug)}`}>{sectionName}</Link>.{' '}
          <Link href={districtSearch}>Искать по всему району</Link>
        </p>
      ) : null}

      {feed.docs.length === 0 ? (
        <p className="muted">
          {institutionSlug && !filter
            ? 'Такого раздела нет.'
            : q
              ? institutionSlug
                ? `В разделе «${sectionName}» по запросу «${q}» ничего не нашлось.`
                : `По запросу «${q}» ничего не нашлось.`
              : 'Пока нет новостей.'}
          {districtTotal > 0 ? (
            <>
              {' '}По всему району таких материалов: {districtTotal}.{' '}
              <Link href={districtSearch}>Показать их</Link>
            </>
          ) : null}
        </p>
      ) : (
        <PostFeed
          key={`${q ?? ''}|${institutionSlug ?? ''}`}
          initial={feed.docs}
          page={feed.page}
          totalPages={feed.totalPages}
          q={q}
          institutionSlug={institutionSlug}
          // В разделе бейдж «своего» дома культуры лишний: у обычного раздела
          // все материалы от него. А у раздела без своего сообщества материалы
          // выпустили другие дома — там бейдж нужен (как и в самом разделе).
          showInstitution={institutionSlug ? isMentionFeed(institutionSlug) : true}
          showCategory
          headingLevel="h2"
        />
      )}
    </section>
  )
}

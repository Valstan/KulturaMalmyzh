import { describe, expect, it } from 'vitest'

import { readPageQuery } from './searchQuery'

// Разбор параметров страницы: `/news?q=…&institution=…`.
//
// Проверяется то, что страница и API понимают параметр одинаково: правила
// разбора живут в одном модуле (`feedShape`), иначе первая страница ленты и
// её догрузка показывали бы разное.
describe('readPageQuery', () => {
  it('пустая страница — обычная лента района', async () => {
    expect(await readPageQuery(Promise.resolve({}))).toEqual({ q: null, institutionSlug: null })
  })

  it('запрос и слаг раздела читаются из параметров', async () => {
    const query = await readPageQuery(Promise.resolve({ q: ' концерт ', institution: 'kalinino' }))
    expect(query.q).toBe('концерт')
    expect(query.institutionSlug).toBe('kalinino')
  })

  it('пустой запрос — это отсутствие фильтра, а не поиск пробела', async () => {
    expect((await readPageQuery(Promise.resolve({ q: '   ' }))).q).toBeNull()
  })

  it('длинный запрос режется, а не роняет страницу', async () => {
    const query = await readPageQuery(Promise.resolve({ q: 'а'.repeat(500) }))
    expect(query.q).toHaveLength(64)
  })

  it('мусорный слаг раздела отбрасывается, а не ломает страницу', async () => {
    // Иначе фильтр уехал бы в чужую выборку — или, что хуже, в ошибку.
    expect((await readPageQuery(Promise.resolve({ institution: 'НЕ-СЛАГ' }))).institutionSlug).toBeNull()
  })

  it('повторяющийся параметр — берётся первый', async () => {
    const query = await readPageQuery(Promise.resolve({ q: ['концерт', 'ярмарка'] }))
    expect(query.q).toBe('концерт')
  })

  it('отсутствующие параметры страницы — не исключение', async () => {
    expect(await readPageQuery(undefined)).toEqual({ q: null, institutionSlug: null })
  })
})

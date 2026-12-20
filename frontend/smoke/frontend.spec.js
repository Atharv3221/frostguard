import { expect, test as base } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { dateKey } from '../src/farm.js'
import { indiaDate, shiftDate } from '../src/weather.js'

const tabs = ['home', 'forecast', 'crops', 'alerts', 'profile']
const button = (page, name) => page.getByRole('button', { name, exact: true })
const tab = (page, route) => page.locator(`.tabs a[href="#/${route}"]`)
const weatherUrl = '**/api/forecast?**'

// Tonight is 2°C under a clear, calm sky; the next nights are a degree warmer each.
function forecastNights() {
  return Array.from({ length: 10 }, (_, i) => {
    const offset = i - 7
    const date = shiftDate(indiaDate(), offset)
    return {
      date,
      kind: offset < 0 ? 'PAST' : offset ? 'FORECAST' : 'TONIGHT',
      minTempC: 2 + Math.max(0, offset),
      coldestAt: shiftDate(date, 1) + 'T05:00:00',
      avgWindMs: 1.1,
      avgCloudPct: 8,
      avgHumidityPct: 80,
      avgSoilMoisture: 0.2,
    }
  })
}

// An in-memory stand-in for the backend described in docs/API.md, one per test.
async function mockApi(page) {
  const blank = { language: 'EN', latitude: null, longitude: null, locationName: null }
  const state = {
    users: [{ userId: 1, name: 'Demo User', email: 'demo@frostguard.app' }],
    preferences: { 1: { ...blank } },
    crops: [],
    notifications: [],
    nextCrop: 1,
    // minimum tonight returned by POST /api/crops/evaluate; at 4°C or below it is an alert
    evaluateMin: 9,
    evaluated: [],
  }
  const cropView = ({ userId, ...crop }) => ({
    ...crop,
    weeksSinceSowing: 0,
    stage: 'VEGETATIVE',
    status: null,
  })
  const noticeView = ({ userId, ...notice }) => notice
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const method = request.method()
    const path = new URL(request.url()).pathname.replace(/^\/api/, '')
    const body = request.postData() ? request.postDataJSON() : null
    const send = (status, json) => route.fulfill(json === undefined ? { status } : { status, json })
    const problem = (status, detail) => send(status, { title: 'Error', status, detail })
    const session = (user, status = 200) =>
      send(status, { token: 'token-' + user.userId, userId: user.userId, name: user.name })
    if (method === 'POST' && path === '/auth/demo') {
      return session(state.users[0])
    }
    if (method === 'POST' && path === '/auth/signup') {
      if (state.users.some((user) => user.email === body.email)) {
        return problem(409, 'An account with this email already exists.')
      }
      const user = { userId: state.users.length + 1, ...body }
      state.users.push(user)
      state.preferences[user.userId] = { ...blank }
      return session(user, 201)
    }
    if (method === 'POST' && path === '/auth/login') {
      const user = state.users.find((u) => u.email === body.email && u.password === body.password)
      return user ? session(user) : problem(401, 'Invalid email or password.')
    }
    const user = state.users.find(
      (u) => request.headers().authorization === 'Bearer token-' + u.userId,
    )
    if (!user) {
      return problem(401, 'Authentication is required. Please log in again.')
    }
    const own = (item) => item.userId === user.userId
    if (path === '/auth/me') {
      return send(200, { userId: user.userId, name: user.name, email: user.email })
    }
    const isDemo = user.email === 'demo@frostguard.app'
    if (isDemo && ((path === '/crops' && method === 'POST') || (path === '/preferences' && method === 'PUT'))) {
      return problem(403, 'The demo account is read-only. Its farm is kept on the device.')
    }
    if (path === '/crops/evaluate' && method === 'POST') {
      state.evaluated.push(body)
      const alert = state.evaluateMin <= 4
      return send(200, {
        cropId: null,
        ...body,
        weeksSinceSowing: 3,
        stage: 'VEGETATIVE',
        level: alert ? 'ALERT' : 'NONE',
        situation: alert ? 'CLEAR_NIGHT_FROST' : 'NONE',
        modifiers: [],
        alert,
        message: alert
          ? `Frost likely tonight for your ${body.name}. Lowest ${state.evaluateMin.toFixed(1)}°C around 5 AM.`
          : `No frost expected tonight for your ${body.name}.`,
        suggestions: alert ? ['Give the field a light irrigation this evening.'] : [],
        tonight: { ...forecastNights()[7], minTempC: state.evaluateMin },
      })
    }
    if (path === '/preferences') {
      if (method === 'PUT') {
        state.preferences[user.userId] = body
      }
      return send(200, state.preferences[user.userId])
    }
    if (path === '/crops' && method === 'GET') {
      return send(200, state.crops.filter(own).map(cropView))
    }
    if (path === '/crops' && method === 'POST') {
      const crop = { id: state.nextCrop++, userId: user.userId, ...body }
      state.crops.push(crop)
      return send(201, cropView(crop))
    }
    const cropId = Number(path.match(/^\/crops\/(\d+)$/)?.[1])
    if (cropId && method === 'DELETE') {
      if (!state.crops.some((crop) => own(crop) && crop.id === cropId)) {
        return problem(404, 'Crop ' + cropId + ' was not found.')
      }
      state.crops = state.crops.filter((crop) => crop.id !== cropId)
      state.notifications = state.notifications.filter((notice) => notice.cropId !== cropId)
      return send(204)
    }
    if (path === '/forecast') {
      return send(200, {
        cellId: 'test',
        fetchedAt: new Date().toISOString(),
        fromCache: false,
        stale: false,
        nights: forecastNights(),
      })
    }
    const mine = state.notifications.filter(own)
    if (path === '/notifications') {
      return send(200, mine.toReversed().map(noticeView))
    }
    if (path === '/notifications/unread-count') {
      return send(200, { count: mine.filter((notice) => !notice.read).length })
    }
    if (path === '/notifications/read-all') {
      for (const notice of mine) {
        notice.read = true
      }
      return send(204)
    }
    const read = mine.find((notice) => path === '/notifications/' + notice.id + '/read')
    if (read) {
      read.read = true
      return send(200, noticeView(read))
    }
    return problem(404, 'Not found')
  })
  return state
}

const test = base.extend({
  backend: [async ({ page }, use) => use(await mockApi(page)), { auto: true }],
})

async function demo(page) {
  await page.goto('/')
  await button(page, 'Try demo farm').click()
  await expect(page).toHaveURL(/\/#\/home$/)
}

async function place(page, name = 'Kheri') {
  await page.getByLabel('Village or town').fill(name)
  await button(page, 'Search').click()
  await page.locator('.places button').first().click()
  await button(page, 'Confirm location').click()
}

const pageErrors = new WeakMap()
test.beforeEach(async ({ page }) => {
  const errors = []
  pageErrors.set(page, errors)
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(async ({ page }) => expect(pageErrors.get(page)).toEqual([]))

test('homepage catalog and forecast preview work by keyboard', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#crops-supported article:visible')).toHaveCount(6)
  await page.locator('#crops-supported summary').click()
  await expect(page.locator('#crops-supported article:visible')).toHaveCount(18)
  await expect(page.locator('#crops-supported article svg')).toHaveCount(18)
  await button(page, 'Cereals').click()
  await expect(page.locator('#crops-supported article:visible')).toHaveCount(3)
  await expect(page.locator('#crops-supported article svg').first()).toHaveCSS('rotate', 'none')
  await button(page, 'All crops').click()
  await expect(page.locator('#crops-supported article:visible')).toHaveCount(18)
  const nights = page.locator('.night-picker button')
  await expect(page.locator('.field-notes')).toContainText('High frost risk')
  await nights.nth(1).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.field-notes')).toContainText('Medium risk')
  await nights.last().click()
  await expect(page.locator('.field-notes')).toContainText('No frost expected in this sample.')
  await expect(page.locator('.field-notes li')).toHaveCount(0)
})

test('accessibility checks pass on public and farmer pages in both themes', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  const check = async (path) => {
    await page.goto(path)
    // the saved session loads from the server first
    await expect(page.locator('h1')).toBeVisible()
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(
      result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })),
      path,
    ).toEqual([])
  }
  for (const theme of ['light', 'dark']) {
    await page.locator('.theme').click()
    await page.locator(`.picker-menu [data-value="${theme}"]`).click()
    for (const [path, width] of [
      ['/', 1366],
      ['/login', 360],
      ['/signup', 360],
    ]) {
      await page.setViewportSize({ width, height: 820 })
      await check(path)
    }
  }
  await demo(page)
  for (const theme of ['light', 'dark']) {
    await page.locator('.theme').click()
    await page.locator(`.picker-menu [data-value="${theme}"]`).click()
    for (const route of tabs) await check('/' + route)
  }
})

test('homepage skip link and forecast controls work with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await page.getByRole('link', { name: 'See a sample forecast' }).click()
  await expect(page.locator('#forecast-preview')).toBeInViewport()
  await page.locator('.night-picker button').last().click()
  await expect(page.locator('.field-notes')).toContainText('No frost expected in this sample.')
  await expect(page.locator('.photograph')).not.toHaveAttribute('style', /transform|opacity/)
  await expect(page.locator('.field-notes > div')).not.toHaveAttribute('style', /transform|opacity/)
})

test('signup, catalog and custom crops, validation and return login', async ({ page, backend }) => {
  await page.goto('/crops')
  await expect(page).toHaveURL(/\/#\/login$/)
  await page.goto('/signup')
  await button(page, 'Use my location').click()
  await expect(page.locator('.error')).toBeVisible()
  await place(page)
  await page.getByRole('searchbox').fill('whe')
  await button(page, 'Wheat').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('input[type=date]')).toBeFocused()
  await page.locator('input[type=date]').fill(dateKey(35))
  await button(page, 'Add planting').click()
  await page.getByRole('searchbox').fill('Fenugreek')
  await button(page, 'Add a missing crop').click()
  await expect(page.getByLabel('Crop name')).toHaveValue('Fenugreek')
  await page.locator('input[type=date]').fill(dateKey(30))
  await button(page, 'Continue').click()
  await button(page, 'Create free account').click()
  await expect(page.locator('[aria-invalid=true]')).toHaveCount(3)
  await page.getByLabel('Your name').fill('Nisha')
  await page.getByLabel('Email', { exact: true }).fill('farm@example.test')
  await page.getByLabel('Password', { exact: true }).fill('test-pass-123')
  await button(page, 'Create free account').click()
  await expect(page).toHaveURL(/\/home$/)
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('test-pass-123')
  expect(backend.crops.map((crop) => crop.name).sort()).toEqual(['Fenugreek', 'wheat'])
  expect(backend.preferences[2].locationName).toBe('Kheri, Karnal')
  await tab(page, 'crops').click()
  const crop = page.locator('.crop-record').filter({ hasText: 'Fenugreek' })
  await expect(crop).toBeVisible()
  await crop.getByRole('button', { name: /Edit sowing date/ }).click()
  await page.locator('dialog input[type=date]').fill(dateKey(28))
  await button(page, 'Save changes').click()
  await crop.getByRole('button', { name: /Remove/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click()
  await expect(crop).toHaveCount(0)
  expect(backend.crops.map((crop) => crop.name)).toEqual(['wheat'])
  await tab(page, 'profile').click()
  await button(page, 'Log out').click()
  await page.goto('/login')
  await page.getByLabel('Email').fill('farm@example.test')
  await page.getByLabel('Password', { exact: true }).fill('wrong-pass-1')
  await button(page, 'Log in').click()
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible()
  await page.getByLabel('Password', { exact: true }).fill('test-pass-123')
  await button(page, 'Log in').click()
  await expect(page).toHaveURL(/\/home$/)
  await tab(page, 'crops').click()
  await expect(page.locator('.crop-record')).toHaveCount(1)
})

test('demo farm stays on the device and gets live crop evaluations', async ({ page, backend }) => {
  backend.evaluateMin = 1
  await demo(page)
  expect(backend.crops).toHaveLength(0)
  await tab(page, 'alerts').click()
  await expect(page.locator('.alert-row', { hasText: 'Potato' })).toBeVisible()
  await expect(page.locator('.alert-row', { hasText: 'Mustard' })).toBeVisible()
  expect([...new Set(backend.evaluated.map((crop) => crop.name))].sort()).toEqual(['mustard', 'potato'])
  await page.locator('.alert-row', { hasText: 'Potato' }).click()
  await expect(page.getByText('Frost likely tonight for your potato.')).toBeVisible()
  await tab(page, 'profile').click()
  await expect(page.getByText('Demo User').first()).toBeVisible()
  await page.reload()
  await tab(page, 'alerts').click()
  await expect(page.locator('.alert-row', { hasText: 'Potato' })).toContainText('Read')
  expect(backend.crops).toHaveLength(0)
})

test('demo weather charts, alert history, voice fallback, checklist and reset', async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechSynthesisUtterance = undefined
  })
  await demo(page)
  await tab(page, 'forecast').click()
  await expect(page.locator('.plot button')).toHaveCount(10)
  for (const [name, unit] of [
    ['Wind', 'm/s'],
    ['Cloud cover', '%'],
    ['Temperature', 'C'],
  ]) {
    await button(page, name).click()
    await expect(page.locator('.plot button').first()).toHaveAccessibleName(new RegExp(unit))
  }
  await tab(page, 'profile').click()
  await button(page, 'Simulate frost').click()
  await expect(page).toHaveURL(/\/alerts\/test-/)
  await button(page, 'Listen').click()
  await expect(page.locator('.alternatives')).toContainText('Audio unavailable')
  await page.locator('.tasks input').first().check()
  await page.reload()
  await expect(page.locator('.tasks input').first()).toBeChecked()
  await tab(page, 'alerts').click()
  await expect(page.locator('.alert-row').first()).toContainText('Read')
  await tab(page, 'profile').click()
  await button(page, 'Reset demo farm').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reset demo farm', exact: true }).click()
  await tab(page, 'alerts').click()
  await expect(page.locator('.alert-row')).toHaveCount(1)
})

test('production install assets, offline forecast cache and failed weather recovery', async ({
  page,
  context,
}) => {
  await demo(page)
  await tab(page, 'profile').click()
  await button(page, 'Change location').click()
  await place(page)
  await tab(page, 'forecast').click()
  await expect(page.locator('.source')).toContainText('Open-Meteo')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest.display).toBe('standalone')
  for (const icon of manifest.icons) expect((await page.request.get(icon.src)).ok()).toBe(true)
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((key) => key.startsWith('frostguard.weather.'))
    const saved = JSON.parse(localStorage.getItem(key))
    const previousDay = (value) => new Date(Date.parse(value) - 86_400_000).toISOString().slice(0, 10)
    saved.day = previousDay(saved.day)
    saved.time -= 86_400_000
    saved.nights = saved.nights.map((night) => ({ ...night, date: previousDay(night.date) }))
    localStorage.setItem(key, JSON.stringify(saved))
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.weather-error')).toContainText('Showing a saved forecast')
  await expect(page.locator('.plot button')).toHaveCount(10)
  await tab(page, 'home').click()
  await expect(page.locator('.outlook')).not.toContainText('Tonight')
  await tab(page, 'forecast').click()
  await expect(page.locator('.night-list')).not.toContainText('Next 3 nights')
  await context.setOffline(false)
  await expect(page.locator('.source')).toBeVisible()
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage).filter((k) => k.startsWith('frostguard.weather.'))) {
      localStorage.setItem(key, '{"time":1,"nights":[]}')
    }
  })
  await page.route(weatherUrl, (route) => route.abort())
  await page.reload()
  await expect(page.locator('.weather-error')).toContainText('Showing example weather')
  await page.unroute(weatherUrl)
  await button(page, 'Try again').click()
  await expect(page.locator('.source')).toBeVisible()
})

test('server alerts show on the Alerts tab, open with advice and are marked read', async ({
  page,
  backend,
}) => {
  // Server alerts come from the daily job, which only checks saved crops, so use a real account.
  backend.users.push({ userId: 2, name: 'Asha', email: 'asha@example.test', password: 'password1' })
  backend.preferences[2] = { language: 'EN', latitude: null, longitude: null, locationName: null }
  const potato = { id: backend.nextCrop++, userId: 2, name: 'potato', latitude: 29.7, longitude: 77 }
  backend.crops.push({ ...potato, locationName: null, sowedDate: '2026-11-01' })
  await page.addInitScript(() => localStorage.setItem('frostguard.token', 'token-2'))
  await page.goto('/home')
  backend.notifications.push({
    id: 1,
    userId: 2,
    cropId: potato.id,
    cropName: 'potato',
    message: 'Frost likely tonight for your potato. Lowest 1.8°C around 6 AM.',
    suggestion: 'Give the field a light irrigation this evening.\nCover young plants before dark.',
    audioKey: null,
    read: false,
    createdAt: new Date().toISOString(),
  })
  await page.reload()
  await expect(tab(page, 'alerts').locator('.badge')).toHaveText('1')
  await tab(page, 'alerts').click()
  const row = page.locator('.alert-row').filter({ hasText: 'Frost warning · Potato' })
  await expect(row).toContainText('Unread')
  await row.click()
  await expect(page).toHaveURL(/\/alerts\/n1$/)
  await expect(page.locator('.advisory')).toContainText('Lowest 1.8°C')
  await expect(page.locator('.advice li')).toHaveCount(2)
  await expect(tab(page, 'alerts').locator('.badge')).toHaveCount(0)
  expect(backend.notifications[0].read).toBe(true)
  await tab(page, 'alerts').click()
  await expect(row).not.toContainText('Unread')
  await button(page, 'Mark all as read').click()
  await expect(page.locator('.alert-row').filter({ hasText: 'Unread' })).toHaveCount(0)
})

test('test notifications handle denial and deep-link to the alert when enabled', async ({ page }) => {
  await page.addInitScript(() => {
    let permission = 'default'
    Object.defineProperty(Notification, 'permission', { get: () => permission })
    Notification.requestPermission = async () => {
      permission = permission === 'default' ? 'denied' : 'granted'
      return permission
    }
    ServiceWorkerRegistration.prototype.showNotification = async (title, options) => {
      window.testNotification = { title, options }
    }
  })
  await demo(page)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await tab(page, 'profile').click()
  await button(page, 'Enable').click()
  await expect(page.getByText('Notifications unavailable on this device.')).toBeVisible()
  await button(page, 'Enable').click()
  await expect(button(page, 'Disable')).toBeVisible()
  await button(page, 'Simulate frost').click()
  await expect(page).toHaveURL(/\/alerts\/test-/)
  const notice = await page.evaluate(() => window.testNotification)
  expect(notice.title).toBe('Test frost warning')
  expect(new URL(notice.options.data.url, page.url()).href).toBe(page.url())
})

for (const language of ['en', 'hi']) {
  test(`all public and farmer pages fit at phone, tablet, and desktop widths in ${language}`, async ({
    page,
  }) => {
    await demo(page)
    await page.locator('.picker').first().click()
    await page.locator(`.picker-menu [data-value="${language}"]`).click()
    for (const theme of ['dark', 'light']) {
      await page.locator('.theme').click()
      await page.locator(`.picker-menu [data-value="${theme}"]`).click()
      for (const width of [320, 768, 1366]) {
        await page.setViewportSize({ width, height: 820 })
        for (const path of ['/', '/login', '/signup', ...tabs.map((route) => '/' + route), '/unknown']) {
          await page.goto(path)
          await expect(page.locator('h1')).toBeVisible()
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
          await expect(page.locator('html')).toHaveAttribute('lang', language)
          await page.evaluate(() => document.fonts.ready)
          const size = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
          expect(size, `${language} ${theme} ${width}px ${path}`).toBeLessThanOrEqual(0)
        }
      }
    }
  })
}

import { expect, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { dateKey } from '../src/farm.js'
import { indiaDate, shiftDate } from '../src/weather.js'

const tabs = ['home', 'forecast', 'crops', 'alerts', 'profile']
const button = (page, name) => page.getByRole('button', { name, exact: true })
const tab = (page, route) => page.locator(`.tabs a[href="/${route}"]`)
const weatherUrl = 'https://api.open-meteo.com/v1/forecast?**'

async function demo(page) {
  await page.goto('/')
  await button(page, 'Try demo farm').click()
  await expect(page).toHaveURL(/\/home$/)
}

async function place(page, name = 'Kheri') {
  await page.getByLabel('Village or town').fill(name)
  await button(page, 'Search').click()
  await page.locator('.places button').first().click()
  await button(page, 'Confirm location').click()
}

async function mockWeather(page) {
  const hourly = { time: [], temperature_2m: [], cloud_cover: [], wind_speed_10m: [] }
  for (let offset = -7; offset <= 3; offset++) {
    const day = shiftDate(indiaDate(), offset)
    for (let hour = 0; hour < 24; hour++) {
      hourly.time.push(day + 'T' + String(hour).padStart(2, '0') + ':00')
      hourly.temperature_2m.push(hour === 5 ? 2 + Math.max(0, offset) : 7)
      hourly.cloud_cover.push(8)
      hourly.wind_speed_10m.push(1.1)
    }
  }
  await page.route(weatherUrl, (route) => route.fulfill({ json: { hourly } }))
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
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(
      result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })),
      path,
    ).toEqual([])
  }
  for (const theme of ['light', 'dark']) {
    await page.locator('.theme select').selectOption(theme)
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
    await page.locator('.theme select').selectOption(theme)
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
  await expect(page).toHaveURL(/#forecast-preview$/)
  await page.locator('.night-picker button').last().click()
  await expect(page.locator('.field-notes')).toContainText('No frost expected in this sample.')
  await expect(page.locator('.photograph')).not.toHaveAttribute('style', /transform|opacity/)
  await expect(page.locator('.field-notes > div')).not.toHaveAttribute('style', /transform|opacity/)
})

test('practice signup, catalog and custom crops, validation and return login', async ({ page }) => {
  await mockWeather(page)
  await page.goto('/crops')
  await expect(page).toHaveURL(/\/login$/)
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
  await page.getByLabel('Practice password').fill('test-pass-123')
  await button(page, 'Create free account').click()
  await expect(page).toHaveURL(/\/home$/)
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('test-pass-123')
  await tab(page, 'crops').click()
  const crop = page.locator('.crop-record').filter({ hasText: 'Fenugreek' })
  await expect(crop).toBeVisible()
  await crop.getByRole('button', { name: /Edit sowing date/ }).click()
  await page.locator('dialog input[type=date]').fill(dateKey(28))
  await button(page, 'Save changes').click()
  await crop.getByRole('button', { name: /Remove/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click()
  await expect(crop).toHaveCount(0)
  await tab(page, 'profile').click()
  await button(page, 'Log out').click()
  await page.goto('/login')
  await page.getByLabel('Email').fill('farm@example.test')
  await button(page, 'Log in').click()
  await expect(page).toHaveURL(/\/home$/)
  await tab(page, 'crops').click()
  await expect(page.locator('.crop-record')).toHaveCount(1)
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
  await mockWeather(page)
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
  await mockWeather(page)
  await button(page, 'Try again').click()
  await expect(page.locator('.source')).toBeVisible()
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

for (const language of ['en', 'hi', 'mr', 'pa']) {
  test(`all public and farmer pages fit at phone, tablet, and desktop widths in ${language}`, async ({
    page,
  }) => {
    await demo(page)
    await page.locator('.picker select').first().selectOption(language)
    for (const theme of ['dark', 'light']) {
      await page.locator('.theme select').selectOption(theme)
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

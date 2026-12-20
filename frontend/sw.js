const version = 'frostguard-shell-' + self.FROSTGUARD_VERSION
const shell = self.FROSTGUARD_FILES
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(shell))
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('frostguard-shell-') && key !== version)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    const page = () => caches.open(version).then((cache) => cache.match('/index.html'))
    event.respondWith(
      fetch(request)
        .then(async (response) => (response.status === 404 && (await page())) || response)
        .catch(page),
    )
  } else if (shell.includes(url.pathname)) {
    event.respondWith(
      caches
        .open(version)
        .then(async (cache) => (await cache.match(url.pathname, { ignoreVary: true })) || fetch(request)),
    )
  }
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/#/alerts', self.location.origin)
  if (target.origin === self.location.origin) event.waitUntil(self.clients.openWindow(target.href))
})

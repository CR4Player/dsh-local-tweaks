import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply as applyHost, DEFAULT_SETTINGS } from '../index.js'

const PLUGIN_DIR = fileURLToPath(new URL('..', import.meta.url))

function createMockHostContext() {
  const routes = new Map()
  const cleanups = []
  const sessionEvents = [
    { seq: 1, type: 'user_message', message: { id: 'u1', content: [{ type: 'text', text: 'hello' }] } },
    { seq: 2, type: 'assistant_message', message: { id: 'a1', content: [{ type: 'text', text: 'world' }] } },
  ]

  const rawCtx = {
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
      return dispose
    },
    get(service) {
      if (service === 'connection') {
        return {
          fetch: {
            register(entry) {
              routes.set(entry.path, entry)
              return () => routes.delete(entry.path)
            },
          },
        }
      }
      if (service === 'sessionQuery') {
        return {
          async readSession(id) {
            return { session: { id, title: 'Test Session' }, events: sessionEvents }
          },
        }
      }
      return undefined
    },
  }

  // Mirror Cordis Context proxy behavior: direct property reads without `inject` throw.
  const ctx = new Proxy(rawCtx, {
    get(target, prop, receiver) {
      if (prop in target) return Reflect.get(target, prop, receiver)
      throw new Error(`cannot get property "${String(prop)}" without inject`)
    },
  })

  return {
    ctx,
    routes,
    dispose() {
      while (cleanups.length > 0) cleanups.pop()()
    },
  }
}

test('host settings persistence, sanitization, and gated session export route', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'dsh-local-tweaks-test-'))
  const settingsPath = join(tempDir, 'settings.json')

  try {
    const host1 = createMockHostContext()
    applyHost(host1.ctx, { settingsPath, tarkovPrefsPath: null, tarkovSfxDir: null })

    const settingsRoute = host1.routes.get('/api/local-tweaks.settings')
    const sfxRoute = host1.routes.get('/api/local-tweaks.sfx')
    assert.ok(settingsRoute)
    assert.equal(host1.routes.has('/api/session.faithful'), false)
    assert.ok(sfxRoute)

    const initialRes = await settingsRoute.fetch(new Request('http://localhost/api/local-tweaks.settings'))
    assert.equal(initialRes.status, 200)
    assert.deepEqual(await initialRes.json(), DEFAULT_SETTINGS)

    const disableRes = await settingsRoute.fetch(new Request('http://localhost/api/local-tweaks.settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        sessionExport: false,
        tarkovBannerOpacity: 5,
        tarkovSfxVolume: -10,
      }),
    }))
    assert.equal(disableRes.status, 200)
    const expectedAfter = {
      ...DEFAULT_SETTINGS,
      sessionExport: false,
      tarkovBannerOpacity: 1,
      tarkovSfxVolume: 0,
    }
    assert.deepEqual(await disableRes.json(), expectedAfter)

    const persisted = JSON.parse(readFileSync(settingsPath, 'utf8'))
    assert.deepEqual(persisted, expectedAfter)
    host1.dispose()

    const host2 = createMockHostContext()
    applyHost(host2.ctx, { settingsPath, tarkovPrefsPath: null, tarkovSfxDir: null })
    const reloadedRes = await host2.routes.get('/api/local-tweaks.settings').fetch(
      new Request('http://localhost/api/local-tweaks.settings'),
    )
    assert.deepEqual(await reloadedRes.json(), expectedAfter)
    host2.dispose()
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
})

test('host sfx route resolves custom dataUrl, fallback m4a, 204, and 400', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'dsh-local-tweaks-sfx-'))
  const settingsPath = join(tempDir, 'settings.json')
  const prefsPath = join(tempDir, 'prefs.json')
  const soundsDir = join(tempDir, 'sounds')
  const sfxDir = join(tempDir, 'sfx')
  mkdirSync(soundsDir, { recursive: true })
  mkdirSync(sfxDir, { recursive: true })

  const customBytes = Buffer.from('FAKE_CUSTOM_AUDIO')
  const soundsBytes = Buffer.from('FAKE_TOOL_ERROR_AUDIO')
  const fallbackBytes = Buffer.from('FAKE_M4A_AUDIO')
  writeFileSync(prefsPath, JSON.stringify({
    banner: { text1: 'Line1', text2: 'Line2', opacity: 0.72 },
    sfx: {
      volume: 65,
      sounds: {
        done: { name: 'done.m4a', dataUrl: `data:audio/mp4;base64,${customBytes.toString('base64')}` },
      },
    },
  }), 'utf8')
  writeFileSync(join(soundsDir, 'tool_error.m4a'), soundsBytes)
  writeFileSync(join(sfxDir, 'approval.m4a'), fallbackBytes)

  try {
    const host = createMockHostContext()
    applyHost(host.ctx, { settingsPath, tarkovPrefsPath: prefsPath, tarkovSoundsDir: soundsDir, bundledSfxDir: null, tarkovSfxDir: sfxDir })

    const settingsRes = await host.routes.get('/api/local-tweaks.settings').fetch(
      new Request('http://localhost/api/local-tweaks.settings'),
    )
    const seeded = await settingsRes.json()
    assert.equal(seeded.tarkovBannerText1, 'Line1')
    assert.equal(seeded.tarkovBannerText2, 'Line2')
    assert.equal(seeded.tarkovBannerOpacity, 0.72)
    assert.equal(seeded.tarkovSfxVolume, 65)

    const sfxRoute = host.routes.get('/api/local-tweaks.sfx')

    const badRes = await sfxRoute.fetch(new Request('http://localhost/api/local-tweaks.sfx?type=bad'))
    assert.equal(badRes.status, 400)

    const doneRes = await sfxRoute.fetch(new Request('http://localhost/api/local-tweaks.sfx?type=done'))
    assert.equal(doneRes.status, 200)
    assert.equal(doneRes.headers.get('content-type'), 'audio/mp4')
    assert.equal(doneRes.headers.get('x-content-type-options'), 'nosniff')
    assert.deepEqual(Buffer.from(await doneRes.arrayBuffer()), customBytes)

    const approvalRes = await sfxRoute.fetch(new Request('http://localhost/api/local-tweaks.sfx?type=approval'))
    assert.equal(approvalRes.status, 200)
    assert.equal(approvalRes.headers.get('content-type'), 'audio/mp4')
    assert.deepEqual(Buffer.from(await approvalRes.arrayBuffer()), fallbackBytes)

    const errRes = await sfxRoute.fetch(new Request('http://localhost/api/local-tweaks.sfx?type=error'))
    assert.equal(errRes.status, 204)

    const toolErrRes = await sfxRoute.fetch(new Request('http://localhost/api/local-tweaks.sfx?type=tool_error'))
    assert.equal(toolErrRes.status, 200)
    assert.equal(toolErrRes.headers.get('content-type'), 'audio/mp4')
    assert.equal(toolErrRes.headers.get('x-content-type-options'), 'nosniff')
    assert.deepEqual(Buffer.from(await toolErrRes.arrayBuffer()), soundsBytes)

    host.dispose()
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
})

test('host sfx route rejects non-audio dataUrl MIME and writeChain recovers after failed write', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'dsh-local-tweaks-audit-'))
  const prefsPath = join(tempDir, 'prefs.json')
  const settingsAsDir = join(tempDir, 'settings.json')
  mkdirSync(settingsAsDir)
  writeFileSync(prefsPath, JSON.stringify({
    sfx: {
      sounds: {
        done: { dataUrl: `data:text/html;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}` },
      },
    },
  }), 'utf8')
  try {
    const host = createMockHostContext()
    applyHost(host.ctx, {
      settingsPath: settingsAsDir,
      tarkovPrefsPath: prefsPath,
      tarkovSoundsDir: null,
      bundledSfxDir: null,
      tarkovSfxDir: null,
    })
    const sfxRes = await host.routes.get('/api/local-tweaks.sfx').fetch(
      new Request('http://localhost/api/local-tweaks.sfx?type=done'),
    )
    assert.equal(sfxRes.status, 204)

    const settingsRoute = host.routes.get('/api/local-tweaks.settings')
    const failRes = await settingsRoute.fetch(new Request('http://localhost/api/local-tweaks.settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tarkovSfxVolume: 80 }),
    }))
    assert.equal(failRes.status, 500)
    // Memory state must not advance on failed persist
    const afterFail = await (await settingsRoute.fetch(new Request('http://localhost/api/local-tweaks.settings'))).json()
    assert.equal(afterFail.tarkovSfxVolume, DEFAULT_SETTINGS.tarkovSfxVolume)

    // Remove blocking directory; subsequent write must succeed (chain not poisoned)
    rmSync(settingsAsDir, { recursive: true, force: true })
    const okRes = await settingsRoute.fetch(new Request('http://localhost/api/local-tweaks.settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tarkovSfxVolume: 42 }),
    }))
    assert.equal(okRes.status, 200)
    assert.equal((await okRes.json()).tarkovSfxVolume, 42)
    host.dispose()
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
})

test('host perf-patches route reports missing, pending, and patched statuses read-only', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'dsh-local-tweaks-perf-'))
  const profileDir = join(tempDir, 'profile')
  mkdirSync(profileDir, { recursive: true })

  try {
    const host = createMockHostContext()
    applyHost(host.ctx, {
      settingsPath: join(tempDir, 'settings.json'),
      profileDir,
      perfPatchScriptPath: join(PLUGIN_DIR, 'scripts', 'patch-third-party-perf.mjs'),
      tarkovPrefsPath: null,
      tarkovSfxDir: null,
    })

    const perfRoute = host.routes.get('/api/local-tweaks.perf-patches')
    assert.ok(perfRoute)

    const missingRes = await perfRoute.fetch(new Request('http://localhost/api/local-tweaks.perf-patches'))
    assert.equal(missingRes.status, 200)
    const missingData = await missingRes.json()
    assert.equal(missingData.plugins.length, 2)
    assert.ok(missingData.plugins.every((p) => p.status === 'missing'))
    assert.ok(missingData.retired.some((r) => r.plugin === 'dsh-purge'))
    assert.ok(missingData.command.includes('patch-third-party-perf.mjs'))

    const promptDir = join(profileDir, 'node_modules', 'dsh-prompt')
    mkdirSync(join(promptDir, 'lib'), { recursive: true })
    writeFileSync(join(promptDir, 'package.json'), JSON.stringify({ name: 'dsh-prompt', version: '0.4.41' }), 'utf8')
    writeFileSync(join(promptDir, 'lib', 'client.js'), 'const timer = setInterval(sync, 350);', 'utf8')

    const pendingData = await (await perfRoute.fetch(new Request('http://localhost/api/local-tweaks.perf-patches'))).json()
    const pendingPrompt = pendingData.plugins.find((p) => p.plugin === 'dsh-prompt')
    assert.equal(pendingPrompt.version, '0.4.41')
    assert.equal(pendingPrompt.status, 'pending')

    writeFileSync(
      join(promptDir, 'lib', 'client.js'),
      '/*dsh-perf-patch:dp-sync*/\n/*dsh-perf-patch:dp-push*/\n',
      'utf8',
    )
    const patchedData = await (await perfRoute.fetch(new Request('http://localhost/api/local-tweaks.perf-patches'))).json()
    const patchedPrompt = patchedData.plugins.find((p) => p.plugin === 'dsh-prompt')
    assert.equal(patchedPrompt.status, 'patched')
    assert.ok(patchedPrompt.patches.every((x) => x.patched))

    host.dispose()
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
})

test('host sfx route returns 204 for tool_error when no custom file exists', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'dsh-local-tweaks-sfx-empty-'))
  try {
    const host = createMockHostContext()
    applyHost(host.ctx, {
      settingsPath: join(tempDir, 'settings.json'),
      tarkovPrefsPath: null,
      tarkovSoundsDir: null,
      bundledSfxDir: null,
      tarkovSfxDir: null,
    })
    const res = await host.routes.get('/api/local-tweaks.sfx').fetch(
      new Request('http://localhost/api/local-tweaks.sfx?type=tool_error'),
    )
    assert.equal(res.status, 204)
    host.dispose()
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
})

test('host sfx route serves bundled original tarkov approval/error/tool_error while keeping custom done', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'dsh-local-tweaks-sfx-bundled-'))
  const prefsPath = join(tempDir, 'prefs.json')
  const customDone = Buffer.from('CUSTOM_USER_DONE')
  writeFileSync(prefsPath, JSON.stringify({
    sfx: {
      sounds: {
        done: { name: 'done.m4a', dataUrl: `data:audio/mp4;base64,${customDone.toString('base64')}` },
      },
    },
  }), 'utf8')

  try {
    const host = createMockHostContext()
    applyHost(host.ctx, {
      settingsPath: join(tempDir, 'settings.json'),
      tarkovPrefsPath: prefsPath,
      tarkovSoundsDir: null,
      tarkovSfxDir: null,
    })
    const sfxRoute = host.routes.get('/api/local-tweaks.sfx')

    const doneRes = await sfxRoute.fetch(new Request('http://localhost/api/local-tweaks.sfx?type=done'))
    assert.equal(doneRes.status, 200)
    assert.deepEqual(Buffer.from(await doneRes.arrayBuffer()), customDone)

    for (const type of ['approval', 'error', 'tool_error']) {
      const res = await sfxRoute.fetch(new Request(`http://localhost/api/local-tweaks.sfx?type=${type}`))
      assert.equal(res.status, 200, `${type} should return 200 from bundled assets/sfx`)
      assert.equal(res.headers.get('content-type'), 'audio/mp4')
      const buf = Buffer.from(await res.arrayBuffer())
      assert.ok(buf.length > 1000, `${type} asset unexpectedly small: ${buf.length}`)
      assert.equal(buf.subarray(4, 8).toString('ascii'), 'ftyp', `${type} should be valid m4a`)
    }
    host.dispose()
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
})

test('client toggles mount and dispose adaptive header and session export independently', async () => {
  const styles = new Map()
  const storage = new Map()
  let registeredModule = null
  let serverSettings = { ...DEFAULT_SETTINGS }

  const makeEl = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      textContent: '',
      isConnected: false,
      remove() {
        if (el.id) styles.delete(el.id)
        el.isConnected = false
      },
    }
    return el
  }

  globalThis.window = {
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
    },
    __ModuleLoader__: {
      load(mod) {
        registeredModule = mod
      },
    },
  }
  globalThis.document = {
    documentElement: { lang: 'zh-CN' },
    body: { hasAttribute: () => true },
    head: {
      appendChild(el) {
        if (el.id) styles.set(el.id, el)
        el.isConnected = true
      },
    },
    getElementById(id) {
      return styles.get(id) ?? null
    },
    createElement: makeEl,
  }
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('api/local-tweaks.settings')) {
      if (init?.method === 'POST') {
        serverSettings = { ...serverSettings, ...JSON.parse(init.body) }
      }
      return new Response(JSON.stringify(serverSettings), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response('not found', { status: 404 })
  }

  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useState: (init) => [init, () => {}],
    useRef: (init) => ({ current: init }),
    useEffect: () => {},
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
  }

  const clientCode = readFileSync(join(PLUGIN_DIR, 'client.js'), 'utf8')
  new Function(clientCode)()
  assert.ok(registeredModule)

  const pluginDef = registeredModule.factory((id) => {
    if (id === 'react') return fakeReact
    throw new Error(`unexpected require: ${id}`)
  })

  const slotEntries = new Map()
  const menuEntries = new Map()
  const cleanups = []
  let settingsComponent = null

  const ctx = {
    slots: {
      inject(name, factory) {
        const dispose = factory()
        return typeof dispose === 'function' ? dispose : () => {}
      },
      register(meta, component) {
        const key = `${meta.name}:${meta.id || meta.key}`
        slotEntries.set(key, { meta, component })
        if (meta.name === 'settings.section') settingsComponent = component
        return () => slotEntries.delete(key)
      },
    },
    contextMenus: {
      register(entry) {
        menuEntries.set(entry.id, entry)
        return () => menuEntries.delete(entry.id)
      },
      notify() {},
    },
    on() {
      return () => {}
    },
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
      return dispose
    },
  }

  pluginDef.apply(ctx)
  await new Promise((r) => setTimeout(r, 10))

  assert.ok(styles.has('dsh-adaptive-header'))
  assert.ok(styles.has('dsh-session-faithful-export-style'))
  assert.ok(slotEntries.has('settings.section:dsh-local-tweaks'))
  assert.ok(slotEntries.has('conversation.chat.assistant-actions:session-faithful-export.turn'))
  assert.ok(menuEntries.has('session-faithful-export.session'))

  const menuActions = menuEntries.get('session-faithful-export.session').resolve({ sessionId: 's1' })
  assert.equal(menuActions.length, 1)
  assert.deepEqual(
    menuActions[0].children.map((c) => c.id),
    ['faithful-html.clean', 'faithful-html.full'],
  )

  const findSwitch = (node, label) => {
    if (!node || typeof node !== 'object') return null
    if (node.type === 'button' && node.props?.role === 'switch' && node.props?.['aria-label'] === label) {
      return node
    }
    const children = Array.isArray(node.children) ? node.children.flat() : []
    for (const child of children) {
      const found = findSwitch(child, label)
      if (found) return found
    }
    return null
  }

  const tree1 = settingsComponent()
  const findPerfCard = (node) => {
    if (!node || typeof node !== 'object') return null
    if (node.props?.['data-dsh-lt-perf-card'] === 'true') return node
    const children = Array.isArray(node.children) ? node.children.flat() : []
    for (const child of children) {
      const found = findPerfCard(child)
      if (found) return found
    }
    return null
  }
  assert.ok(findPerfCard(tree1), 'settings view should render the read-only perf patch status card')
  const adaptiveSwitch = findSwitch(tree1, '顶栏自适应宽度')
  assert.ok(adaptiveSwitch)
  adaptiveSwitch.props.onClick()
  await new Promise((r) => setTimeout(r, 10))

  assert.equal(styles.has('dsh-adaptive-header'), false)
  assert.equal(styles.has('dsh-session-faithful-export-style'), true)
  assert.equal(serverSettings.adaptiveHeader, false)

  const tree2 = settingsComponent()
  const exportSwitch = findSwitch(tree2, '会话原样导出')
  assert.ok(exportSwitch)
  exportSwitch.props.onClick()
  await new Promise((r) => setTimeout(r, 10))

  assert.equal(styles.has('dsh-session-faithful-export-style'), false)
  assert.equal(slotEntries.has('conversation.chat.assistant-actions:session-faithful-export.turn'), false)
  assert.equal(menuEntries.has('session-faithful-export.session'), false)
  assert.equal(serverSettings.sessionExport, false)

  assert.ok(styles.has('dsh-tarkov-lite-banner-style'))
  assert.ok(slotEntries.has('conversation.hero.frame:dsh-local-tweaks.tarkov-banner'))

  const tree3 = settingsComponent()
  const bannerSwitch = findSwitch(tree3, '新会话警告横幅')
  assert.ok(bannerSwitch)
  bannerSwitch.props.onClick()
  await new Promise((r) => setTimeout(r, 10))
  assert.equal(styles.has('dsh-tarkov-lite-banner-style'), false)
  assert.equal(slotEntries.has('conversation.hero.frame:dsh-local-tweaks.tarkov-banner'), false)
  assert.equal(serverSettings.tarkovBanner, false)

  while (cleanups.length > 0) cleanups.pop()()
  assert.equal(styles.size, 0)
  assert.equal(slotEntries.size, 0)
})

test('client tarkov sfx fires only on session status transitions and respects toggle', async () => {
  const styles = new Map()
  const storage = new Map()
  let registeredModule = null
  let serverSettings = { ...DEFAULT_SETTINGS, tarkovSfxVolume: 50 }
  const playedRequests = []
  let synthNoteCount = 0
  const statusListeners = new Set()
  let statusMap = new Map([['s1', { running: true, pendingInteraction: null }]])

  const eventStores = new Map()
  const getEventStore = (id) => {
    if (!eventStores.has(id)) {
      eventStores.set(id, { entries: [], listeners: new Set() })
    }
    return eventStores.get(id)
  }
  const emitEvent = (id, entry) => {
    const store = getEventStore(id)
    store.entries = [...store.entries, entry]
    for (const fn of [...store.listeners]) fn()
  }
  // Seed a historical tool error on s1 BEFORE plugin mounts — must NOT fire.
  getEventStore('s1').entries = [
    { type: 'event', event: { seq: 1, type: 'tool/result', data: { message: { isError: true, id: 'old-err' } } } },
  ]
  const sessionsService = {
    binding(id) {
      const store = getEventStore(id)
      return {
        eventSource: {
          getSnapshot: () => ({ entries: store.entries }),
          subscribe(fn) {
            store.listeners.add(fn)
            return () => store.listeners.delete(fn)
          },
        },
      }
    },
  }

  globalThis.window = {
    AudioContext: class FakeAudioContext {
      constructor() {
        this.state = 'running'
        this.currentTime = 0
        this.destination = {}
      }
      resume() { return Promise.resolve() }
      close() { return Promise.resolve() }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime() {} },
          connect() {},
          start() { synthNoteCount++ },
          stop() {},
        }
      }
      createGain() {
        return {
          gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
        }
      }
    },
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
    },
    __ModuleLoader__: {
      load(mod) {
        registeredModule = mod
      },
    },
  }
  globalThis.document = {
    documentElement: { lang: 'zh-CN' },
    body: { hasAttribute: () => true },
    head: {
      appendChild(el) {
        if (el.id) styles.set(el.id, el)
        el.isConnected = true
      },
    },
    getElementById: (id) => styles.get(id) ?? null,
    createElement: (tag) => ({
      tagName: tag.toUpperCase(),
      id: '',
      textContent: '',
      isConnected: false,
      remove() {
        if (this.id) styles.delete(this.id)
        this.isConnected = false
      },
    }),
  }
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u.startsWith('api/local-tweaks.settings')) {
      if (init?.method === 'POST') serverSettings = { ...serverSettings, ...JSON.parse(init.body) }
      return new Response(JSON.stringify(serverSettings), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }
    if (u.startsWith('api/local-tweaks.sfx')) {
      const parsed = new URL(u, 'http://localhost')
      playedRequests.push(parsed.searchParams.get('type'))
      return new Response(null, { status: 204 })
    }
    return new Response('not found', { status: 404 })
  }

  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useState: (init) => [init, () => {}],
    useRef: (init) => ({ current: init }),
    useEffect: () => {},
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
  }

  const clientCode = readFileSync(join(PLUGIN_DIR, 'client.js'), 'utf8')
  new Function(clientCode)()
  const pluginDef = registeredModule.factory((id) => {
    if (id === 'react') return fakeReact
    throw new Error(`unexpected require: ${id}`)
  })

  const slotEntries = new Map()
  const cleanups = []
  let settingsComponent = null

  const statusService = {
    getSnapshot: () => statusMap,
    subscribe(fn) {
      statusListeners.add(fn)
      return () => statusListeners.delete(fn)
    },
  }

  const ctx = {
    get(service) {
      if (service === 'uiSession.sessionStatus') return statusService
      if (service === 'sessions') return sessionsService
      return undefined
    },
    slots: {
      inject: (_name, factory) => {
        const d = factory()
        return typeof d === 'function' ? d : () => {}
      },
      register(meta, component) {
        const key = `${meta.name}:${meta.id || meta.key}`
        slotEntries.set(key, { meta, component })
        if (meta.name === 'settings.section') settingsComponent = component
        return () => slotEntries.delete(key)
      },
    },
    contextMenus: { register: () => () => {}, notify() {} },
    on: () => () => {},
    effect(fn) {
      const d = fn()
      if (typeof d === 'function') cleanups.push(d)
      return d
    },
  }

  const notifyStatus = () => {
    for (const fn of [...statusListeners]) fn()
  }

  pluginDef.apply(ctx)
  await new Promise((r) => setTimeout(r, 10))

  // Must not play on initial running seed or historical tool error
  assert.deepEqual(playedRequests, [])
  assert.equal(statusListeners.size, 1)
  assert.equal(getEventStore('s1').listeners.size, 1)

  // Normal tool/result must NOT trigger tool_error
  emitEvent('s1', { type: 'event', event: { seq: 2, type: 'tool/result', data: { message: { isError: false, id: 'ok-1' } } } })
  await new Promise((r) => setTimeout(r, 10))
  assert.deepEqual(playedRequests, [])

  // Mid-turn tool/result with isError: true triggers tool_error (2 synth notes + cached fetch)
  emitEvent('s1', { type: 'event', event: { seq: 3, type: 'tool/result', data: { message: { isError: true, id: 'err-1' } } } })
  await new Promise((r) => setTimeout(r, 10))
  assert.deepEqual(playedRequests, ['tool_error'])
  assert.equal(synthNoteCount, 2)

  // Transition to approval
  statusMap = new Map([['s1', { running: true, pendingInteraction: { kind: 'approval' } }]])
  notifyStatus()
  await new Promise((r) => setTimeout(r, 10))
  assert.deepEqual(playedRequests, ['tool_error', 'approval'])
  assert.equal(synthNoteCount, 4)

  // Resume running -> done (and detaches s1 event watcher)
  statusMap = new Map([['s1', { running: true, pendingInteraction: null }]])
  notifyStatus()
  emitEvent('s1', { type: 'event', event: { seq: 4, type: 'turn/end', data: { reason: { kind: 'completed' } } } })
  statusMap = new Map([['s1', { running: false, pendingInteraction: null, completionFailed: false }]])
  notifyStatus()
  await new Promise((r) => setTimeout(r, 10))
  assert.deepEqual(playedRequests, ['tool_error', 'approval', 'done'])
  assert.equal(synthNoteCount, 6)
  assert.equal(getEventStore('s1').listeners.size, 0)

  // New session s2 running -> data.error triggers tool_error (reuses cached buffer -> +2 synth notes) -> completionFailed triggers error
  statusMap = new Map([['s2', { running: true, pendingInteraction: null }]])
  notifyStatus()
  assert.equal(getEventStore('s2').listeners.size, 1)
  await new Promise((r) => setTimeout(r, 420))
  emitEvent('s2', { type: 'event', event: { seq: 10, type: 'tool/result', data: { error: { name: 'WebError', code: 'WEB_REDIRECT_BLOCKED' }, message: { source: { callId: 'c10' } } } } })
  await new Promise((r) => setTimeout(r, 10))
  assert.deepEqual(playedRequests, ['tool_error', 'approval', 'done'])
  assert.equal(synthNoteCount, 8)
  emitEvent('s2', { type: 'event', event: { seq: 11, type: 'turn/end', data: { reason: { kind: 'error' } } } })
  statusMap = new Map([['s2', { running: false, pendingInteraction: null, completionFailed: true }]])
  notifyStatus()
  await new Promise((r) => setTimeout(r, 10))
  assert.deepEqual(playedRequests, ['tool_error', 'approval', 'done', 'error'])
  assert.equal(synthNoteCount, 10)
  assert.equal(getEventStore('s2').listeners.size, 0)

  // Toggle SFX off via settings UI -> unsubscribes listener
  const findSwitch = (node, label) => {
    if (!node || typeof node !== 'object') return null
    if (node.type === 'button' && node.props?.role === 'switch' && node.props?.['aria-label'] === label) return node
    const children = Array.isArray(node.children) ? node.children.flat() : []
    for (const child of children) {
      const found = findSwitch(child, label)
      if (found) return found
    }
    return null
  }
  const sfxSwitch = findSwitch(settingsComponent(), '任务状态提示音')
  assert.ok(sfxSwitch)
  sfxSwitch.props.onClick()
  await new Promise((r) => setTimeout(r, 10))
  assert.equal(statusListeners.size, 0)
  assert.equal(serverSettings.tarkovSfx, false)

  while (cleanups.length > 0) cleanups.pop()()
  assert.equal(styles.size, 0)
  assert.equal(slotEntries.size, 0)
})

test('client tarkov sfx plays error sound on aborted turn/end (both orderings)', async () => {
  const styles = new Map()
  const storage = new Map()
  let registeredModule = null
  const serverSettings = { ...DEFAULT_SETTINGS, tarkovSfxVolume: 50 }
  const playedTypes = []
  let synthNoteCount = 0
  const statusListeners = new Set()
  let statusMap = new Map()
  const eventStores = new Map()

  const getEventStore = (id) => {
    if (!eventStores.has(id)) eventStores.set(id, { entries: [], listeners: new Set() })
    return eventStores.get(id)
  }
  const emitEvent = (id, entry) => {
    const store = getEventStore(id)
    store.entries = [...store.entries, entry]
    for (const fn of [...store.listeners]) fn()
  }
  const notifyStatus = () => {
    for (const fn of [...statusListeners]) fn()
  }

  globalThis.window = {
    AudioContext: class FakeAudioContext {
      constructor() {
        this.state = 'running'
        this.currentTime = 0
        this.destination = {}
      }
      resume() { return Promise.resolve() }
      close() { return Promise.resolve() }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime() {} },
          connect() {},
          start() { synthNoteCount++ },
          stop() {},
        }
      }
      createGain() {
        return {
          gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
        }
      }
    },
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
    },
    __ModuleLoader__: { load(mod) { registeredModule = mod } },
  }
  globalThis.document = {
    documentElement: { lang: 'zh-CN' },
    body: { hasAttribute: () => true },
    head: { appendChild(el) { if (el.id) styles.set(el.id, el); el.isConnected = true } },
    getElementById: (id) => styles.get(id) ?? null,
    createElement: (tag) => ({
      tagName: tag.toUpperCase(),
      id: '',
      textContent: '',
      isConnected: false,
      remove() { if (this.id) styles.delete(this.id); this.isConnected = false },
    }),
  }
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.startsWith('api/local-tweaks.settings')) {
      return new Response(JSON.stringify(serverSettings), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }
    if (u.startsWith('api/local-tweaks.sfx')) {
      playedTypes.push(new URL(u, 'http://localhost').searchParams.get('type'))
      return new Response(null, { status: 204 })
    }
    return new Response('not found', { status: 404 })
  }

  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useState: (init) => [init, () => {}],
    useRef: (init) => ({ current: init }),
    useEffect: () => {},
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
  }

  const clientCode = readFileSync(join(PLUGIN_DIR, 'client.js'), 'utf8')
  new Function(clientCode)()
  const pluginDef = registeredModule.factory((id) => {
    if (id === 'react') return fakeReact
    throw new Error(`unexpected require: ${id}`)
  })

  const cleanups = []
  const ctx = {
    get(service) {
      if (service === 'uiSession.sessionStatus') {
        return {
          getSnapshot: () => statusMap,
          subscribe(fn) { statusListeners.add(fn); return () => statusListeners.delete(fn) },
        }
      }
      if (service === 'sessions') {
        return {
          binding(id) {
            const store = getEventStore(id)
            return {
              eventSource: {
                getSnapshot: () => ({ entries: store.entries }),
                subscribe(fn) { store.listeners.add(fn); return () => store.listeners.delete(fn) },
              },
            }
          },
        }
      }
      return undefined
    },
    slots: {
      inject: (_n, factory) => { const d = factory(); return typeof d === 'function' ? d : () => {} },
      register: () => () => {},
    },
    contextMenus: { register: () => () => {}, notify() {} },
    on: () => () => {},
    effect(fn) { const d = fn(); if (typeof d === 'function') cleanups.push(d); return d },
  }

  pluginDef.apply(ctx)
  await new Promise((r) => setTimeout(r, 10))

  // Case 1: turn/end aborted arrives BEFORE running: false -> plays error (not done)
  statusMap = new Map([['a1', { running: true, pendingInteraction: null }]])
  notifyStatus()
  emitEvent('a1', { type: 'event', event: { seq: 1, type: 'turn/start' } })
  emitEvent('a1', { type: 'event', event: { seq: 2, type: 'turn/end', data: { reason: { kind: 'aborted', reason: { kind: 'user' } } } } })
  statusMap = new Map([['a1', { running: false, pendingInteraction: null, completionFailed: false }]])
  notifyStatus()
  await new Promise((r) => setTimeout(r, 200))
  assert.deepEqual(playedTypes, ['error'])
  assert.equal(synthNoteCount, 2)
  assert.equal(getEventStore('a1').listeners.size, 0)

  // Case 2: running: false arrives BEFORE turn/end aborted (grace window catches it -> plays error, reuses cache)
  await new Promise((r) => setTimeout(r, 250))
  statusMap = new Map([['a2', { running: true, pendingInteraction: null }]])
  notifyStatus()
  emitEvent('a2', { type: 'event', event: { seq: 1, type: 'turn/start' } })
  statusMap = new Map([['a2', { running: false, pendingInteraction: null, completionFailed: false }]])
  notifyStatus()
  await new Promise((r) => setTimeout(r, 30))
  emitEvent('a2', { type: 'event', event: { seq: 2, type: 'turn/end', data: { reason: { kind: 'aborted', reason: { kind: 'user' } } } } })
  await new Promise((r) => setTimeout(r, 200))
  assert.deepEqual(playedTypes, ['error'])
  assert.equal(synthNoteCount, 4)
  assert.equal(getEventStore('a2').listeners.size, 0)

  // Case 3: turn/end completed plays done
  statusMap = new Map([['c1', { running: true, pendingInteraction: null }]])
  notifyStatus()
  emitEvent('c1', { type: 'event', event: { seq: 1, type: 'turn/start' } })
  emitEvent('c1', { type: 'event', event: { seq: 2, type: 'turn/end', data: { reason: { kind: 'completed' } } } })
  statusMap = new Map([['c1', { running: false, pendingInteraction: null, completionFailed: false }]])
  notifyStatus()
  await new Promise((r) => setTimeout(r, 20))
  assert.deepEqual(playedTypes, ['error', 'done'])
  assert.equal(synthNoteCount, 6)

  // Case 4: turn/end error plays error even if completionFailed is false (reuses cache)
  await new Promise((r) => setTimeout(r, 420))
  statusMap = new Map([['e1', { running: true, pendingInteraction: null }]])
  notifyStatus()
  emitEvent('e1', { type: 'event', event: { seq: 1, type: 'turn/start' } })
  emitEvent('e1', { type: 'event', event: { seq: 2, type: 'turn/end', data: { reason: { kind: 'error' } } } })
  statusMap = new Map([['e1', { running: false, pendingInteraction: null, completionFailed: false }]])
  notifyStatus()
  await new Promise((r) => setTimeout(r, 20))
  assert.deepEqual(playedTypes, ['error', 'done'])
  assert.equal(synthNoteCount, 8)

  while (cleanups.length > 0) cleanups.pop()()
  assert.equal(styles.size, 0)
})

test('client WYSIWYG DOM snapshot exports full session, single turn, canvas, form state, and styles', async () => {
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const voidTags = new Set(['img', 'input', 'meta', 'br', 'hr'])

  class FakeText {
    constructor(text) {
      this.nodeType = 3
      this.textContent = text
    }
    cloneNode() {
      return new FakeText(this.textContent)
    }
    get outerHTML() {
      return esc(this.textContent)
    }
  }

  class FakeElement {
    constructor(tag, attrs = {}, children = [], extra = {}) {
      this.nodeType = 1
      this.tagName = tag.toUpperCase()
      this._attrs = new Map(Object.entries(attrs))
      this.childNodes = []
      this.parentElement = null
      this._text = ''
      this.style = extra.style ?? { length: 0, getPropertyValue: () => '' }
      for (const [k, v] of Object.entries(extra)) {
        if (k !== 'style') this[k] = v
      }
      for (const c of children) this.appendChild(typeof c === 'string' ? new FakeText(c) : c)
    }
    get attributes() {
      return [...this._attrs.entries()].map(([name, value]) => ({ name, value }))
    }
    get children() {
      return this.childNodes.filter((n) => n.nodeType === 1)
    }
    get className() {
      return this._attrs.get('class') || ''
    }
    getAttribute(name) {
      return this._attrs.has(name) ? this._attrs.get(name) : null
    }
    setAttribute(name, value) {
      this._attrs.set(name, String(value))
    }
    removeAttribute(name) {
      this._attrs.delete(name)
    }
    hasAttribute(name) {
      return this._attrs.has(name)
    }
    appendChild(child) {
      if (child.nodeType === 1) child.parentElement = this
      this.childNodes.push(child)
      return child
    }
    cloneNode(deep) {
      const c = new FakeElement(this.tagName, Object.fromEntries(this._attrs))
      if (deep) {
        for (const ch of this.childNodes) c.appendChild(ch.cloneNode(true))
      }
      return c
    }
    set textContent(v) {
      this._text = String(v)
      this.childNodes = v === '' ? [] : [new FakeText(String(v))]
    }
    get textContent() {
      return this.childNodes.map((n) => n.textContent || '').join('')
    }
    get outerHTML() {
      const tag = this.tagName.toLowerCase()
      const attrStr = this.attributes.map((a) => ` ${a.name}="${esc(a.value)}"`).join('')
      if (voidTags.has(tag)) return `<${tag}${attrStr}>`
      const inner = this.childNodes.map((n) => (n.nodeType === 3 ? esc(n.textContent) : n.outerHTML)).join('')
      return `<${tag}${attrStr}>${inner}</${tag}>`
    }
    querySelector(sel) {
      if (sel === '[data-chat-history="more"]') {
        const walk = (node) => {
          if (node.nodeType !== 1) return null
          if (node.getAttribute('data-chat-history') === 'more') return node
          for (const ch of node.childNodes) {
            const found = walk(ch)
            if (found) return found
          }
          return null
        }
        return walk(this)
      }
      return null
    }
    contains(target) {
      if (this === target) return true
      for (const ch of this.childNodes) {
        if (ch.nodeType === 1 && ch.contains(target)) return true
      }
      return false
    }
  }

  let registeredModule = null
  const fakeCanvasDataUrl = 'data:image/png;base64,iVBORw0KGgo='
  const nestedProcessFlow = new FakeElement('div', { 'data-step-process-content': 'true', 'data-chat-flow': '', class: 'BE0jCW_content' }, [
    new FakeElement('div', { 'data-chat-turn': '1', 'data-turn-process-member': 'true', 'data-chat-flow-kind': 'tool-call', 'data-turn-process-hidden': 'true' }, ['Hidden step']),
    new FakeElement('div', { 'data-variant': 'think' }, [
      new FakeElement('div', { class: 'disc-root' }, [
        new FakeElement('div', { 'data-disclosure-header': 'true' }, [
          new FakeElement('div', { 'data-disclosure-row': 'true', 'data-expandable': 'true', 'aria-expanded': 'false' }, ['思考 · Check sales numbers']),
        ]),
      ]),
    ]),
  ], {
    getBoundingClientRect: () => ({ width: 400, height: 120 }),
  })
  const reasoningOnlyStep = new FakeElement('div', { 'data-chat-turn': '1', 'data-chat-flow-kind': 'assistant-step' }, [
    new FakeElement('div', { 'data-variant': 'think' }, [
      new FakeElement('div', { class: 'disc-root' }, [
        new FakeElement('div', { 'data-disclosure-header': 'true' }, [
          new FakeElement('div', { 'data-disclosure-row': 'true', 'data-expandable': 'true' }, ['思考 · Draft plan']),
        ]),
      ]),
    ]),
  ])
  const flowEl = new FakeElement('div', { 'data-chat-flow': '', class: 'V4vHZW_column' }, [
    new FakeElement('div', { 'data-chat-history': 'more' }, ['Load earlier']),
    new FakeElement('div', { 'data-slot': 'conversation.chat.flow', style: 'display: contents;' }, [
      new FakeElement('div', { 'data-chat-turn': '0', 'data-chat-flow-kind': 'user', class: 'turn0' }, ['Turn one question']),
      new FakeElement('div', { 'data-chat-turn': '0', 'data-chat-flow-kind': 'assistant-step', class: 'turn0-reply' }, [
        new FakeElement('span', {}, ['Turn one answer']),
        new FakeElement('span', { 'data-clock': 'end' }, ['12:00']),
      ]),
      new FakeElement('div', { 'data-chat-turn': '1', 'data-chat-flow-kind': 'user', class: 'turn1' }, ['Show A2UI chart']),
      new FakeElement('div', { 'data-chat-turn': '1', 'data-chat-flow-kind': 'turn-process' }, [
        new FakeElement('button', { 'data-turn-process': '1', 'aria-expanded': 'false' }, ['已完成']),
      ]),
      new FakeElement('div', { 'data-chat-turn': '1', 'data-chat-group-key': 'g1' }, [
        nestedProcessFlow,
      ]),
      reasoningOnlyStep,
      new FakeElement('div', { 'data-chat-turn': '1', 'data-chat-flow-kind': 'turn-tail', 'data-turn-tail': '1', class: 'a2ui-card' }, [
        new FakeElement('canvas', { 'aria-label': 'Revenue Chart', class: 'echarts-canvas' }, [], {
          width: 640,
          height: 320,
          getBoundingClientRect: () => ({ width: 320, height: 160 }),
          toDataURL: () => fakeCanvasDataUrl,
        }),
        new FakeElement('input', { type: 'range', min: '0', max: '100' }, [], { type: 'range', value: '75' }),
        new FakeElement('input', { type: 'checkbox' }, [], { type: 'checkbox', checked: true }),
        new FakeElement('textarea', {}, [], { value: 'edited note' }),
        new FakeElement('select', {}, [
          new FakeElement('option', { value: 'a' }, ['A'], { selected: false }),
          new FakeElement('option', { value: 'b' }, ['B'], { selected: true }),
        ]),
        new FakeElement('script', {}, ['alert(1)']),
        new FakeElement('button', { class: 'sfx-action' }, ['Export']),
      ]),
      new FakeElement('div', { 'data-chat-running': '' }, ['Running...']),
    ]),
  ], {
    getBoundingClientRect: () => ({ width: 800, height: 600 }),
    style: {
      length: 1,
      0: '--dsw-custom-font-delta',
      getPropertyValue: (k) => (k === '--dsw-custom-font-delta' ? '2px' : ''),
    },
  })

  globalThis.window = {
    __ModuleLoader__: { load(mod) { registeredModule = mod } },
  }
  globalThis.document = {
    documentElement: new FakeElement('html', { lang: 'zh-CN' }),
    body: new FakeElement('body', { 'data-ds-dark-theme': '', class: 'dark-mode' }),
    styleSheets: [
      { cssRules: [{ cssText: '.a2ui-card { border-radius: 12px; }' }] },
      { cssRules: [{ cssText: '.a2ui-card { border-radius: 12px; }' }] },
      { ownerNode: { id: 'dsh-powertools-glow-style' }, cssRules: [{ cssText: '.dpg-glow-only { color: red; }' }] },
    ],
    querySelectorAll: (sel) => (sel === '[data-chat-flow]' ? [flowEl, nestedProcessFlow] : []),
    createElement: (tag) => new FakeElement(tag),
    getElementById: () => null,
  }
  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useState: (init) => [init, () => {}],
    useRef: (init) => ({ current: init }),
    useEffect: () => {},
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
  }

  const clientCode = readFileSync(join(PLUGIN_DIR, 'client.js'), 'utf8')
  new Function(clientCode)()
  const pluginDef = registeredModule.factory((id) => {
    if (id === 'react') return fakeReact
    throw new Error(`unexpected require: ${id}`)
  })
  const { buildDomSnapshotHtml, buildSnapshotFilename, findActiveChatFlow } = pluginDef._internals

  // 0. Container selector must ignore inner [data-step-process-content][data-chat-flow]
  assert.equal(findActiveChatFlow(), flowEl)

  const reasoningByTurn = new Map([
    ['1', ['Check sales numbers\nFull reasoning detail for turn 1.', 'Draft plan\nSecond reasoning block.']],
  ])

  // 1. Full session snapshot (hydrates collapsed thinking & embeds offline toggle script)
  const full = await buildDomSnapshotHtml({
    flowEl,
    title: 'A2UI: Test/Session?',
    mode: 'full',
    reasoningByTurn,
    locale: 'zh',
    now: new Date('2026-12-19T12:34:56Z'),
  })
  assert.equal(full.filename, 'A2UI Test Session.html')
  assert.equal(full.hasUnloadedHistory, true)
  assert.match(full.html, /^<!doctype html>/i)
  assert.match(full.html, /<html lang="zh-CN">/)
  assert.match(full.html, /<body data-ds-dark-theme="" class="dark-mode">/)
  assert.equal(full.html.split('.a2ui-card { border-radius: 12px; }').length - 1, 1)
  assert.equal(full.html.includes('.dpg-glow-only'), false)
  assert.match(full.html, /--dsw-custom-font-delta: 2px;/)
  assert.match(full.html, /Turn one question/)
  assert.match(full.html, /Show A2UI chart/)
  assert.match(full.html, /Hidden step/)
  assert.match(full.html, /data-snap-disclosure-body="" hidden="">Check sales numbers/)
  assert.match(full.html, /Full reasoning detail for turn 1\./)
  assert.match(full.html, /Second reasoning block\./)
  assert.match(full.html, /data-snap-action="expand-all"/)
  assert.match(full.html, /data-snap-action="collapse-all"/)
  assert.match(full.html, /<script>\(\(\) => \{/)
  assert.match(full.html, /<img src="data:image\/png;base64,iVBORw0KGgo=" class="echarts-canvas dsh-snap-canvas-img" alt="Revenue Chart" width="320" height="160"/)
  assert.match(full.html, /<input type="range" min="0" max="100" value="75">/)
  assert.match(full.html, /<input type="checkbox" checked="">/)
  assert.match(full.html, /<textarea>edited note<\/textarea>/)
  assert.match(full.html, /<option value="b" selected="">B<\/option>/)
  assert.equal(full.html.includes('alert(1)'), false)
  assert.equal(full.html.includes('data-clock='), false)
  assert.equal(full.html.includes('data-chat-history='), false)
  assert.equal(full.html.includes('data-chat-running='), false)
  assert.equal(full.html.includes('class="sfx-action"'), false)

  // 2. Clean mode (Input & Output + A2UI cards only; strips reasoning/tools/script)
  const clean = await buildDomSnapshotHtml({
    flowEl,
    title: 'A2UI Clean',
    mode: 'clean',
    reasoningByTurn,
    locale: 'zh',
    now: new Date('2026-12-19T12:34:56Z'),
  })
  assert.match(clean.html, /Turn one question/)
  assert.match(clean.html, /Turn one answer/)
  assert.match(clean.html, /Show A2UI chart/)
  assert.match(clean.html, /Revenue Chart/)
  assert.equal(clean.html.includes('Hidden step'), false)
  assert.equal(clean.html.includes('Draft plan'), false)
  assert.equal(clean.html.includes('data-turn-process='), false)
  assert.equal(clean.html.includes('data-chat-group-key='), false)
  assert.equal(clean.html.includes('data-snap-action='), false)
  assert.equal(clean.html.includes('<script>'), false)

  // 3. Single turn snapshot (turnId = "1" -> display turn 2, traverses [data-slot="conversation.chat.flow"])
  const single = await buildDomSnapshotHtml({
    flowEl,
    title: 'A2UI Demo',
    turnId: '1',
    mode: 'clean',
    locale: 'zh',
    now: new Date('2026-12-19T12:34:56Z'),
  })
  assert.equal(single.filename, 'A2UI Demo（第 2 轮）.html')
  assert.equal(single.hasUnloadedHistory, false)
  assert.equal(single.html.includes('Turn one question'), false)
  assert.equal(single.html.includes('Turn one answer'), false)
  assert.match(single.html, /data-slot="conversation\.chat\.flow"/)
  assert.match(single.html, /Show A2UI chart/)
  assert.match(single.html, /Revenue Chart/)
  assert.match(single.html, /第 2 轮/)

  assert.equal(buildSnapshotFilename('Demo', 2, 'en'), 'Demo (Turn 2).html')
})

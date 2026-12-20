import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('.qa', { recursive: true })
const url = process.env.GAME_URL || 'http://localhost:4197/'
let failures = 0
for (const [name, engine] of Object.entries({ chrome: chromium, msedge: chromium, firefox, webkit })) {
  if (process.env.ONLY && name !== process.env.ONLY) continue
  let b
  try {
    const mobile = name === 'webkit'
    b = await engine.launch(
      engine === chromium
        ? {
            channel: name,
            args: ['--enable-unsafe-swiftshader', '--disable-gpu-compositing', '--disable-audio-output'],
          }
        : name === 'firefox'
          ? { firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false } }
          : {},
    )
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: mobile, isMobile: mobile })
    p.setDefaultTimeout(75000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const click = (key) =>
      p
        .locator('[data-act="' + key + '"]')
        .first()
        .click()
    const shot = (label) => p.screenshot({ path: '.qa/' + name + '-' + label + '.png' })
    const transfer = []
    p.on('response', (r) => transfer.push(r))
    if (name === 'msedge')
      await p.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new Error('Blocked')
          },
        }),
      )
    await p.goto(url)
    try {
      await p.locator('[data-act="new"]').waitFor()
    } catch {
      throw Error((await p.locator('body').innerText()).slice(0, 190) + ' ' + errors.join(' ').slice(0, 500))
    }
    const sizes = await Promise.all(
      transfer.map((r) =>
        r
          .body()
          .then((b) => b.length)
          .catch(() => 0),
      ),
    )
    console.log(
      name,
      'playable bytes',
      sizes.reduce((a, b) => a + b, 0),
    )
    if (name === 'msedge') assert.match(await p.locator('#menu').innerText(), /cannot save/)
    await click('new')
    await click('begin')
    await shot('plans')
    await click('market')
    await shot('basket')
    await click('push')
    await click('e')
    await p.keyboard.press('Escape')
    await p.locator('[data-act=continue]').waitFor()
    if (name === 'chrome') {
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
      await p.waitForFunction(() => !!navigator.serviceWorker.controller)
      await p.context().setOffline(true)
      await p.reload()
      await click('resume')
      await p.locator('[data-act=continue]').waitFor()
      console.log('Offline reload and resume OK')
    }
    assert.deepEqual(errors, [])
    console.log(name, 'OK')
  } catch (e) {
    console.log(name, e.message.slice(0, 700))
    failures++
  } finally {
    await b?.close()
  }
}
process.exitCode = failures ? 1 : 0

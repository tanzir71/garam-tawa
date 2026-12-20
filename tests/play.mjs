import { chromium, webkit, firefox } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const url = process.env.GAME_URL || 'http://localhost:4197/'
mkdirSync('.qa', { recursive: true })
const seconds = Number(process.env.SECONDS_TO_PLAY || 60)
async function journey(engine, phone) {
  const errors = [],
    name = engine + (phone ? '-phone' : '-desktop')
  const b = await { chromium, webkit, firefox }[engine].launch(
    engine === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {},
  )
  try {
    const p = await b.newPage({
      viewport: phone ? { width: 844, height: 390 } : { width: 1440, height: 810 },
      hasTouch: phone,
      isMobile: phone && engine !== 'firefox',
    })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(name, e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.error(name, m.text())
      }
    })
    const shot = async (id) => {
      await p.screenshot({ path: '.qa/' + name + '-' + id + '.png', timeout: 55000 })
    }
    const click = async (k) => {
      const q = p.locator('[data-act="' + k + '"]').first()
      await q[phone ? 'tap' : 'click']({ timeout: 55000 })
    }
    const wait = (ms) => p.waitForTimeout(ms)
    await p.goto(url)
    await p.locator('[data-act=new]').waitFor({ timeout: 55000 })
    await shot('title')
    await click('new')
    await shot('setup')
    await click('begin')
    await shot('board')
    await click('market')
    await shot('market')
    await click('push')
    await shot('street')
    await click('e')
    await wait(1100)
    await shot('open')
    const started = Date.now()
    let i = 0
    while (Date.now() - started < seconds * 1000) {
      if (await p.locator('[data-act="raise"]').count()) await click('q')
      if (
        (await p.locator('[data-id] .p-mint,[data-id] .p-red').count()) ||
        !(await p.locator('[data-id]:not([data-id=pot])').count())
      ) {
        if (phone) await p.touchscreen.tap(435, 195)
        else await p.keyboard.press('Space')
      }
      if (i++ === 7 || i % 35 === 0) await shot('cook')
      await wait(220)
    }
    if (await p.locator('[data-act="raise"]').count()) await click('q')
    if (phone) await click('escape')
    else await p.keyboard.press('Escape')
    await p.getByText('Continue', { exact: true }).waitFor({ timeout: 18000 })
    await shot('pause')
    const state = async () =>
      p.evaluate(
        () =>
          ['a', 'b']
            .map((x) => JSON.parse(localStorage.getItem('garam-tawa.run.' + x)))
            .filter(Boolean)
            .sort((a, b) => b.n - a.n)
            .map((s) => JSON.parse(s.body))[0],
      )
    const before = await state()
    if (seconds >= 60) assert.ok(before.run.today.plates > 0, 'a plate was sold')
    await p.reload()
    await click('resume')
    await p.getByText('Continue', { exact: true }).waitFor()
    await shot('resume')
    const after = await state()
    for (const k of ['clock', 'queue', 'k', 'line', 'run']) assert.deepEqual(after[k], before[k], k)
    console.log(
      name,
      seconds,
      'seconds, hour',
      before.run.hour,
      'clock',
      before.clock,
      'plates',
      before.run.today.plates,
      'queue',
      before.queue.length,
      'items',
      before.k.items.length,
      'resume exact',
    )
    await click('continue')
    await wait(4200)
    await shot('continued')
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
  }
}
const engine = process.env.BROWSER || 'chromium'
for (const phone of process.env.PHONE ? [true] : process.env.DESKTOP ? [false] : [false, true])
  await journey(engine, phone)

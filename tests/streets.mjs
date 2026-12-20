import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('.qa', { recursive: true })
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
  p.setDefaultTimeout(60000)
  const err = []
  p.on('pageerror', (e) => {
    console.error(e.message)
    err.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') err.push(m.text())
  })
  await p.goto('http://localhost:5197/')
  await p.waitForFunction(() => !!window.game)
  const settle = () =>
    p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
          ),
        ),
    )
  const sample = async (label) => {
    await settle()
    await p.screenshot({ path: '.qa/' + label + '.png' })
    console.log(
      label,
      await p.evaluate(() => {
        const t = view.renderer.info.render
        return {
          calls: t.calls,
          triangles: t.triangles,
          mark:
            !!document.querySelector('.mark') &&
            getComputedStyle(document.querySelector('.mark')).display !== 'none',
        }
      }),
    )
  }
  await p.evaluate(() => {
    game.start({ seed: 'tram-0110', home: 8, homeDistrict: 'college', season: 'winter', who: 'vendor_woman' })
    game.market()
    game.depart(false)
    game.action('e')
    game.state.setup = 0
    game.state.clock = 21
    game.run.hour = 14
    game.customers()
    game.action('1')
    game.action('2')
    game.action('3')
    const q = game.state.queue
    for (let i = 0; i < 6; i++)
      q.push({
        ...game.state.line[0],
        who: 'student_boy',
        dish: ['roll', 'chow', 'bhaji'][i % 3],
        wait: i,
        patienceS: 55,
        n: 2,
        left: 2,
        spot: i,
      })
    game.save()
  })
  await sample('kitchen')
  await p.evaluate(() => {
    if (!game.k.items.length) game.action('1')
    game.action('escape')
  })
  await settle()
  const initial = await p.evaluate(() => ({
    items: game.k.items,
    q: game.state.queue,
    stock: game.run.stock,
    cash: game.run.money,
    clock: game.state.clock,
  }))
  assert.ok(initial.items.length)
  await p.reload()
  await p.locator('[data-act=resume]').click()
  await p.locator('[data-act=continue]').waitFor()
  assert.deepEqual(
    await p.evaluate(() => ({
      items: game.k.items,
      q: game.state.queue,
      stock: game.run.stock,
      cash: game.run.money,
      clock: game.state.clock,
    })),
    initial,
  )
  console.log('Mid-cook resume passed')
  await p.evaluate(() => {
    game.go('play')
    game.state.queue = []
    Object.assign(game.run.plan, { big: true, type: 'puja_night', hours: [18, 25] })
    game.run.own = ['lamp', 'tarp', 'wheels', 'qr', 'icebox', 'stools', 'tawa', 'burner']
    game.run.hour = 19
    game.run.helper = true
    game.k.places = 8
    game.k.burner = true
    game.state.day.sky = 'rain'
    game.state.day.wet = [3]
    game.state.day.on = [{ id: 'dark', hour: 19 }]
  })
  await sample('festival')
  await p.evaluate(() => {
    game.state.day.on = [{ id: 'round', hour: 19 }]
    game.roundEnabled = true
    game.run.plan.big = false
    game.run.today.plates = 90
  })
  await sample('round')
  await p.keyboard.press('s')
  await p.evaluate(() => {
    game.state.fx.warning = 3
    game.run.plan.hours[1] = 20
    game.state.clock = 44.8
  })
  await p.locator('[data-act="close"]').waitFor()
  await p.locator('[data-act="close"]').click()
  await sample('receipt')
  await p.locator('[data-act=workshop]').click()
  await p.locator('[data-act=next]').click()
  await p.evaluate(() => {
    game.run.day = 23
    game.run.marks = 1
    game.run.money = 500
    game.market()
    game.depart(false)
    game.close()
  })
  await p.locator('[data-act="month"]').click()
  await p.locator('[data-act=end]').click()
  await sample('final')
  const file = p.waitForEvent('download')
  await p.locator('[data-act=share]').click()
  await (await file).saveAs('.qa/score.png')
  const served = await p.evaluate(() => {
    game.start({ seed: 'first-shift', home: 8, homeDistrict: 'college', season: 'winter' })
    game.market()
    game.depart(false)
    game.action('e')
    const first = game.run.plan.hours[0]
    for (let step = 0; step < 60 * 110 && game.run.hour < first + 2; step++) {
      if (game.page === 'low') game.action('q')
      if (step % 18 === 0) game.action(' ')
      game.advance(1 / 60, 0, 0, false, false)
    }
    return [game.run.hour - first, game.run.today.plates]
  })
  console.log('Cooking with Space only', served[1], 'plates in', served[0], 'game hours')
  assert.equal(served[0], 2)
  assert.ok(served[1] >= 10)
  // Each branch uses real screen markup and the shared link. A control on top of the
  // link would steal the hit, even if its own background were transparent.
  const checkMark = async (page) => {
    await p.waitForFunction((page) => document.querySelector('#menu').dataset.page === page, page)
    assert.ok(
      await p.evaluate(() => {
        const a = document.querySelector('a.mark')
        const { right, bottom, left, top } = a.getBoundingClientRect()
        return (
          right <= innerWidth &&
          bottom <= innerHeight &&
          right > innerWidth - 60 &&
          bottom > innerHeight - 60 &&
          document.elementFromPoint((left + right) / 2, (top + bottom) / 2) === a &&
          !/undefined|NaN/.test(document.getElementById('menu').innerText)
        )
      }),
      page,
    )
  }
  const go = async (key, page = key) => {
    await p.evaluate((k) => game.action(k), key)
    await checkMark(page)
  }
  for (const [width, height] of [
    [844, 390],
    [1440, 810],
  ]) {
    await p.setViewportSize({ width, height })
    await go('escape', 'pause')
    await go('settings')
    await go('return', 'pause')
    await go('title')
    await go('credits')
    await go('return', 'title')
    await go('past')
    await go('title')
    await go('new', 'replace')
    await go('replace', 'setup')
    await go('begin', 'board')
    await go('chart')
    await go('site:28', 'chart')
    await go('choose', 'board')
    await go('market')
    await go('van', 'play')
    const budget = await p.evaluate(() => {
      if (!game.state.ride) throw new Error('No ride')
      for (let i = 0; i < 310; i++) game.advance(1 / 60, 0, 0, false, false)
      game.action('skip')
      if (game.state.ride || game.pitch.id !== 28) throw new Error('Missed the destination')
      game.action('e')
      return game.run.money
    })
    assert.ok(budget >= 0)
    await go('q', 'prices')
    await go('q', 'play')
    await p.evaluate(() => game.go('low'))
    await checkMark('low')
    await go('q', 'play')
    await p.evaluate(() => game.go('late'))
    await checkMark('late')
    await go('close', 'receipt')
    await go('workshop')
    await go('next', 'board')
    await p.evaluate(() => {
      game.run.day = 23
      game.run.marks = 1
      game.run.money = 500
      game.market()
      game.depart(false)
      game.close()
    })
    await go('month')
    await go('end')
    await p.evaluate(() => {
      game.start({ seed: 'roundtrip', home: 8, homeDistrict: 'college', season: 'winter' })
      game.market()
      game.depart(false)
    })
    await checkMark('play')
    console.log(width, 'px · watermark, menus and ride OK')
  }
  assert.deepEqual(err, [])
} finally {
  await b.close()
}

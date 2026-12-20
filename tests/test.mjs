// npx tsx tests/test.mjs [city.json]   Bots play thousands of days with the live mission modules.
import fs from 'fs'
import {
  arrivals,
  BIG,
  buys,
  crowdAt,
  makeDay,
  makePlans,
  monthOf,
  reasons,
  seasonOf,
  shopping,
  TWISTS,
} from '../src/jobs/generator.ts'
import { newRun, act, goal, summary, canMake } from '../src/jobs/run.ts'
import { HANDS, playDay, playRun } from './bot.mjs'
import {
  act as press,
  dish,
  FLAME,
  hand,
  urgent,
  moment,
  newKitchen,
  potState,
  start,
  STEPS,
  stir,
  tick,
} from '../src/jobs/kitchen.ts'
import { makeSaves } from '../src/jobs/save.ts'
import { makeRng } from '../src/jobs/rng.ts'
import { DAY, DISH, DISTRICT, GOAL, LIMITS, PRICE, SAVE, SEASONS, STOCK } from '../src/tuning.ts'
import { REGULARS } from '../src/jobs/regulars.ts'
let bad = 0
const ok = (c, m, x) => {
  if (!c && bad++ < 20) console.log('FAIL', m, x ?? '')
}
const city = JSON.parse(
    fs.readFileSync(process.argv[2] || new URL('../public/world/city.json', import.meta.url)),
  ),
  P = city.pitches,
  fresh = (i, over = {}) =>
    newRun({
      seed: 's' + i,
      season: SEASONS[i % 4],
      home: P[(i * 7) % P.length].id,
      homeDistrict: P[(i * 7) % P.length].district,
      ...over,
    })
// 1. the board: three plans every morning, always possible, everywhere
let plansSeen = 0
const t0 = performance.now()
for (const home of P)
  for (const season of SEASONS)
    for (const day of [0, 1, 5, 17, 60, 400]) {
      const run = { ...newRun({ seed: 'grid', season, home: home.id, homeDistrict: home.district }), day },
        { day: D, plans } = makePlans(city, run)
      plansSeen += 3
      ok(plans.length === 3 && plans[0].pitch === home.id, 'calm is your own spot')
      for (const p of plans) {
        ok(P[p.pitch].district === p.district, 'pitch in its district', p.id)
        ok(
          p.hours[0] >= DAY.earliest && p.hours[1] <= DAY.latest && p.hours[1] - p.hours[0] >= 5,
          'hours',
          p.hours,
        )
        ok(p.est.take > 0 && Number.isFinite(p.est.plates), 'worth doing', [p.district, p.type, p.est])
        if (p.order)
          ok(
            p.order.by > p.hours[0] && p.order.n <= 12 * (p.order.by - p.hours[0]) * 1.7,
            'order can be cooked in time',
            p.order,
          )
        if (p.big) ok(!BIG[p.type].only || BIG[p.type].only.includes(D.season), 'season', p.type)
        ok(!/undefined|NaN/.test(JSON.stringify(p)), 'text', p)
      }
      for (const o of D.on)
        ok(!TWISTS[o.id].only || TWISTS[o.id].only.includes(D.season), 'twist season', o.id)
    }
// 2. every lever earns its place. 32 runs for each way of playing
const UP = ['tarp', 'lamp', 'qr', 'burner', 'tawa', 'wheels', 'stools', 'icebox'],
  WAYS = {
    careless: { hands: 'careless', plan: 'random', price: 'flat' },
    stay: { hands: 'steady', plan: 'home', price: 'flat' },
    hours: { hands: 'steady', plan: 'home', price: 'flat', hours: 'goal' },
    dear: { hands: 'steady', plan: 'home', price: 4 },
    short: { hands: 'steady', plan: 'home', price: 'flat', stock: 0.55, send: false },
    heavy: { hands: 'steady', plan: 'home', price: 'flat', stock: 1.6 },
    upgrades: { hands: 'steady', plan: 'home', price: 'flat', buys: UP },
    go: { hands: 'steady', plan: 'best', price: 'flat' },
    markup: { hands: 'steady', plan: 'best', price: 'reason' },
    all: { hands: 'steady', plan: 'best', price: 'reason', hours: 'goal', buys: UP },
    sharp: { hands: 'sharp', plan: 'best', price: 'reason', hours: 'goal', buys: UP },
  }
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1],
  mean = (a) => a.reduce((x, y) => x + y, 0) / a.length,
  R = {},
  used = { big: {}, at: {} }
let days = 0
const ratio = []
for (const [k, how] of Object.entries(WAYS)) {
  const runs = []
  for (let i = 0; i < 32; i++) {
    const run = fresh(i),
      d = playRun(city, run, how, 320)
    days += d.length
    runs.push({ run, d })
    for (const q of d) {
      ok(Number.isFinite(q.profit), 'profit', q)
      if (q.plan.big) used.big[q.plan.type] = (used.big[q.plan.type] || 0) + 1
      used.at[q.plan.district] = (used.at[q.plan.district] || 0) + 1
      if (k === 'markup') ratio.push(q.profit / q.plan.est.take)
    }
    ok(
      run.money >= 0 && Object.values(run.stock).every((n) => n >= 0) && run.gas >= 0,
      'nothing below zero',
      run.stock,
    )
    ok(run.name[run.homeDistrict] <= 5, 'name')
  }
  const all = runs.flatMap((r) => r.d)
  R[k] = {
    months: med(runs.map((r) => r.run.stats.months)),
    day: Math.round(mean(all.map((d) => d.profit))),
    first: Math.round(mean(runs.flatMap((r) => r.d.slice(0, 8).map((d) => d.profit)))),
    plates: Math.round(mean(all.map((d) => d.today.plates))),
    walked: Math.round(mean(all.map((d) => d.today.walked))),
    waste: Math.round(mean(all.map((d) => d.waste))),
  }
}
ok(R.careless.months <= 4 && R.careless.months >= 1, 'careless still sees a month', R.careless)
ok(R.stay.months > R.careless.months, 'care pays')
ok(R.hours.months >= R.stay.months, 'long hours help when behind')
ok(R.dear.first < R.stay.first, 'always dear loses', [R.dear.first, R.stay.first])
ok(R.short.first < R.stay.first && R.heavy.first < R.stay.first, 'too little and too much both cost', [
  R.short.first,
  R.stay.first,
  R.heavy.first,
])
ok(R.upgrades.day > R.stay.day * 1.2, 'upgrades pay')
ok(R.go.first > R.stay.first * 1.15, 'going where it is busy pays')
ok(R.markup.day > R.go.day * 1.1, 'a fair markup pays')
ok(R.all.months > R.markup.months * 0.8 && R.sharp.day > R.all.day, 'hands matter')
ok(Object.keys(used.big).length === Object.keys(BIG).length, 'every big job comes up', used.big)
ok(Object.keys(used.at).length === 15, 'every district is used', used.at)
const est = mean(ratio)
ok(est > 0.75 && est < 1.35, 'the number on the card is honest', est)
// The handover caps all runs at 40 months. Give the same 32 all-lever seeds ten extra months.
const extended = Array.from({ length: 32 }, (_, i) => {
  const run = fresh(i)
  playRun(city, run, WAYS.all, 400)
  return run.stats.months
})
console.log('Months paid with a 50-month cap', med(extended))
ok(med(extended) > 40, 'all levers last past 40 months', extended)
// 3. same seed, same run. Saving and loading changes nothing
const line = (cut) => {
  let run = fresh(3)
  const rng = makeRng('picks'),
    log = []
  for (let i = 0; i < 60 && !run.over; i++) {
    if (cut && i % 7 === 0) run = JSON.parse(JSON.stringify(run))
    const r = playDay(city, run, WAYS.all, rng)
    log.push(r.plan.id, r.profit)
  }
  return log.join()
}
ok(line(false) === line(true), 'resume equals no break')
{
  const run = fresh(1),
    { day, plans } = makePlans(city, run),
    a = arrivals(run, day, P[plans[0].pitch], 17),
    b = arrivals(run, day, P[plans[0].pitch], 17)
  ok(JSON.stringify(a) === JSON.stringify(b) && a.length === 30, 'same people')
  ok(
    buys({ ceiling: 1 }, 1, 0) && !buys({ ceiling: 1 }, 1.3, 0) && buys({ ceiling: 1.05 }, 1.3, 0.3),
    'markups need a reason',
  )
  const s = { ...run, own: ['tarp', 'lamp'] }
  ok(
    reasons({ ...day, wet: [3, 4], on: [{ id: 'dark', hour: 19 }] }, s, 'park', 22, 4, null).total <=
      PRICE.reasonCap,
    'reasons are capped',
  )
}
// 4. the tawa: a perfect hand makes perfect food, the good moment never gets unfair, food left alone burns
for (const flame of Object.keys(FLAME))
  for (const hands of [1, 0.7, 0.4])
    for (const d of Object.keys(STEPS)) {
      const k = newKitchen()
      k.flame = flame
      const it = start(k, d)
      let end = null
      for (let i = 0; i < STEPS[d].length; i++) {
        const m = moment(k, it, hands)
        ok(m.perfect >= LIMITS.perfectS && m.hold >= LIMITS.windowS, 'fair moment', [
          flame,
          hands,
          d,
          m.perfect,
        ])
        tick(k, m.ready + m.perfect * 0.5, hands)
        end = press(k, it.id, hands)
        ok(end && end.mark === 'perfect', 'perfect press', end)
      }
      ok(end.done.quality === 'perfect' && k.items.length === 0, 'perfect plate')
    }
{
  const k = newKitchen()
  for (let i = 0; i < 6; i++) ok(start(k, 'roll'), 'six rolls fit')
  ok(!start(k, 'roll'), 'seventh does not')
  ok(tick(k, 9).length === 6, 'all burn')
  ok(
    start(k, 'bhaji') && start(k, 'chow') && !start(k, 'chow') && start(k, 'roll'),
    'two, three and one fill the tawa',
  )
  const b = newKitchen({ burner: true })
  ok(
    start(b, 'chow') && !start(b, 'chow') && start(b, 'bhaji') && [1, 2, 3, 4].every(() => start(b, 'roll')),
    'second burner frees the tawa',
  )
  const p = newKitchen(),
    it = start(p, 'bhaji')
  while (p.items.length) {
    tick(p, 0.1)
    if (moment(p, it).state === 'perfect') press(p, it.id)
  }
  ok(p.pot.plates === 6, 'six plates')
  tick(p, 81)
  ok(potState(p) === 'catching' && stir(p) && potState(p) === 'ready', 'a stir saves the pot')
  for (let i = 0; i < 6; i++) ok(dish(p), 'dish out')
  ok(!dish(p), 'pot is empty')
  const early = newKitchen(),
    e = start(early, 'roll')
  tick(early, 0.3)
  ok(press(early, e.id) === null, 'a press far too soon is ignored')
  const h = newKitchen(),
    r1 = start(h, 'roll')
  start(h, 'roll')
  ok(urgent(h) === null, 'nothing needs a hand yet')
  tick(h, 2.4)
  ok(urgent(h) === r1, 'the big button finds the first one')
  h.items = []
  h.ready.push({ dish: 'roll', quality: 'perfect', t: 0 })
  tick(h, 19)
  ok(h.ready[0].quality === 'good', 'food cools')
  ok(hand(h, 'chow') === null && hand(h, 'roll').quality === 'good' && !h.ready.length, 'handed over')
  h.ready.push({ dish: 'roll', quality: 'good', t: 0 })
  ok(tick(h, 51)[0].what === 'cold', 'and is thrown away in the end')
}
// 5. money: a month that falls short costs a mark, the third ends the run, and you can always start the next day
{
  const run = fresh(2)
  run.day = 7
  run.money = 0
  const { day, plans } = makePlans(city, run)
  act.begin(run, plans[0])
  const r = act.close(run, day)
  ok(!r.month.ok && run.marks === 2 && run.money === GOAL.keep && !run.over, 'short month', run.money)
  run.day = 15
  run.marks = 1
  run.money = 10
  act.begin(run, makePlans(city, run).plans[0])
  act.close(run, day)
  ok(run.over, 'third mark ends it')
  ok(summary(run).seed === 's2', 'summary')
}
for (const r of REGULARS)
  ok(r.lines.length === 5 && DISH[r.likes.dish] && r.lines.every((l) => l.length < 90), 'regular', r.id)
// 6. saves: newest wins, a torn write falls back, full or blocked storage still plays
class Fake {
  constructor(max = 1e9) {
    this.m = new Map()
    this.max = max
  }
  getItem(k) {
    return this.m.get(k) ?? null
  }
  setItem(k, v) {
    let s = v.length
    for (const [q, w] of this.m) if (q !== k) s += w.length
    if (s > this.max) throw new Error('quota')
    this.m.set(k, v)
  }
  removeItem(k) {
    this.m.delete(k)
  }
}
{
  const st = new Fake(),
    s = makeSaves(st),
    run = fresh(0)
  for (let i = 1; i <= 5; i++) {
    run.earned = i
    s.saveRun(run)
  }
  ok(s.loadRun().earned === 5, 'newest slot')
  const top = [...st.m]
    .filter(([k]) => /run\.[ab]/.test(k))
    .sort((x, y) => JSON.parse(y[1]).n - JSON.parse(x[1]).n)[0][0]
  st.m.set(top, st.m.get(top).slice(0, 80))
  ok(s.loadRun().earned === 4, 'torn write falls back')
  for (let i = 0; i < 70; i++) s.addRun({ id: 'r' + i, score: (i * 37) % 1000, when: i })
  ok(s.runs().length === SAVE.keepRuns, 'keeps the best')
  const s2 = makeSaves(new Fake())
  ok(
    s2.importAll(s.exportAll(), true).added === SAVE.keepRuns && s2.loadRun().earned === 4,
    'export and import',
  )
  ok(!s2.importAll('junk').ok, 'bad import refused')
  const none = makeSaves({
    getItem() {
      throw 1
    },
    setItem() {
      throw 1
    },
    removeItem() {},
  })
  ok(!none.persistent && none.saveRun(run) && none.loadRun(), 'plays on without storage')
  const full = makeSaves(new Fake(6000))
  for (let i = 0; i < 50; i++) full.addRun({ id: 'x' + i, score: i, when: i })
  ok(full.saveRun(run) && full.loadRun(), 'makes room when full')
}
console.log(
  `${plansSeen} plans checked, ${days} days played in ${((performance.now() - t0) / 1000).toFixed(1)} s`,
)
console.table(R)
console.log('big jobs', used.big)
console.log('card estimate is', est.toFixed(2), 'of what a steady bot took')
console.log('goals', [0, 1, 2, 3, 5, 8, 12, 24].map((m) => `month ${m + 1}: ${GOAL.at(m)}`).join(', '))
console.log(bad ? bad + ' problems' : 'all good')
process.exit(bad ? 1 : 0)

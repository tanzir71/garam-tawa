// A player made of rules. It plays whole days with the real economy and a rough model of hands, so the numbers can be balanced before anyone plays.
import {
  arrivals,
  buys,
  capacity,
  crowdAt,
  makePlans,
  monthOf,
  pull,
  reasons,
  shopping,
} from '../src/jobs/generator.ts'
import { act, canMake, daysLeft, goal, portions } from '../src/jobs/run.ts'
import { makeRng } from '../src/jobs/rng.ts'
import { BOARD, DAY, DISH, DISTRICT, GOAL, LEGS, SEASON, TIP, UPGRADES } from '../src/tuning.ts'
export const HANDS = {
  careless: { perfect: 0.3, good: 0.45, poor: 0.17, burnt: 0.08, speed: 0.8 },
  steady: { perfect: 0.5, good: 0.42, poor: 0.05, burnt: 0.03, speed: 1 },
  sharp: { perfect: 0.75, good: 0.22, poor: 0.02, burnt: 0.01, speed: 1.08 },
}
/** how: { hands, plan: 'home'|'best'|'random', price: 'flat'|'reason'|number, hours: 'usual'|'goal', buys: [...upgrades in order], stock: 1 } */
export function playDay(city, run, how, rng, watch = () => {}) {
  const { day, plans } = makePlans(city, run),
    H = HANDS[how.hands],
    home = plans[0]
  let plan =
    how.plan === 'home'
      ? home
      : how.plan === 'random'
        ? rng.pick(plans)
        : plans.reduce((a, b) => (b.est.take * (b.big ? 0.92 : 1) > a.est.take ? b : a))
  plan = { ...plan, hours: [...plan.hours], order: plan.order && { ...plan.order } }
  for (const id of how.buys || []) {
    const behind = goal(run) * 0.5
    if (!run.own.includes(id) && run.money > UPGRADES[id].cost + behind + 600 && daysLeft(run) > 3)
      act.own(run, id)
  }
  const behind = run.money < goal(run) * (1 - (daysLeft(run) - 1) / DAY.perMonth)
  if (how.hours === 'goal' && behind && run.legs > 60) {
    const a = crowdAt(day, plan.district, plan.hours[0] - 1),
      b = crowdAt(day, plan.district, plan.hours[1])
    if (a > 4.5 && plan.hours[0] > 6) plan.hours[0] -= 1
    if (b > 4 && plan.hours[1] < 25) plan.hours[1] += Math.min(2, 25 - plan.hours[1])
  }
  act.begin(run, plan)
  const list = shopping(run, day, plan)
  for (const [i, n] of Object.entries(list)) {
    let k = Math.ceil(n * (how.stock || 1))
    while (k > 0 && !act.buy(run, day, i, k)) k = Math.floor(k * 0.8)
  }
  if (run.gas < 60) act.refill(run)
  const pitch = city.pitches[plan.pitch],
    from = city.pitches[run.home]
  if (pitch.id !== from.id) {
    const m = from.links.find(([id]) => id === pitch.id)[1]
    act.move(run, pitch.id, m, m > 420 || run.legs < 50)
  }
  let sentAt = -9,
    free = 0
  for (let h = plan.hours[0]; h < plan.hours[1]; h++) {
    const why = reasons(
        day,
        run,
        plan.district,
        h,
        Math.min(99, portions(run, 'roll') + portions(run, 'chow')),
        plan,
      ),
      step =
        how.price === 'reason'
          ? why.total >= 0.4
            ? 4
            : why.total >= 0.2
              ? 3
              : 2
          : typeof how.price === 'number'
            ? how.price
            : 2
    run.board = { roll: step, chow: step, bhaji: step }
    const price = BOARD[step]
    const rate = Math.min(
        30,
        crowdAt(day, plan.district, h, plan.crowd || 1) * pull(day, run, plan.district, h, price),
      ),
      per = DAY.hourS / (capacity(run, run.helper) * H.speed * (run.legs < LEGS.tired ? 0.78 : 1))
    let order = plan.order && !plan.order.done && h < plan.order.by ? plan.order : null
    const cook = (dish, o) => {
      const r = rng.next()
      if (r < H.burnt) {
        act.burnt(run, dish)
        return false
      }
      act.serve(
        run,
        plan.district,
        dish,
        r < H.burnt + H.poor ? 'poor' : r < H.burnt + H.poor + H.good ? 'good' : 'perfect',
        o,
      )
      return true
    }
    if (order) {
      const left = order.by - h,
        want = Math.ceil((order.n - run.today.order) / left)
      for (let i = 0; i < want && free < DAY.hourS * 0.95; i++) {
        if (!canMake(run, order.dish)) break
        free += per * 0.72
        cook(order.dish, { order: true })
      }
    }
    for (const c of arrivals(run, day, pitch, h)) {
      if (c.u > rate / 30) continue
      if (free > c.at + c.patienceS) {
        act.walked(run, plan.district)
        continue
      }
      const reg = pitch.id === run.home && c.odd < 0.3
      if (!buys(c, price, why.total + (reg ? 0.1 : 0))) {
        act.walked(run, plan.district, price >= 1.2 && why.total < 0.12 ? 'gouge' : 'price')
        continue
      }
      for (let i = 0; i < c.n; i++) {
        let d = c.dish,
          ch = c.chicken && canMake(run, d, true)
        if (!canMake(run, d, ch)) {
          if (how.send !== false && h - sentAt > 1 && run.money > 300 && h < plan.hours[1] - 1) {
            sentAt = h
            for (const it of Object.keys(DISH[d].uses)) if (run.stock[it] < 4) act.buy(run, day, it, 12, true)
          }
          const alt = ['roll', 'chow', 'bhaji'].find((q) => canMake(run, q))
          if (!canMake(run, d)) {
            if (!alt || c.odd > 0.55) {
              if (!i) act.walked(run, plan.district)
              break
            }
            d = alt
          }
          ch = false
        }
        free = Math.max(free, c.at) + per * DISH[d].work * (d === 'bhaji' ? 0.75 : 1)
        cook(d, { chicken: ch, regular: reg })
      }
    }
    if (plan.order && h + 1 >= plan.order.by) act.settleOrder(run)
    free = Math.max(0, free - DAY.hourS)
    act.hourPasses(run, SEASON[day.season].legs)
    if (run.legs < 45) act.cha(run)
    watch({ run, day, plan, h, rate, price })
  }
  const gas = run.gas,
    res = act.close(run, day, SEASON[day.season].spoil)
  return { ...res, plan, day }
}
export function playRun(city, run, how, max = 400) {
  const rng = makeRng('bot:' + run.seed),
    days = []
  while (!run.over && days.length < max) days.push(playDay(city, run, how, rng))
  return days
}

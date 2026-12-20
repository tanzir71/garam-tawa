import test from 'node:test'
import assert from 'node:assert/strict'
import { Body, Street } from '../src/sim/street'
import { T } from '../src/tuning'
import * as K from '../src/jobs/kitchen'
import { makeSaves } from '../src/jobs/save'
import { events, conditions } from '../src/sim/events'
import { Game } from '../src/sim/game'
import type { World } from '../src/world'
const dt = T.stepSeconds
function road() {
  const m = Object.create(Street.prototype) as Street
  m.w = { open: (x, z) => z < 20, toKerb: (x, z) => 3 - x } as World
  m.cart = new Body()
  m.people = []
  m.vehicles = []
  m.lock = m.kerb = m.time = m.sinceOpen = 0
  return m
}
test('cart accelerates, brakes, slides at a block and can reverse', () => {
  const m = road()
  for (let i = 0; i < 48; i++) m.step(dt, 1)
  assert.ok(Math.abs(m.cart.speed - 2.88) < 0.01)
  for (let i = 0; i < 30; i++) m.step(dt, 0, 0, false, true)
  assert.equal(m.cart.speed, 0)
  for (let i = 0; i < 600; i++) m.step(dt, 1)
  assert.ok(m.cart.z < 19 && m.cart.z > 18)
  for (let i = 0; i < 120; i++) m.step(dt, -1)
  assert.ok(m.cart.z < 18)
})
test('approaching vehicles stop for a stationary cart and a pedestrian', () => {
  for (const walker of [false, true]) {
    const m = road(),
      b = new Body()
    b.set(0, -35, 0)
    b.length = 4.5
    b.width = 1.8
    b.cruise = b.speed = 8
    b.lane = 3
    m.vehicles.push(b)
    if (walker) {
      m.cart.x = 12
      const p = new Body()
      m.people.push(p)
    }
    for (let i = 0; i < 600; i++) m.step(dt)
    assert.ok(b.z < -2.5 && b.z > -12)
    assert.equal(b.speed, 0)
  }
})
test('orders, food and clock survive storage, including a torn write', () => {
  const map = new Map<string, string>(),
    s = makeSaves<{ k: K.Kitchen; clock: number; queue: number[] }, {}>({
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    })
  const k = K.newKitchen()
  K.start(k, 'roll')
  K.tick(k, 2.4)
  const session = { k, clock: 32.25, queue: [1, 2] }
  s.saveRun(session)
  s.saveRun({ ...session, clock: 33.5 })
  map.set('garam-tawa.run.b', 'partial')
  assert.deepEqual(s.loadRun(), session)
  const next = K.urgent(s.loadRun()!.k)
  assert.ok(next && next !== 'pot')
  assert.equal(next.id, 1)
  assert.equal(K.act(k, 1)?.mark, 'perfect')
  K.tick(k, 9)
  assert.equal(k.items.length, 0)
})
test('round warns for 20 seconds and leaves funds and stock untouched, off interrupts it', () => {
  const g = Object.create(Game.prototype)
  g.roundEnabled = true
  g.open = true
  g.state = {
    fx: conditions(),
    run: { hour: 17, today: { plates: 120 }, own: [], money: 50, streak: 2, stock: { eggs: 2 } },
    day: { on: [{ id: 'round', hour: 17 }], wet: [] },
  }
  for (let i = 0; i < 1199; i++) events(g, dt)
  assert.ok(g.state.fx.warning > 0)
  assert.equal(g.run.streak, 2)
  events(g, dt)
  assert.ok(g.state.fx.closed > 19.98)
  assert.equal(g.run.streak, 1)
  assert.equal(g.run.money, 50)
  assert.equal(g.run.stock.eggs, 2)
  g.roundEnabled = false
  events(g, dt)
  assert.equal(g.state.fx.closed, 0)
})

test('an unexpected contact inside the warning period cannot cost stock or time', () => {
  const m = road()
  const vehicle = new Body()
  vehicle.set(0, 3, 0)
  vehicle.model = 'yellow_taxi'
  vehicle.length = 4.48
  vehicle.width = 1.8
  vehicle.cruise = 8
  m.vehicles.push(vehicle)
  m.holes = []
  m.lock = m.hitDelay = m.slow = 0
  m.cart.speed = 2
  m.incident = ''
  vehicle.shown = 2.99
  m.hazards(dt, false)
  assert.equal(m.incident, '')
  assert.equal(m.lock, 0)
  vehicle.contact = false
  vehicle.shown = 3.1
  m.hazards(dt, false)
  assert.equal(m.incident, 'yellow_taxi')
  assert.equal(m.lock, 2)
})

import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { decodeWorld } from '../src/world'
import { route } from '../src/world/path'
import { focus } from '../src/render/focus'
import { T } from '../src/tuning'
import { Street } from '../src/sim/street'
const file = (path: string) => readFileSync('./public/world/' + path)
const grey = (path: string) => PNG.sync.read(file(path)).data.filter((_, i) => i % 4 === 0)
const w = decodeWorld(
  JSON.parse(file('city.json').toString()),
  grey('road.png'),
  grey('kind.png'),
  Uint8Array.from(file('lots.bin')).buffer,
)
const sites = [8, 28, 12, 16, 24, 33, 36, 40, 47, 54].map((i) => w.city.pitches[i])
test('all sixty pitches are open and connected by the van chart', () => {
  for (const p of w.city.pitches) {
    assert.ok(w.open(p.x, p.z), p.name)
    const path = route(w, sites[0], p)
    assert.ok(path.length > 0, p.name)
    assert.ok(
      path.every((q) => w.open(q.x, q.z)),
      p.name,
    )
  }
})
function coverage(x: number, z: number, h: number, aspect: number) {
  let good = 0
  for (let i = 0; i < 40; i++)
    for (let j = 0; j < 40; j++) {
      const u = (((i + 0.5) / 40 - 0.5) * h * aspect) / Math.SQRT2,
        v = ((j + 0.5) / 40 - 0.5) * h * Math.sqrt(1.5)
      good += +w.open(x + v + u, z + v - u)
    }
  return good / 1600
}
test('five minutes of ground samples at ten stalls and along ten pushes', () => {
  for (const aspect of [1440 / 810, 844 / 390]) {
    const stalls = [],
      pushes = []
    for (let i = 0; i < sites.length; i++) {
      const p = sites[i],
        q = sites[(i + 1) % sites.length]
      const { ox, oz } = focus(w, p, true, T.stallViewM, aspect)
      const path = route(w, p, q)
      let still = 0,
        road = 0,
        at = 0,
        step = 1
      let a = p.x,
        b = p.z,
        cx = p.x,
        cz = p.z,
        f = focus(w, p, false, T.pushViewM, aspect)
      for (let t = 0; t < 300; t++) {
        still += coverage(p.x + ox, p.z + oz, T.stallViewM, aspect)
        let left = T.pushMps
        while (left > 0) {
          const e = path[at],
            d = Math.hypot(e.x - a, e.z - b)
          if (d > left) {
            a += ((e.x - a) * left) / d
            b += ((e.z - b) * left) / d
            break
          }
          a = e.x
          b = e.z
          left -= d
          at += step
          if (at === path.length || at < 0) {
            step *= -1
            at += step * 2
          }
        }
        if (Math.hypot(a - cx, b - cz) > 3) {
          cx = a
          cz = b
          f = focus(w, { x: a, z: b }, false, T.pushViewM, aspect)
        }
        road += coverage(a + f.ox, b + f.oz, T.pushViewM, aspect)
      }
      stalls.push(+(still / 300).toFixed(3))
      pushes.push(+(road / 300).toFixed(3))
    }
    console.log(aspect, { stalls, pushes })
    assert.ok(Math.min(...stalls, ...pushes) >= 0.7)
  }
})

import { arrivals, buys, makeDay } from '../src/jobs/generator'
import { newRun } from '../src/jobs/run'
test('a 30% markup without a reason costs more customers in Hatibagan than Park Street', () => {
  const run = newRun({ home: 8, homeDistrict: 'college', season: 'winter', seed: 'tram' })
  const retention = (district: string) => {
    const pitch = w.city.pitches.find((p) => p.district === district)!
    let base = 0,
      raised = 0
    for (let d = 0; d < 200; d++)
      for (const c of arrivals(run, makeDay(w.city, run, d), pitch, 16)) {
        base += +buys(c, 1, 0)
        raised += +buys(c, 1.3, 0)
      }
    return raised / base
  }
  const ordinary = retention('hatibagan'),
    park = retention('park')
  console.log('Share still buying', { ordinary, park })
  assert.ok(ordinary < 0.5 && park > 0.75)
})
test('the first College Street tram comes by in the first minute', () => {
  const street = new Street(w)
  street.arrive(8)
  street.toggle()
  const tram = street.vehicles.find((b) => b.model === 'tram' && b.lane === 5)!
  let nearest = Infinity
  for (let i = 0; i < 60 / T.stepSeconds; i++) {
    street.step(T.stepSeconds)
    nearest = Math.min(nearest, Math.hypot(tram.x - street.cart.x, tram.z - street.cart.z))
  }
  assert.ok(nearest < 20, 'closest tram ' + nearest + ' m')
})

// End-to-end API test: boots the real app on a temporary database and exercises every endpoint the two frontends use.
// Run with:  npm test
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-test-'))
Object.assign(process.env, { DB_PATH: path.join(tmp, 'test.db'), UPLOAD_DIR: path.join(tmp, 'uploads'), RATE_LIMIT_DISABLED: 'true', JWT_SECRET: 'test-secret-test-secret-test-secret-1234', ADMIN_EMAIL: 'admin@example.com', ADMIN_PASSWORD: 'admin123', NODE_ENV: 'test' })

let server, base, token
const call = async (method, url, body, auth = true, raw = false) => {
  const res = await fetch(base + url, {
    method,
    headers: { ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
    body: raw ? body : body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  return { status: res.status, body: text ? JSON.parse(text) : null }
}

before(async () => {
  const { createApp } = await import('../src/app.js')
  const { ensureAdmin, seedBusinessDefaults, seedDemoContent } = await import('../src/seed.js')
  ensureAdmin(); seedBusinessDefaults(); seedDemoContent()
  server = createApp().listen(0); base = `http://localhost:${server.address().port}/api`
})
after(() => { server.close(); fs.rmSync(tmp, { recursive: true, force: true }) })

describe('auth', () => {
  it('rejects bad credentials', async () => assert.equal((await call('POST', '/auth/login', { email: 'admin@example.com', password: 'nope' }, false)).status, 401))
  it('logs in with the admin account', async () => {
    const r = await call('POST', '/auth/login', { email: 'admin@example.com', password: 'admin123' }, false)
    assert.equal(r.status, 200); assert.ok(r.body.token); token = r.body.token
  })
  it('protects admin routes', async () => {
    assert.equal((await call('GET', '/enquiries', null, false)).status, 401)
    assert.equal((await call('POST', '/properties', { title: 'x' }, false)).status, 401)
    assert.equal((await call('GET', '/enquiries', null, false)).status, 401)
  })
  it('rejects a forged token', async () => {
    const r = await fetch(base + '/enquiries', { headers: { Authorization: 'Bearer abc.def.ghi' } }); assert.equal(r.status, 401)
  })
})

describe('public property API (customer site)', () => {
  it('lists all seeded properties, newest first', async () => {
    const r = await call('GET', '/properties', null, false)
    assert.equal(r.body.length, 6); assert.equal(r.body[0].id, 'p1')
    for (const k of ['id', 'title', 'slug', 'description', 'price', 'location', 'propertyType', 'listingType', 'bedrooms', 'bathrooms', 'area', 'images', 'features', 'status']) assert.ok(k in r.body[0], k)
  })
  it('filters like the search bar', async () => {
    assert.equal((await call('GET', '/properties?listingType=rent', null, false)).body.length, 2)
    assert.equal((await call('GET', '/properties?location=Whitefield&propertyType=Villa', null, false)).body.length, 1)
    assert.equal((await call('GET', '/properties?maxPrice=10000000&listingType=buy', null, false)).body.length, 1)
    assert.equal((await call('GET', '/properties?location=&propertyType=&listingType=', null, false)).body.length, 6)
  })
  it('featured returns four non-sold listings', async () => {
    const r = await call('GET', '/properties/featured', null, false)
    assert.equal(r.body.length, 4); assert.ok(r.body.every((p) => p.status !== 'Sold'))
  })
  it('gets by slug and by id, 404 otherwise', async () => {
    assert.equal((await call('GET', '/properties/atelier-12', null, false)).body.id, 'p2')
    assert.equal((await call('GET', '/properties/p2', null, false)).body.slug, 'atelier-12')
    assert.equal((await call('GET', '/properties/missing', null, false)).status, 404)
  })
  it('lists search locations', async () => assert.deepEqual((await call('GET', '/properties/locations', null, false)).body, ['Indiranagar', 'MG Road', 'Whitefield']))
})

describe('admin property CRUD, visible on the public API', () => {
  let id
  const form = { title: 'Test Residence', slug: '', description: 'd', price: 12345678, location: 'Koramangala', propertyType: 'Villa', listingType: 'buy', bedrooms: 3, bathrooms: 2, area: 1800, images: ['https://example.com/a.jpg'], features: ['Pool'], status: 'Available' }
  it('creates (auto slug) and the public site sees it first', async () => {
    const r = await call('POST', '/properties', form); assert.equal(r.status, 201); id = r.body.id
    assert.equal(r.body.slug, 'test-residence')
    assert.equal((await call('GET', '/properties', null, false)).body[0].id, id)
    assert.ok((await call('GET', '/properties/locations', null, false)).body.includes('Koramangala'))
  })
  it('never produces duplicate slugs', async () => {
    const r = await call('POST', '/properties', form); assert.equal(r.body.slug, 'test-residence-2')
    await call('DELETE', '/properties/' + r.body.id)
  })
  it('updates fully and partially (status only)', async () => {
    const full = await call('PUT', '/properties/' + id, { ...form, id, title: 'Renamed Residence', slug: 'test-residence', price: 99 })
    assert.equal(full.body.title, 'Renamed Residence'); assert.equal(full.body.price, 99); assert.equal(full.body.slug, 'test-residence')
    const part = await call('PUT', '/properties/' + id, { status: 'Sold' })
    assert.equal(part.body.status, 'Sold'); assert.equal(part.body.title, 'Renamed Residence')
    // regression: a status-only update must not reset any other stored field
    for (const k of ['description', 'bedrooms', 'bathrooms', 'area', 'images', 'features', 'location']) assert.deepEqual(part.body[k], full.body[k], k)
  })
  it('validates input', async () => {
    assert.equal((await call('POST', '/properties', { ...form, price: 0 })).status, 400)
    assert.equal((await call('POST', '/properties', { ...form, title: 'a' })).status, 400)
    assert.equal((await call('POST', '/properties', { ...form, propertyType: 'Castle' })).status, 400)
    assert.equal((await call('POST', '/properties', { ...form, images: ['javascript:alert(1)'] })).status, 400)
  })
  it('deletes', async () => {
    assert.equal((await call('DELETE', '/properties/' + id)).status, 204)
    assert.equal((await call('GET', '/properties/' + id, null, false)).status, 404)
    assert.equal((await call('DELETE', '/properties/' + id)).status, 404)
  })
})

describe('enquiries', () => {
  it('public contact form creates an enquiry the admin can manage', async () => {
    const r = await call('POST', '/contact', { name: 'Test Person', email: 't@example.com', message: 'I would like a viewing please', propertyId: 'p1' }, false)
    assert.equal(r.status, 201); assert.deepEqual(r.body, { ok: true })
    const list = (await call('GET', '/enquiries')).body
    const e = list.find((x) => x.name === 'Test Person'); assert.ok(e); assert.equal(e.status, 'new'); assert.equal(e.propertyId, 'p1'); assert.ok(!('phone' in e))
    assert.equal((await call('PUT', '/enquiries/' + e.id, { status: 'handled' })).body.status, 'handled')
    assert.equal((await call('DELETE', '/enquiries/' + e.id)).status, 204)
  })
  it('validates the contact form', async () => {
    assert.equal((await call('POST', '/contact', { name: 'A', email: 'bad', message: 'short' }, false)).status, 400)
  })
  it('stores seller submissions (POST /listings)', async () => {
    assert.equal((await call('POST', '/listings', { ownerName: 'Owner One', email: 'o@example.com', address: '1 Road', propertyType: 'Villa' }, false)).status, 201)
    assert.equal((await call('GET', '/listings')).body.length, 1)
    assert.equal((await call('GET', '/listings', null, false)).status, 401)
  })
})

describe('site content collections', () => {
  for (const [path, body] of [['testimonials', { quote: 'Great', name: 'N', context: 'C' }], ['services', { title: 'T', description: 'D' }], ['areas', { name: 'Koramangala', blurb: 'B', listings: 5, image: 'https://example.com/i.jpg' }]]) {
    it(`${path}: public read, admin create/update/delete`, async () => {
      const before = (await call('GET', '/' + path, null, false)).body.length
      const c = await call('POST', '/' + path, body); assert.equal(c.status, 201)
      assert.equal((await call('GET', '/' + path, null, false)).body.length, before + 1)
      const key = Object.keys(body)[0]
      assert.equal((await call('PUT', `/${path}/${c.body.id}`, { ...c.body, [key]: 'Changed' })).body[key], 'Changed')
      const kept = (await call('PUT', `/${path}/${c.body.id}`, { [key]: 'Again' })).body // partial update keeps the other fields
      for (const k of Object.keys(body).slice(1)) assert.deepEqual(kept[k], body[k], k)
      assert.equal((await call('DELETE', `/${path}/${c.body.id}`)).status, 204)
      assert.equal((await call('POST', '/' + path, body, false)).status, 401)
    })
  }
})

describe('business settings', () => {
  it('saves and serves them publicly', async () => {
    const b = { addressLines: ['1 Main St', '', 'City'], phone: '+91 1', email: 'a@b.co', hours: [['Mon', '9'], ['Sunday']], mapEmbedUrl: 'https://www.google.com/maps/embed?pb=x', mapLat: 22.75, mapLng: 75.89 }
    const r = await call('PUT', '/settings/business', b); assert.equal(r.status, 200)
    const pub = (await call('GET', '/settings/business', null, false)).body
    assert.deepEqual(pub.addressLines, ['1 Main St', 'City']); assert.deepEqual(pub.hours, [['Mon', '9'], ['Sunday', '']])
    assert.equal(pub.mapLat, 22.75); assert.equal(pub.mapLng, 75.89)
  })
  it('rejects a non-https map URL', async () => assert.equal((await call('PUT', '/settings/business', { addressLines: [], phone: '', email: '', hours: [], mapEmbedUrl: 'javascript:alert(1)' })).status, 400))
  it('rejects out-of-range map coordinates', async () => {
    assert.equal((await call('PUT', '/settings/business', { addressLines: [], phone: '', email: '', hours: [], mapLat: 95, mapLng: 75 })).status, 400)
    assert.equal((await call('PUT', '/settings/business', { addressLines: [], phone: '', email: '', hours: [], mapLat: 22, mapLng: 200 })).status, 400)
  })
  it('resolves coordinates and Google Maps URLs via /settings/geocode', async () => {
    assert.equal((await call('GET', '/settings/geocode?q=22.7533,75.8937', null, false)).status, 401)
    const direct = await call('GET', '/settings/geocode?q=22.7533,75.8937')
    assert.equal(direct.status, 200)
    assert.deepEqual(direct.body.results[0], { label: '22.7533, 75.8937', lat: 22.7533, lng: 75.8937 })
    const gmaps = await call('GET', '/settings/geocode?q=' + encodeURIComponent('https://www.google.com/maps/place/Test/@22.724,75.863,12z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d22.7533!4d75.8937'))
    assert.equal(gmaps.status, 200)
    assert.equal(gmaps.body.results[0].lat, 22.7533)
    assert.equal(gmaps.body.results[0].lng, 75.8937)
    const embed = await call('GET', '/settings/geocode?q=' + encodeURIComponent('<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3679!2d75.8937!3d22.7533!2m3!1f0"></iframe>'))
    assert.equal(embed.status, 200)
    assert.equal(embed.body.results[0].lat, 22.7533)
    assert.equal(embed.body.results[0].lng, 75.8937)
  })
})

describe('uploads', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
  const send = (buf, type, name, auth = true) => { const f = new FormData(); f.append('files', new Blob([buf], { type }), name); return call('POST', '/uploads', f, auth, true) }
  it('requires auth', async () => assert.equal((await send(png, 'image/png', 'a.png', false)).status, 401))
  it('stores an image and serves it', async () => {
    const r = await send(png, 'image/png', '../../evil.php'); assert.equal(r.status, 201)
    assert.match(r.body.urls[0], /^\/uploads\/[\w-]+\.png$/)
    const img = await fetch(base.replace('/api', '') + r.body.urls[0]); assert.equal(img.status, 200)
    // the returned URL is accepted by the property validator
    const p = await call('POST', '/properties', { title: 'Upload Test', price: 5, location: 'X', propertyType: 'Villa', listingType: 'buy', images: r.body.urls })
    assert.equal(p.status, 201); await call('DELETE', '/properties/' + p.body.id)
  })
  it('rejects non-images', async () => {
    assert.equal((await send(Buffer.from('<?php echo 1;'), 'text/html', 'x.html')).status, 400)
    assert.equal((await send(Buffer.from('not really a png'), 'image/png', 'x.png')).status, 400)
  })
})

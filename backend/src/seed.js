import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { config } from './config.js'
import { db, transaction } from './db.js'
import { DEFAULT_BUSINESS } from './routes/misc.js'

// Same Unsplash photos the frontends use (web/src/data/images.ts), so the site looks identical after seeding.
const u = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`
const P = ['1512917774080-9991f1c4c750', '1545324418-cc1a3fa10c00', '1600607687939-ce8a6c25118c', '1486406146926-c627a92ad1ab', '1600566753190-17f0baa2a6c3', '1564013799919-ab600027ffc6', '1502672260266-1c1ef2d93688', '1560448204-e02f11c3d0e2'].map((i) => u(i))
const A = ['1518780664697-55e3ad937233', '1600047509807-ba8f99d2cdde', '1580587771525-78b9dba3b914'].map((i) => u(i, 1000))
const F = ['Private garden', 'Smart-home wiring', 'Covered parking', '24h security']

const properties = [
  ['p1', 'the-cedar-house', 'The Cedar House', 'A low, timber-clad residence arranged around a courtyard, with deep eaves and a double-height living room.', 48500000, 'Whitefield', 'Villa', 'buy', 5, 6, 6200, [P[0], P[4], P[6]], 'Available'],
  ['p2', 'atelier-12', 'Atelier 12', 'Corner apartment with floor-to-ceiling glazing and a library wall.', 16800000, 'Indiranagar', 'Apartment', 'buy', 3, 3, 2100, [P[1], P[7], P[6]], 'Available'],
  ['p3', 'skyline-penthouse', 'Skyline Penthouse', 'Top-floor home with wraparound terrace and private lift.', 92000000, 'MG Road', 'Penthouse', 'buy', 4, 5, 4800, [P[2], P[1], P[7]], 'Under offer'],
  ['p4', 'grain-exchange', 'Grain Exchange Offices', 'Restored brick commercial floors, open plan, with a street-level entrance.', 380000, 'MG Road', 'Commercial', 'rent', 0, 4, 7500, [P[3], P[6]], 'Available'],
  ['p5', 'orchard-row-4', 'Orchard Row 4', 'Corner townhouse on a quiet lane, finished in lime plaster and oak.', 9400000, 'Whitefield', 'Townhouse', 'buy', 3, 3, 2400, [P[4], P[0], P[7]], 'Available'],
  ['p6', 'lakeside-flat-7', 'Lakeside Flat 7', 'Bright two-bedroom with a balcony facing the water.', 85000, 'Indiranagar', 'Apartment', 'rent', 2, 2, 1350, [P[5], P[1], P[7]], 'Sold'],
]
const testimonials = [
  ['t1', 'They told us what was wrong with the house before we asked. We bought a different one and have not regretted it.', 'Placeholder Client A', 'Bought a villa in Whitefield'],
  ['t2', 'Our flat sold in nineteen days, with the paperwork finished before we had to chase it.', 'Placeholder Client B', 'Sold an apartment in Indiranagar'],
  ['t3', 'One point of contact from the first viewing to the keys. That alone was worth it.', 'Placeholder Client C', 'Leased commercial space on MG Road'],
]
const services = [
  ['s1', 'Buying a home', 'Shortlists built from your brief, viewings arranged, and legal checks done before you commit.'],
  ['s2', 'Selling a property', 'Pricing advice, professional photography and a vetted buyer list.'],
  ['s3', 'Renting', 'Verified tenants and landlords, with agreements drafted for you.'],
  ['s4', 'Commercial space', 'Offices and retail sites matched to headcount, footfall and budget.'],
  ['s5', 'Investment advice', 'Yield and growth comparisons across neighbourhoods, in plain figures.'],
  ['s6', 'Property management', 'Rent collection, repairs and tenant relations handled for owners.'],
]
const areas = [
  ['a1', 'Whitefield', 'Gated communities and generous plots, close to the tech corridor.', 42, A[0]],
  ['a2', 'Indiranagar', 'Tree-lined streets, cafés and well-kept apartment blocks.', 31, A[1]],
  ['a3', 'MG Road', 'The central business district: penthouses and prime offices.', 18, A[2]],
]
const enquiries = [
  ['e1', 'Sample Enquirer', 'sample@example.com', '+91 00000 00000', 'Interested in a viewing of The Cedar House this weekend.', 'p1', 'new', '2026-11-18T09:30:00.000Z'],
  ['e2', 'Another Sample', 'another@example.com', null, 'Looking to sell a 3BHK apartment in Indiranagar.', null, 'handled', '2026-11-17T14:10:00.000Z'],
]

/** Make sure the admin account matches ADMIN_EMAIL / ADMIN_PASSWORD from .env (the env file is the source of truth). */
export function ensureAdmin() {
  const row = db.prepare('SELECT * FROM admin_users WHERE email = ?').get(config.adminEmail)
  if (!row) {
    db.prepare('INSERT INTO admin_users (id, email, password_hash) VALUES (?, ?, ?)').run(randomUUID(), config.adminEmail, bcrypt.hashSync(config.adminPassword, 12))
    console.log(`Created admin user ${config.adminEmail}`)
  } else if (!bcrypt.compareSync(config.adminPassword, row.password_hash)) {
    db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(config.adminPassword, 12), row.id)
    console.log(`Updated password for ${config.adminEmail} from .env`)
  }
}

/** Fill empty content tables with the demo content the frontends shipped with. Never touches tables that already have rows. */
export function seedDemoContent() {
  const empty = (t) => db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c === 0
  transaction(() => {
    if (empty('properties')) {
      const ins = db.prepare(`INSERT INTO properties (id, slug, title, description, price, location, property_type, listing_type, bedrooms, bathrooms, area, images, features, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      // Inserted in reverse so p1 is the "newest" and heads the list, as in the original mock data.
      for (const p of [...properties].reverse()) ins.run(...p.slice(0, 11), JSON.stringify(p[11]), JSON.stringify(F), p[12])
    }
    if (empty('testimonials')) for (const r of testimonials) db.prepare('INSERT INTO testimonials (id, quote, name, context) VALUES (?, ?, ?, ?)').run(...r)
    if (empty('services')) for (const r of services) db.prepare('INSERT INTO services (id, title, description) VALUES (?, ?, ?)').run(...r)
    if (empty('areas')) for (const r of areas) db.prepare('INSERT INTO areas (id, name, blurb, listings, image) VALUES (?, ?, ?, ?, ?)').run(...r)
    if (empty('enquiries')) for (const r of enquiries) db.prepare('INSERT INTO enquiries (id, name, email, phone, message, property_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(...r)
  })
}

export function seedBusinessDefaults() {
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('business', ?)").run(JSON.stringify(DEFAULT_BUSINESS))
}

// CLI: `npm run seed` | `npm run seed:reset` (wipe content first) | add `-- --no-demo` to skip sample content
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reset = process.argv.includes('--reset'); const demo = !process.argv.includes('--no-demo')
  if (reset) {
    for (const t of ['properties', 'testimonials', 'services', 'areas', 'enquiries', 'listing_submissions', 'settings']) db.exec(`DELETE FROM ${t}`)
    console.log('Cleared all content tables.')
  }
  ensureAdmin(); seedBusinessDefaults()
  if (demo) { seedDemoContent(); console.log('Demo content loaded (only into empty tables).') }
  console.log('Seed complete.')
}

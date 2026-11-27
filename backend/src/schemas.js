import { z } from 'zod'

const PROPERTY_TYPES = ['Villa', 'Apartment', 'Penthouse', 'Townhouse', 'Commercial']
const STATUSES = ['Available', 'Under offer', 'Sold']

// Image URLs: https/http links or files uploaded through POST /uploads. Blocks javascript:/data: URLs.
const imageUrl = z.string().trim().max(2000).refine((u) => /^https?:\/\//i.test(u) || /^\/uploads\/[\w.-]+$/.test(u), 'must be an http(s) URL or an uploaded image')
const wholeNumber = (max = 1e12) => z.coerce.number().finite().min(0).max(max).transform(Math.round)

export const propertySchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  slug: z.string().trim().max(200).optional().default(''),
  description: z.string().trim().max(10000).default(''),
  price: wholeNumber().refine((n) => n > 0, 'Price must be greater than zero'),
  location: z.string().trim().min(1, 'Area is required').max(120),
  propertyType: z.enum(PROPERTY_TYPES),
  listingType: z.enum(['buy', 'rent']),
  bedrooms: wholeNumber(100).default(0),
  bathrooms: wholeNumber(100).default(0),
  area: wholeNumber(1e7).default(0),
  images: z.array(imageUrl).max(30).default([]),
  features: z.array(z.string().trim().min(1).max(120)).max(50).default([]),
  status: z.enum(STATUSES).default('Available'),
})

export const testimonialSchema = z.object({ quote: z.string().trim().min(1).max(2000), name: z.string().trim().min(1).max(120), context: z.string().trim().min(1).max(200) })
export const serviceSchema = z.object({ title: z.string().trim().min(1).max(120), description: z.string().trim().min(1).max(2000) })
export const areaSchema = z.object({
  name: z.string().trim().min(1).max(120),
  blurb: z.string().trim().min(1).max(1000),
  listings: wholeNumber(1e6).default(0),
  image: z.union([z.literal(''), imageUrl]).default(''),
})

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(120),
  email: z.string().trim().email('Enter a valid email address.').max(200),
  phone: z.string().trim().max(40).optional().nullable().transform((v) => v || null),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(5000),
  propertyId: z.string().trim().max(80).optional().nullable().transform((v) => v || null),
})
export const enquiryPatchSchema = z.object({ status: z.enum(['new', 'handled']) })

export const listingSubmissionSchema = z.object({
  ownerName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  address: z.string().trim().min(3).max(500),
  propertyType: z.enum(PROPERTY_TYPES),
  notes: z.string().trim().max(5000).optional().nullable().transform((v) => v || null),
})

export const loginSchema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) })

// The admin form sends hours as [day, time] pairs split on "|"; a line without a pipe arrives as a 1-item array.
export const businessSchema = z.object({
  addressLines: z.array(z.string().trim().max(200)).max(8).transform((a) => a.filter(Boolean)),
  phone: z.string().trim().max(40),
  email: z.union([z.literal(''), z.string().trim().email().max(200)]),
  hours: z.array(z.array(z.string().trim().max(100)).max(3)).max(14)
    .transform((rows) => rows.map(([d = '', t = '']) => [d, t]).filter(([d, t]) => d || t)),
  mapEmbedUrl: z.string().trim().max(2000).optional().default('').refine((u) => u === '' || /^https:\/\//i.test(u), 'Map URL must start with https://'),
  mapLat: z.coerce.number().finite().min(-90).max(90).optional(),
  mapLng: z.coerce.number().finite().min(-180).max(180).optional(),
})

export const propertyQuerySchema = z.object({
  location: z.string().trim().max(120).optional(),
  propertyType: z.union([z.enum(PROPERTY_TYPES), z.literal('')]).optional(),
  listingType: z.union([z.enum(['buy', 'rent']), z.literal('')]).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
})

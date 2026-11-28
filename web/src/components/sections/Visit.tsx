import { useEffect, useState } from 'react'
import { request } from '../../config/api'
import { business as initialBusiness } from '../../config/business'

/** Office address + Google Maps embed and Directions link synced with admin Settings. */
export default function Visit() {
  const [b, setB] = useState(initialBusiness)

  useEffect(() => {
    let active = true
    request<typeof initialBusiness>('/settings/business')
      .then((fresh) => {
        if (!active) return
        setB((prev) => ({
          addressLines: fresh.addressLines?.length ? fresh.addressLines : prev.addressLines,
          phone: fresh.phone || prev.phone,
          email: fresh.email || prev.email,
          hours: fresh.hours?.length ? fresh.hours : prev.hours,
          mapEmbedUrl: fresh.mapEmbedUrl ?? prev.mapEmbedUrl,
          mapLat: typeof fresh.mapLat === 'number' && Number.isFinite(fresh.mapLat) ? fresh.mapLat : prev.mapLat,
          mapLng: typeof fresh.mapLng === 'number' && Number.isFinite(fresh.mapLng) ? fresh.mapLng : prev.mapLng,
        }))
      })
      .catch(() => { /* fallback to initialBusiness */ })
    return () => { active = false }
  }, [])

  const hasCoords = Number.isFinite(b.mapLat) && Number.isFinite(b.mapLng)
  const query = hasCoords ? `${b.mapLat},${b.mapLng}` : b.addressLines.join(', ')
  const embedSrc = `https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s${encodeURIComponent(query)}!6i15`
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`

  return (
    <section id="visit" className="mx-auto grid max-w-[1440px] scroll-mt-20 gap-12 px-5 py-24 md:px-10 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h2 className="font-serif text-4xl font-light md:text-5xl">Visit our office</h2>
        <address className="mt-8 not-italic text-lg leading-relaxed">{b.addressLines.map((l) => <span key={l} className="block">{l}</span>)}</address>
        <p className="mt-4 text-stone"><a className="hover:text-brass" href={`tel:${b.phone.replace(/\s/g, '')}`}>{b.phone}</a><br /><a className="hover:text-brass" href={`mailto:${b.email}`}>{b.email}</a></p>
        <dl className="mt-8 border-t border-stone/30">{b.hours.map(([d, t]) => <div key={d} className="flex justify-between border-b border-stone/30 py-3 text-sm"><dt className="text-stone">{d}</dt><dd>{t}</dd></div>)}</dl>
        <a className="btn btn-line mt-8" target="_blank" rel="noopener noreferrer" href={directionsUrl}>Get directions</a>
      </div>
      <div className="lg:col-span-8">
        <iframe
          title="Google Map showing our office location"
          src={embedSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-[26rem] w-full border-0 bg-bone lg:h-full lg:min-h-[30rem]"
        />
      </div>
    </section>
  )
}

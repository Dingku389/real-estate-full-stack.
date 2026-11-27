import { MapPin } from 'lucide-react'
import { business as b } from '../../config/business'
/** Office address + map. Renders a Google Maps iframe when business.mapEmbedUrl is set,
 *  otherwise a clearly labelled placeholder so layout can be reviewed without a map key. */
export default function Visit() {
  return (
    <section id="visit" className="mx-auto grid max-w-[1440px] scroll-mt-20 gap-12 px-5 py-24 md:px-10 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h2 className="font-serif text-4xl font-light md:text-5xl">Visit our office</h2>
        <address className="mt-8 not-italic text-lg leading-relaxed">{b.addressLines.map((l) => <span key={l} className="block">{l}</span>)}</address>
        <p className="mt-4 text-stone"><a className="hover:text-brass" href={`tel:${b.phone.replace(/\s/g, '')}`}>{b.phone}</a><br /><a className="hover:text-brass" href={`mailto:${b.email}`}>{b.email}</a></p>
        <dl className="mt-8 border-t border-stone/30">{b.hours.map(([d, t]) => <div key={d} className="flex justify-between border-b border-stone/30 py-3 text-sm"><dt className="text-stone">{d}</dt><dd>{t}</dd></div>)}</dl>
        <a className="btn btn-line mt-8" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.addressLines.join(', '))}`}>Get directions</a>
      </div>
      <div className="lg:col-span-8">
        {b.mapEmbedUrl ? <iframe title="Map showing our office location" src={b.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-[26rem] w-full border-0 lg:h-full lg:min-h-[30rem]" />
        : <div role="img" aria-label="Map placeholder" className="relative flex h-[26rem] items-center justify-center overflow-hidden bg-bone lg:h-full lg:min-h-[30rem]">
            <svg className="absolute inset-0 h-full w-full text-stone/25" aria-hidden><defs><pattern id="g" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#g)" /></svg>
            <div className="relative text-center"><MapPin size={36} className="mx-auto text-brass" aria-hidden /><p className="mt-3 font-serif text-2xl">Google Map goes here</p><p className="mt-1 text-sm text-stone">Set VITE_GOOGLE_MAPS_EMBED_URL to show the live map.</p></div></div>}
      </div>
    </section>
  )
}

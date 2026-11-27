import { useId, useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { uploadImages } from '../../services/adminService'
const MAX_MB = 8, OK = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
/** Image picker that uploads to POST /uploads and stores the returned URLs.
 *  `value` is always an array; with multiple={false} it holds at most one image (used for single-image fields).
 *  In multiple mode the first image is the cover; "Make cover" moves one to the front. */
export default function ImageUploader({ value, onChange, multiple = true, label }: { value: string[]; onChange: (urls: string[]) => void; multiple?: boolean; label: string }) {
  const id = useId(); const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  async function pick(list: FileList | null) {
    const files = Array.from(list ?? []); if (input.current) input.current.value = ''
    if (!files.length) return
    const bad = files.find((f) => !OK.includes(f.type) || f.size > MAX_MB * 1024 * 1024)
    if (bad) return setErr(`${bad.name}: use a JPEG, PNG, WebP, GIF or AVIF image under ${MAX_MB} MB.`)
    setErr(''); setBusy(true)
    try { const urls = await uploadImages(multiple ? files : files.slice(0, 1)); onChange(multiple ? [...value, ...urls] : urls) }
    catch (e) { setErr(e instanceof Error ? e.message : 'Upload failed. Try again.') }
    finally { setBusy(false) }
  }
  return (
    <div>
      <span className="lbl" id={`${id}-l`}>{label}</span>
      <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{value.map((u, i) => (
        <li key={u} className="relative border border-stone/30 bg-white p-1">
          <img src={u} alt={`${label} ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
          {multiple && i === 0 && <span className="absolute left-2 top-2 bg-ink px-2 py-0.5 text-xs text-paper">Cover</span>}
          <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(value.filter((x) => x !== u))} className="absolute right-2 top-2 bg-paper p-1 hover:text-red-700"><X size={14} aria-hidden /></button>
          {multiple && i > 0 && <button type="button" onClick={() => onChange([u, ...value.filter((x) => x !== u)])} className="mt-1 w-full text-xs text-stone hover:text-brass">Make cover</button>}
        </li>))}</ul>
      <input ref={input} id={id} type="file" accept={OK.join(',')} multiple={multiple} className="sr-only" aria-labelledby={`${id}-l`} onChange={(e) => void pick(e.target.files)} />
      <label htmlFor={id} className={`btn btn-line cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}><ImagePlus size={16} aria-hidden />{busy ? 'Uploading…' : value.length && !multiple ? 'Replace image' : 'Upload image' + (multiple ? 's' : '')}</label>
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
    </div>)
}

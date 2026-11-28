import { useEffect, useRef, useState } from 'react'
import { ExternalLink, LocateFixed, MapPin, Search } from 'lucide-react'
import { businessService } from '../../services/adminService'

interface LocationMapPickerProps {
  lat: number
  lng: number
  addressLines: string[]
  onChange: (lat: number, lng: number) => void
}

interface SearchResult {
  label: string
  lat: number
  lng: number
}

const roundCoord = (n: number) => Math.round(n * 1e6) / 1e6

const isValidCoords = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180

/** Extracts coordinates from "lat, lng", Google Maps URLs/embed iframes, or OpenStreetMap URLs. */
function parseLocationInput(raw: string): [number, number] | null {
  let s = raw.trim()
  const iframeSrc = s.match(/<iframe[^>]+src=["']([^"']+)["']/i)
  if (iframeSrc) s = iframeSrc[1].trim()
  const direct = s.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/)
  if (direct) {
    const lat = Number(direct[1]); const lng = Number(direct[2])
    if (isValidCoords(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const pin3d4d = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/i)
  if (pin3d4d) {
    const lat = Number(pin3d4d[1]); const lng = Number(pin3d4d[2])
    if (isValidCoords(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const embed2d3d = s.match(/!2d(-?\d+(?:\.\d+)?)!3d(-?\d+(?:\.\d+)?)/i)
  if (embed2d3d) {
    const lng = Number(embed2d3d[1]); const lat = Number(embed2d3d[2])
    if (isValidCoords(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const osmParams = s.match(/mlat=(-?\d+(?:\.\d+)?).*?mlon=(-?\d+(?:\.\d+)?)/i)
  if (osmParams) {
    const lat = Number(osmParams[1]); const lng = Number(osmParams[2])
    if (isValidCoords(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const osmHash = s.match(/#map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/i)
  if (osmHash) {
    const lat = Number(osmHash[1]); const lng = Number(osmHash[2])
    if (isValidCoords(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const gmaps = s.match(/(?:@|[?&](?:q|query|ll)=)(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i)
  if (gmaps) {
    const lat = Number(gmaps[1]); const lng = Number(gmaps[2])
    if (isValidCoords(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  return null
}

/** Easy Google Maps location picker with live place search, link/coordinate paste, geolocation, and live preview. */
export default function LocationMapPicker({ lat, lng, addressLines, onChange }: LocationMapPickerProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [busy, setBusy] = useState<'idle' | 'search' | 'locate'>('idle')
  const [error, setError] = useState('')
  const skipNextAutoSearch = useRef(false)

  const selectCoords = (nextLat: number, nextLng: number) => {
    onChange(nextLat, nextLng)
    setResults([])
    setError('')
  }

  const runSearch = async (searchText: string, autoPickSingle = true) => {
    const trimmed = searchText.trim()
    if (!trimmed) {
      setResults([])
      setError('Type a city, street, landmark, or paste a Google Maps link / coordinates.')
      return
    }
    const parsed = parseLocationInput(trimmed)
    if (parsed) {
      selectCoords(parsed[0], parsed[1])
      return
    }

    setBusy('search')
    setError('')
    try {
      const { results: found } = await businessService.geocode(trimmed)
      if (!found.length) {
        setResults([])
        setError('No matching location found. Try another name or paste a Google Maps link.')
        return
      }
      if (autoPickSingle && found.length === 1) {
        selectCoords(found[0].lat, found[0].lng)
      } else {
        setResults(found)
      }
    } catch {
      setError('Could not search right now. Try pasting coordinates or a Google Maps link.')
    } finally {
      setBusy('idle')
    }
  }

  // Live debounced search as the admin types a place name or pastes a URL
  useEffect(() => {
    if (skipNextAutoSearch.current) {
      skipNextAutoSearch.current = false
      return
    }
    const trimmed = query.trim()
    if (!trimmed) {
      setResults([])
      return
    }
    const parsed = parseLocationInput(trimmed)
    if (parsed) {
      onChange(parsed[0], parsed[1])
      setResults([])
      setError('')
      return
    }
    const isUrl = /^https?:\/\//i.test(trimmed)
    if (!isUrl && trimmed.length < 3) return

    const timer = setTimeout(() => {
      void runSearch(trimmed, isUrl)
    }, isUrl ? 150 : 450)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser location is not supported on this device.')
      return
    }
    setBusy('locate')
    setError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy('idle')
        selectCoords(roundCoord(pos.coords.latitude), roundCoord(pos.coords.longitude))
      },
      () => {
        setBusy('idle')
        setError('Location permission denied or unavailable.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const findFromAddress = () => {
    const addr = addressLines.map((l) => l.trim()).filter(Boolean).join(', ')
    if (!addr) {
      setError('Enter an address above first.')
      return
    }
    skipNextAutoSearch.current = true
    setQuery(addr)
    void runSearch(addr, true)
  }

  const googleEmbedSrc = `https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s${encodeURIComponent(`${lat},${lng}`)}!6i15`
  const googleOpenUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="lbl mb-0 flex items-center gap-1.5">
          <MapPin size={15} className="text-brass" aria-hidden />
          Google Maps location
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={findFromAddress}
            disabled={busy !== 'idle'}
            className="inline-flex items-center gap-1.5 border border-stone/40 bg-white px-2.5 py-1 text-xs font-medium hover:border-brass disabled:opacity-50"
          >
            Find from address
          </button>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={busy !== 'idle'}
            className="inline-flex items-center gap-1.5 border border-stone/40 bg-white px-2.5 py-1 text-xs font-medium hover:border-brass disabled:opacity-50"
          >
            <LocateFixed size={13} aria-hidden />
            {busy === 'locate' ? 'Locating…' : 'Use my location'}
          </button>
          <a
            href={googleOpenUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-stone/40 bg-white px-2.5 py-1 text-xs font-medium hover:border-brass"
          >
            Open in Google Maps
            <ExternalLink size={12} aria-hidden />
          </a>
        </div>
      </div>

      <div className="relative mb-2">
        <div className="flex gap-2">
          <input
            type="text"
            className="inp"
            placeholder="Search place name, or paste Google Maps link / embed code / lat, lng…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void runSearch(query, true)
              }
            }}
          />
          <button
            type="button"
            onClick={() => void runSearch(query, true)}
            disabled={busy !== 'idle'}
            className="inline-flex shrink-0 items-center gap-1.5 border border-stone/40 bg-white px-4 py-2 text-sm font-medium hover:border-brass disabled:opacity-50"
          >
            <Search size={15} aria-hidden />
            {busy === 'search' ? 'Searching…' : 'Search'}
          </button>
        </div>

        {results.length > 0 && (
          <ul
            role="listbox"
            aria-label="Location search results"
            className="absolute left-0 right-0 z-20 mt-1 max-h-56 overflow-auto border border-stone/40 bg-white shadow-lg"
          >
            {results.map((r, idx) => (
              <li key={`${r.lat}-${r.lng}-${idx}`} className="border-b border-stone/15 last:border-b-0">
                <button
                  type="button"
                  onClick={() => {
                    skipNextAutoSearch.current = true
                    setQuery(r.label)
                    selectCoords(r.lat, r.lng)
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-bone"
                >
                  {r.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-2 text-xs text-red-700">{error}</p>
      )}

      <iframe
        title="Google Maps location preview"
        src={googleEmbedSrc}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="h-72 w-full border border-stone/40 bg-bone"
      />

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="lbl" htmlFor="mapLat">Latitude</label>
          <input
            id="mapLat"
            type="number"
            step="any"
            min={-90}
            max={90}
            className="inp"
            value={lat}
            onChange={(e) => {
              const v = parseFloat(e.target.value)
              if (Number.isFinite(v) && v >= -90 && v <= 90) onChange(v, lng)
            }}
          />
        </div>
        <div>
          <label className="lbl" htmlFor="mapLng">Longitude</label>
          <input
            id="mapLng"
            type="number"
            step="any"
            min={-180}
            max={180}
            className="inp"
            value={lng}
            onChange={(e) => {
              const v = parseFloat(e.target.value)
              if (Number.isFinite(v) && v >= -180 && v <= 180) onChange(lat, v)
            }}
          />
        </div>
      </div>
    </div>
  )
}

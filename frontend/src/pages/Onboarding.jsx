import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Music2, Search, Check, X, Loader2, ChevronRight } from 'lucide-react'
import useAuthStore from '../store/authStore'
import { connectLastFm, saveMusicTaste, searchCatalog } from '../api/users'

const STEPS = ['lastfm', 'artists', 'tracks', 'done']

export default function Onboarding() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)

  // Last.fm step
  const [lfmUsername, setLfmUsername] = useState('')
  const [lfmLoading, setLfmLoading] = useState(false)
  const [lfmError, setLfmError] = useState(null)
  const [lfmPreview, setLfmPreview] = useState(null)

  // Artist selection step
  const [artistQuery, setArtistQuery] = useState('')
  const [artistResults, setArtistResults] = useState([])
  const [selectedArtists, setSelectedArtists] = useState([])
  const [artistSearching, setArtistSearching] = useState(false)

  // Track selection step
  const [trackQuery, setTrackQuery] = useState('')
  const [trackResults, setTrackResults] = useState([])
  const [selectedTracks, setSelectedTracks] = useState([])
  const [trackSearching, setTrackSearching] = useState(false)

  const [saving, setSaving] = useState(false)

  // Last.fm connect
  const connectLfm = async () => {
    if (!lfmUsername.trim()) return
    setLfmLoading(true)
    setLfmError(null)
    try {
      const res = await connectLastFm(lfmUsername.trim())
      setLfmPreview(res.data.preview)
      // Auto advance after short delay
      setTimeout(() => setStep(1), 1200)
    } catch (err) {
      setLfmError(err.response?.data?.error || 'Username not found on Last.fm')
    } finally {
      setLfmLoading(false)
    }
  }

  const searchArtists = async (q) => {
    setArtistQuery(q)
    if (q.length < 2) { setArtistResults([]); return }
    setArtistSearching(true)
    try {
      const res = await searchCatalog(q, 'artist')
      setArtistResults(res.data?.artists?.items || [])
    } catch {
      setArtistResults([])
    } finally {
      setArtistSearching(false)
    }
  }

  const toggleArtist = (artist) => {
    setSelectedArtists((prev) =>
      prev.find((a) => a.id === artist.id)
        ? prev.filter((a) => a.id !== artist.id)
        : [...prev, artist]
    )
  }

  const searchTracks = async (q) => {
    setTrackQuery(q)
    if (q.length < 2) { setTrackResults([]); return }
    setTrackSearching(true)
    try {
      const res = await searchCatalog(q, 'track')
      setTrackResults(res.data?.tracks?.items || [])
    } catch {
      setTrackResults([])
    } finally {
      setTrackSearching(false)
    }
  }

  const toggleTrack = (track) => {
    setSelectedTracks((prev) =>
      prev.find((t) => t.id === track.id)
        ? prev.filter((t) => t.id !== track.id)
        : [...prev, track]
    )
  }

  const finish = async () => {
    setSaving(true)
    try {
      if (selectedArtists.length > 0 || selectedTracks.length > 0) {
        await saveMusicTaste(user.id, {
          artists: selectedArtists.map((a) => a.name),
          tracks: selectedTracks.map((t) => ({
            name: t.name,
            artist: t.artists?.[0]?.name || '',
          })),
        })
      }
      navigate('/', { replace: true })
    } catch {
      navigate('/', { replace: true })
    }
  }

  const stepIdx = STEPS[step]

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center px-4">
      <div className="glass p-8 w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center gap-2 justify-center mb-2">
          <Music2 size={22} className="text-violet-400" />
          <span className="font-bold text-lg gradient-text">Resonate</span>
        </div>

        {/* Step indicator */}
        <div className="flex justify-center gap-2 mb-8">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all duration-300 ${
                i < step ? 'w-8 bg-violet-500' : i === step ? 'w-8 bg-violet-400' : 'w-4 bg-white/10'
              }`}
            />
          ))}
        </div>

        {/* Step 0: Last.fm */}
        {stepIdx === 'lastfm' && (
          <div>
            <h2 className="text-xl font-bold text-center mb-2">Connect Last.fm</h2>
            <p className="text-slate-400 text-sm text-center mb-6">
              Enter your Last.fm username to import your listening history. Don't have one?{' '}
              <button onClick={() => setStep(1)} className="text-violet-400 hover:underline">
                Skip this step
              </button>
            </p>
            <div className="flex gap-3 mb-3">
              <input
                value={lfmUsername}
                onChange={(e) => setLfmUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && connectLfm()}
                placeholder="your-lastfm-username"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500 transition-colors"
              />
              <button
                onClick={connectLfm}
                disabled={lfmLoading}
                className="bg-violet-600 hover:bg-violet-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              >
                {lfmLoading ? <Loader2 size={16} className="animate-spin" /> : 'Connect'}
              </button>
            </div>
            {lfmError && <p className="text-red-400 text-sm">{lfmError}</p>}
            {lfmPreview && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg px-4 py-3 flex items-center gap-2">
                <Check size={16} className="text-green-400" />
                <span className="text-green-300 text-sm">Connected as <strong>{lfmPreview.username}</strong> · {lfmPreview.playcount?.toLocaleString()} plays</span>
              </div>
            )}
          </div>
        )}

        {/* Step 1: Select artists */}
        {stepIdx === 'artists' && (
          <div>
            <h2 className="text-xl font-bold text-center mb-2">Pick your artists</h2>
            <p className="text-slate-400 text-sm text-center mb-6">
              Choose 5+ artists you love ({selectedArtists.length} selected)
            </p>

            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={artistQuery}
                onChange={(e) => searchArtists(e.target.value)}
                placeholder="Search for artists…"
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500 transition-colors"
              />
              {artistSearching && (
                <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
              )}
            </div>

            {/* Selected chips */}
            {selectedArtists.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {selectedArtists.map((a) => (
                  <span
                    key={a.id}
                    className="flex items-center gap-1 bg-violet-600/30 text-violet-200 text-xs px-2.5 py-1 rounded-full"
                  >
                    {a.name}
                    <button onClick={() => toggleArtist(a)}><X size={12} /></button>
                  </span>
                ))}
              </div>
            )}

            {/* Results */}
            <div className="space-y-1 max-h-56 overflow-y-auto">
              {artistResults.map((a) => {
                const selected = selectedArtists.find((s) => s.id === a.id)
                return (
                  <button
                    key={a.id}
                    onClick={() => toggleArtist(a)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      selected ? 'bg-violet-600/30' : 'hover:bg-white/5'
                    }`}
                  >
                    {a.images?.[0]?.url ? (
                      <img src={a.images[0].url} alt={a.name} className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-violet-900/40" />
                    )}
                    <span className="text-sm">{a.name}</span>
                    {selected && <Check size={14} className="ml-auto text-violet-400" />}
                  </button>
                )
              })}
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full mt-6 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-xl transition-colors"
            >
              Continue <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* Step 2: Select tracks */}
        {stepIdx === 'tracks' && (
          <div>
            <h2 className="text-xl font-bold text-center mb-2">Pick some tracks</h2>
            <p className="text-slate-400 text-sm text-center mb-6">
              Add tracks that define your taste ({selectedTracks.length} selected)
            </p>

            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={trackQuery}
                onChange={(e) => searchTracks(e.target.value)}
                placeholder="Search for tracks…"
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500 transition-colors"
              />
              {trackSearching && (
                <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
              )}
            </div>

            {selectedTracks.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {selectedTracks.map((t) => (
                  <span
                    key={t.id}
                    className="flex items-center gap-1 bg-blue-600/30 text-blue-200 text-xs px-2.5 py-1 rounded-full"
                  >
                    {t.name}
                    <button onClick={() => toggleTrack(t)}><X size={12} /></button>
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-1 max-h-56 overflow-y-auto">
              {trackResults.map((t) => {
                const selected = selectedTracks.find((s) => s.id === t.id)
                return (
                  <button
                    key={t.id}
                    onClick={() => toggleTrack(t)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      selected ? 'bg-blue-600/30' : 'hover:bg-white/5'
                    }`}
                  >
                    {t.album?.images?.[0]?.url ? (
                      <img src={t.album.images[0].url} alt={t.name} className="w-8 h-8 rounded-lg object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-blue-900/40" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{t.name}</p>
                      <p className="text-xs text-slate-400 truncate">{t.artists?.[0]?.name}</p>
                    </div>
                    {selected && <Check size={14} className="ml-auto text-blue-400 flex-shrink-0" />}
                  </button>
                )
              })}
            </div>

            <button
              onClick={finish}
              disabled={saving}
              className="w-full mt-6 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition-colors"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <>Let's go <ChevronRight size={16} /></>}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

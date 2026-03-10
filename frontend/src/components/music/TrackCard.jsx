import { useState, useRef } from 'react'
import { Play, Pause, ExternalLink } from 'lucide-react'

export default function TrackCard({ track, caption }) {
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef(null)

  const toggle = () => {
    if (!track.preview_url) return
    if (playing) {
      audioRef.current?.pause()
      setPlaying(false)
    } else {
      // Pause any other playing audio
      document.querySelectorAll('audio').forEach((a) => a.pause())
      audioRef.current?.play()
      setPlaying(true)
    }
  }

  return (
    <div className="glass p-3 flex items-center gap-3 hover:bg-white/[0.08] transition-colors">
      {track.album_art_url ? (
        <img
          src={track.album_art_url}
          alt={track.name}
          className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
        />
      ) : (
        <div className="w-12 h-12 rounded-lg bg-violet-900/40 flex-shrink-0" />
      )}

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">{track.name}</p>
        <p className="text-xs text-slate-400 truncate">{track.artist}</p>
        {caption && <p className="text-xs text-violet-400 mt-0.5 truncate">{caption}</p>}
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0">
        {track.preview_url && (
          <button
            onClick={toggle}
            className="p-1.5 rounded-full bg-violet-600/30 hover:bg-violet-600/50 text-violet-300 transition-colors"
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
        )}
        {track.spotify_id && (
          <a
            href={`https://open.spotify.com/track/${track.spotify_id}`}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 text-slate-500 hover:text-green-400 transition-colors"
          >
            <ExternalLink size={14} />
          </a>
        )}
      </div>

      {track.preview_url && (
        <audio
          ref={audioRef}
          src={track.preview_url}
          onEnded={() => setPlaying(false)}
          className="hidden"
        />
      )}
    </div>
  )
}

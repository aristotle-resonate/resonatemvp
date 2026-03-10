import { ExternalLink } from 'lucide-react'

export default function ArtistCard({ artist }) {
  return (
    <div className="glass p-3 flex items-center gap-3 hover:bg-white/[0.08] transition-colors">
      {artist.image_url ? (
        <img
          src={artist.image_url}
          alt={artist.name}
          className="w-12 h-12 rounded-full object-cover flex-shrink-0"
        />
      ) : (
        <div className="w-12 h-12 rounded-full bg-blue-900/40 flex items-center justify-center flex-shrink-0 text-lg font-bold text-blue-300">
          {artist.name?.[0]}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">{artist.name}</p>
        {artist.genre && <p className="text-xs text-slate-400 truncate">{artist.genre}</p>}
      </div>
      {artist.spotify_id && (
        <a
          href={`https://open.spotify.com/artist/${artist.spotify_id}`}
          target="_blank"
          rel="noreferrer"
          className="p-1.5 text-slate-500 hover:text-green-400 transition-colors flex-shrink-0"
        >
          <ExternalLink size={14} />
        </a>
      )}
    </div>
  )
}

import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ListMusic, ExternalLink, Music2 } from 'lucide-react'
import { getPlaylists } from '../api/playlists'
import useAuthStore from '../store/authStore'

export default function Playlists() {
  const { user } = useAuthStore()
  const { data: playlists = [], isLoading } = useQuery({
    queryKey: ['playlists'],
    queryFn: () => getPlaylists().then((r) => r.data),
  })

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Shared playlists</h1>
        <p className="text-slate-400">Playlists you've created with friends</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass p-5 h-24 animate-pulse" />
          ))}
        </div>
      ) : playlists.length === 0 ? (
        <div className="glass p-10 text-center text-slate-500">
          <ListMusic size={32} className="mx-auto mb-3 text-slate-600" />
          <p className="mb-1">No shared playlists yet</p>
          <p className="text-sm mb-4">Create one from a friend's profile or the Friends page.</p>
          <Link to="/friends" className="text-violet-400 hover:underline text-sm">
            Go to Friends →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {playlists.map((playlist) => {
            const other = playlist.user.id === user?.id ? playlist.friend : playlist.user
            return (
              <div key={playlist.id} className="glass p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-violet-900/40 flex items-center justify-center">
                  <Music2 size={20} className="text-violet-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white truncate">{playlist.name || 'Shared Playlist'}</p>
                  <p className="text-xs text-slate-400">
                    With {other.display_name} · {playlist.track_count} tracks ·{' '}
                    {new Date(playlist.created_at).toLocaleDateString()}
                  </p>
                </div>
                {playlist.spotify_url && (
                  <a
                    href={playlist.spotify_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 bg-[#1DB954]/20 hover:bg-[#1DB954]/30 text-[#1DB954] px-3 py-2 rounded-lg text-sm font-medium transition-colors flex-shrink-0"
                  >
                    <ExternalLink size={14} /> Open
                  </a>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

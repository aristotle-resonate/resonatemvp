import { useQuery } from '@tanstack/react-query'
import { Music2 } from 'lucide-react'
import { getUserProfile, getTopTracks, getTopArtists } from '../api/users'
import useAuthStore from '../store/authStore'
import TrackCard from '../components/music/TrackCard'
import ArtistCard from '../components/music/ArtistCard'

export default function Profile() {
  const { user } = useAuthStore()

  const { data: profile, isLoading } = useQuery({
    queryKey: ['users', user?.id, 'profile'],
    queryFn: () => getUserProfile(user.id).then((r) => r.data),
    enabled: !!user?.id,
  })

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="glass p-8 animate-pulse h-48" />
        <div className="glass p-6 animate-pulse h-64" />
      </div>
    )
  }

  const data = profile || {}

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header card */}
      <div className="glass p-6">
        <div className="flex items-center gap-4">
          {data.profile_photo_url ? (
            <img
              src={data.profile_photo_url}
              alt={data.display_name}
              className="w-20 h-20 rounded-full object-cover ring-2 ring-violet-500/40"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-violet-900/40 flex items-center justify-center text-2xl font-bold text-violet-300">
              {data.display_name?.[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold">{data.display_name}</h1>
            <p className="text-slate-400 text-sm">{user?.email_address}</p>
            {data.spotify_connected && (
              <span className="inline-flex items-center gap-1 mt-1 text-xs text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                Spotify connected
              </span>
            )}
          </div>
        </div>

        {/* Genres */}
        {data.favorite_genres?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-xs text-slate-400 mb-2">Your sound</p>
            <div className="flex flex-wrap gap-2">
              {data.favorite_genres.map((g) => (
                <span key={g} className="text-xs bg-violet-600/20 text-violet-300 px-2.5 py-1 rounded-full">
                  {g}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Anthem */}
      {data.anthem_track && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-1">Your Anthem</p>
          <div className="glass p-4 flex items-center gap-3">
            <Music2 size={18} className="text-violet-400 flex-shrink-0" />
            <TrackCard track={data.anthem_track} />
          </div>
        </div>
      )}

      {/* Top tracks */}
      {data.top_tracks?.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-1">Top Tracks</p>
          <div className="space-y-2">
            {data.top_tracks.map((t) => <TrackCard key={t.id} track={t} />)}
          </div>
        </div>
      )}

      {/* Top artists */}
      {data.top_artists?.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-1">Top Artists</p>
          <div className="space-y-2">
            {data.top_artists.map((a) => <ArtistCard key={a.id || a.name} artist={a} />)}
          </div>
        </div>
      )}

      {!data.spotify_connected && !data.top_tracks?.length && (
        <div className="glass p-8 text-center text-slate-400">
          <Music2 size={32} className="mx-auto mb-3 text-slate-600" />
          <p className="font-medium mb-1">No music data yet</p>
          <p className="text-sm">Connect Last.fm or add artists during onboarding to see your profile.</p>
        </div>
      )}
    </div>
  )
}

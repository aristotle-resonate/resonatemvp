import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPlus, Check, Music2, Users } from 'lucide-react'
import { getUserProfile } from '../api/users'
import { sendFriendRequest, getFriendships, createSharedPlaylist } from '../api/friendships'
import { createSharedPlaylist as makePlaylist } from '../api/playlists'
import CompatibilityRing from '../components/music/CompatibilityRing'
import TrackCard from '../components/music/TrackCard'
import ArtistCard from '../components/music/ArtistCard'
import useAuthStore from '../store/authStore'

export default function UserProfile() {
  const { id } = useParams()
  const { user: currentUser } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: profile, isLoading } = useQuery({
    queryKey: ['users', id, 'profile'],
    queryFn: () => getUserProfile(id).then((r) => r.data),
  })

  const { data: friendships } = useQuery({
    queryKey: ['friendships'],
    queryFn: () => getFriendships().then((r) => r.data),
  })

  const isFriend = friendships?.sent?.some(
    (f) => f.user.id === parseInt(id) && f.status === 'accepted'
  ) || friendships?.received?.some(
    (f) => f.user.id === parseInt(id) && f.status === 'accepted'
  )

  const pendingOrSent =
    friendships?.sent?.some((f) => f.user.id === parseInt(id)) ||
    friendships?.received?.some((f) => f.user.id === parseInt(id))

  const addFriend = useMutation({
    mutationFn: () => sendFriendRequest(parseInt(id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['friendships'] }),
  })

  const createPlaylist = useMutation({
    mutationFn: () => makePlaylist(id),
    onSuccess: (res) => {
      const url = res.data?.playlist?.spotify_url || res.data?.spotify?.external_urls?.spotify
      if (url) window.open(url, '_blank')
      queryClient.invalidateQueries({ queryKey: ['playlists'] })
    },
  })

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="glass p-8 animate-pulse h-64 mb-6" />
        <div className="glass p-6 animate-pulse h-48" />
      </div>
    )
  }

  if (!profile) return <div className="text-center py-20 text-slate-500">User not found</div>

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass p-6">
        <div className="flex items-start gap-4">
          {profile.profile_photo_url ? (
            <img
              src={profile.profile_photo_url}
              alt={profile.display_name}
              className="w-20 h-20 rounded-full object-cover ring-2 ring-violet-500/40"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-violet-900/40 flex items-center justify-center text-2xl font-bold text-violet-300">
              {profile.display_name?.[0]?.toUpperCase()}
            </div>
          )}

          <div className="flex-1">
            <h1 className="text-2xl font-bold">{profile.display_name}</h1>
            {profile.favorite_genres?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {profile.favorite_genres.map((g) => (
                  <span key={g} className="text-xs bg-violet-600/20 text-violet-300 px-2 py-0.5 rounded-full">
                    {g}
                  </span>
                ))}
              </div>
            )}
          </div>

          {profile.compatibility !== undefined && (
            <CompatibilityRing score={profile.compatibility} size={72} />
          )}
        </div>

        {/* Mutual artists */}
        {profile.mutual_artists?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-xs text-slate-400 mb-2">You both love</p>
            <div className="flex gap-2">
              {profile.mutual_artists.map((a) => (
                <div key={a.id || a.name} className="flex items-center gap-1.5 bg-violet-600/20 rounded-lg px-2.5 py-1.5">
                  {a.image_url && <img src={a.image_url} alt={a.name} className="w-5 h-5 rounded-full object-cover" />}
                  <span className="text-xs text-violet-200">{a.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-4">
          {!pendingOrSent ? (
            <button
              onClick={() => addFriend.mutate()}
              disabled={addFriend.isPending}
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <UserPlus size={15} /> Add friend
            </button>
          ) : isFriend ? (
            <span className="flex items-center gap-2 text-green-400 text-sm">
              <Check size={15} /> Friends
            </span>
          ) : (
            <span className="text-slate-400 text-sm">Request sent</span>
          )}

          {isFriend && (
            <button
              onClick={() => createPlaylist.mutate()}
              disabled={createPlaylist.isPending}
              className="flex items-center gap-2 border border-violet-500/40 hover:bg-violet-600/20 text-violet-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <Music2 size={15} /> Make playlist together
            </button>
          )}
        </div>
      </div>

      {/* Anthem */}
      {profile.anthem_track && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-1">Anthem</p>
          <TrackCard track={profile.anthem_track} />
        </div>
      )}

      {/* Top tracks */}
      {profile.top_tracks?.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-1">Top Tracks</p>
          <div className="space-y-2">
            {profile.top_tracks.map((t) => <TrackCard key={t.id} track={t} />)}
          </div>
        </div>
      )}

      {/* Top artists */}
      {profile.top_artists?.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-1">Top Artists</p>
          <div className="space-y-2">
            {profile.top_artists.map((a) => <ArtistCard key={a.id || a.name} artist={a} />)}
          </div>
        </div>
      )}
    </div>
  )
}

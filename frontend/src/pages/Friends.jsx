import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, X, Music2, UserX } from 'lucide-react'
import {
  getFriendships,
  getAcceptedFriends,
  acceptFriendship,
  rejectFriendship,
  removeFriend,
} from '../api/friendships'
import { createSharedPlaylist } from '../api/playlists'
import CompatibilityRing from '../components/music/CompatibilityRing'

export default function Friends() {
  const [tab, setTab] = useState('friends')
  const queryClient = useQueryClient()

  const { data: friendships, isLoading } = useQuery({
    queryKey: ['friendships'],
    queryFn: () => getFriendships().then((r) => r.data),
  })

  const { data: acceptedData } = useQuery({
    queryKey: ['friendships', 'accepted'],
    queryFn: () => getAcceptedFriends().then((r) => r.data),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['friendships'] })
  }

  const accept = useMutation({ mutationFn: acceptFriendship, onSuccess: invalidate })
  const reject = useMutation({ mutationFn: rejectFriendship, onSuccess: invalidate })
  const remove = useMutation({ mutationFn: removeFriend, onSuccess: invalidate })
  const makePlaylist = useMutation({
    mutationFn: createSharedPlaylist,
    onSuccess: (res) => {
      const url = res.data?.playlist?.spotify_url
      if (url) window.open(url, '_blank')
      queryClient.invalidateQueries({ queryKey: ['playlists'] })
    },
  })

  const pendingReceived = friendships?.received?.filter((f) => f.status === 'pending') || []
  const pendingSent = friendships?.sent?.filter((f) => f.status === 'pending') || []
  const friends = acceptedData?.friends || []
  const pendingCount = pendingReceived.length

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Friends</h1>
        <p className="text-slate-400">Your music connections</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 glass p-1 rounded-xl mb-6 w-fit">
        {[
          { key: 'friends', label: 'My Friends' },
          {
            key: 'requests',
            label: `Requests${pendingCount > 0 ? ` (${pendingCount})` : ''}`,
          },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === key ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Friends tab */}
      {tab === 'friends' && (
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass p-4 animate-pulse h-20" />
            ))
          ) : friends.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <p className="mb-2">No friends yet</p>
              <Link to="/" className="text-violet-400 hover:underline text-sm">
                Discover people to connect with
              </Link>
            </div>
          ) : (
            friends.map((friend) => (
              <div key={friend.id} className="glass p-4 flex items-center gap-4">
                {friend.profile_photo_url ? (
                  <img
                    src={friend.profile_photo_url}
                    alt={friend.display_name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-violet-900/40 flex items-center justify-center font-bold text-violet-300">
                    {friend.display_name?.[0]?.toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <Link to={`/users/${friend.id}`} className="font-semibold hover:text-violet-300 transition-colors">
                    {friend.display_name}
                  </Link>
                  <p className="text-xs text-slate-400">
                    {friend.compatibility !== undefined && `${Math.round(friend.compatibility)}% match`}
                  </p>
                </div>
                <CompatibilityRing score={friend.compatibility} size={44} />
                <button
                  onClick={() => makePlaylist.mutate(friend.id)}
                  disabled={makePlaylist.isPending}
                  className="p-2 text-slate-400 hover:text-violet-400 transition-colors"
                  title="Create shared playlist"
                >
                  <Music2 size={16} />
                </button>
                <button
                  onClick={() => {
                    const f = friendships?.sent?.find((f) => f.user.id === friend.id) ||
                              friendships?.received?.find((f) => f.user.id === friend.id)
                    if (f) remove.mutate(f.id)
                  }}
                  className="p-2 text-slate-500 hover:text-red-400 transition-colors"
                  title="Remove friend"
                >
                  <UserX size={16} />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Requests tab */}
      {tab === 'requests' && (
        <div className="space-y-6">
          {/* Received */}
          {pendingReceived.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-3 px-1">Incoming</p>
              <div className="space-y-3">
                {pendingReceived.map((f) => (
                  <div key={f.id} className="glass p-4 flex items-center gap-4">
                    {f.user.profile_photo_url ? (
                      <img src={f.user.profile_photo_url} alt={f.user.display_name} className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-violet-900/40 flex items-center justify-center font-bold text-sm text-violet-300">
                        {f.user.display_name?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1">
                      <Link to={`/users/${f.user.id}`} className="font-semibold hover:text-violet-300">
                        {f.user.display_name}
                      </Link>
                      {f.user.compatibility !== undefined && (
                        <p className="text-xs text-slate-400">{Math.round(f.user.compatibility)}% match</p>
                      )}
                    </div>
                    <button
                      onClick={() => accept.mutate(f.id)}
                      disabled={accept.isPending}
                      className="p-2 bg-green-600/20 hover:bg-green-600/40 text-green-400 rounded-lg transition-colors"
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={() => reject.mutate(f.id)}
                      disabled={reject.isPending}
                      className="p-2 bg-red-600/10 hover:bg-red-600/20 text-red-400 rounded-lg transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sent */}
          {pendingSent.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-3 px-1">Sent</p>
              <div className="space-y-3">
                {pendingSent.map((f) => (
                  <div key={f.id} className="glass p-4 flex items-center gap-4">
                    {f.user.profile_photo_url ? (
                      <img src={f.user.profile_photo_url} alt={f.user.display_name} className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-violet-900/40 flex items-center justify-center font-bold text-sm text-violet-300">
                        {f.user.display_name?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-semibold">{f.user.display_name}</p>
                      <p className="text-xs text-slate-400">Pending…</p>
                    </div>
                    <button
                      onClick={() => remove.mutate(f.id)}
                      className="text-xs text-slate-500 hover:text-red-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pendingReceived.length === 0 && pendingSent.length === 0 && (
            <div className="text-center py-16 text-slate-500">No pending requests</div>
          )}
        </div>
      )}
    </div>
  )
}

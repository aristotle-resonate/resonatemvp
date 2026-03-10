import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Search, UserPlus, Check, Loader2 } from 'lucide-react'
import { discoverUsers, searchUsers } from '../api/users'
import { sendFriendRequest, getFriendships } from '../api/friendships'
import CompatibilityRing from '../components/music/CompatibilityRing'

export default function Home() {
  const [query, setQuery] = useState('')
  const queryClient = useQueryClient()

  const { data: discovered = [], isLoading } = useQuery({
    queryKey: ['users', 'discover'],
    queryFn: () => discoverUsers().then((r) => r.data),
  })

  const { data: searchResults = [], isFetching: searching } = useQuery({
    queryKey: ['users', 'search', query],
    queryFn: () => searchUsers(query).then((r) => r.data),
    enabled: query.length >= 2,
  })

  const { data: friendships } = useQuery({
    queryKey: ['friendships'],
    queryFn: () => getFriendships().then((r) => r.data),
  })

  const sentIds = new Set([
    ...(friendships?.sent?.map((f) => f.user.id) || []),
    ...(friendships?.received?.map((f) => f.user.id) || []),
  ])

  const addFriend = useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['friendships'] }),
  })

  const users = query.length >= 2 ? searchResults : discovered

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Discover</h1>
        <p className="text-slate-400">People who match your music taste</p>
      </div>

      {/* Search */}
      <div className="relative mb-8 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for people…"
          className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500 transition-colors"
        />
        {searching && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass p-5 animate-pulse h-40" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          {query.length >= 2 ? 'No users found' : 'No users to discover yet'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((user) => {
            const alreadySent = sentIds.has(user.id)
            return (
              <div key={user.id} className="glass p-5 flex flex-col gap-4 hover:bg-white/[0.08] transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {user.profile_photo_url ? (
                      <img
                        src={user.profile_photo_url}
                        alt={user.display_name}
                        className="w-12 h-12 rounded-full object-cover ring-2 ring-violet-500/30"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-violet-900/40 flex items-center justify-center font-bold text-violet-300">
                        {user.display_name?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-white">{user.display_name}</p>
                      {user.favorite_genres?.length > 0 && (
                        <p className="text-xs text-slate-400 truncate max-w-[140px]">
                          {user.favorite_genres.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <CompatibilityRing score={user.compatibility} size={52} />
                </div>

                {user.mutual_artists?.length > 0 && (
                  <p className="text-xs text-violet-300">
                    Both love {user.mutual_artists.slice(0, 2).map((a) => a.name || a).join(', ')}
                  </p>
                )}

                <div className="flex gap-2 mt-auto">
                  <Link
                    to={`/users/${user.id}`}
                    className="flex-1 text-center text-sm py-2 rounded-lg border border-white/10 hover:bg-white/5 transition-colors"
                  >
                    View profile
                  </Link>
                  <button
                    onClick={() => addFriend.mutate(user.id)}
                    disabled={alreadySent || addFriend.isPending}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      alreadySent
                        ? 'bg-green-600/20 text-green-400 cursor-default'
                        : 'bg-violet-600 hover:bg-violet-500 text-white'
                    }`}
                  >
                    {alreadySent ? <Check size={14} /> : <UserPlus size={14} />}
                    {alreadySent ? 'Sent' : 'Add'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

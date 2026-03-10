import { useQuery } from '@tanstack/react-query'
import { Radio } from 'lucide-react'
import { getMusicRecommendations } from '../api/users'
import TrackCard from '../components/music/TrackCard'

export default function Recommendations() {
  const { data: tracks = [], isLoading, error } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => getMusicRecommendations().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  })

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Music for you</h1>
        <p className="text-slate-400">Discovered through your network and taste</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="glass p-3 h-16 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-20 text-slate-500">
          <Radio size={32} className="mx-auto mb-3 text-slate-600" />
          <p>Could not load recommendations. Make sure you have music taste set up.</p>
        </div>
      ) : tracks.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <Radio size={32} className="mx-auto mb-3 text-slate-600" />
          <p className="mb-1">No recommendations yet</p>
          <p className="text-sm">Add friends or set up your music taste to get personalized tracks.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {tracks.map((track, i) => (
            <TrackCard
              key={track.id || i}
              track={track}
              caption={track.source_friend ? `${track.source_friend} listens to this` : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}

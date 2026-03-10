import client from './client'

export const getUser = (id) => client.get(`/api/v1/users/${id}`)
export const getUserProfile = (id) => client.get(`/api/v1/users/${id}/profile`)
export const getTopTracks = (id) => client.get(`/api/v1/users/${id}/top_tracks`)
export const getTopArtists = (id) => client.get(`/api/v1/users/${id}/top_artists`)
export const getCompatibility = (id) => client.get(`/api/v1/users/${id}/compatibility`)
export const discoverUsers = () => client.get('/api/v1/users/discover')
export const searchUsers = (query) => client.get('/api/v1/users', { params: { query } })
export const getMusicRecommendations = () => client.get('/api/v1/users/music_recommendations')

export const connectLastFm = (username) =>
  client.post('/api/v1/users/connect_lastfm', { username })

export const saveMusicTaste = (id, { artists, tracks }) =>
  client.post(`/api/v1/users/${id}/music_taste`, { artists, tracks })

export const searchCatalog = (q, type = 'artist') =>
  client.get('/api/v1/search', { params: { q, type } })

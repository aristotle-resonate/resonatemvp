import client from './client'

export const getPlaylists = () => client.get('/api/v1/playlists')
export const getPlaylist = (id) => client.get(`/api/v1/playlists/${id}`)
export const createSharedPlaylist = (userId) =>
  client.post(`/api/v1/playlists/shared/${userId}`)

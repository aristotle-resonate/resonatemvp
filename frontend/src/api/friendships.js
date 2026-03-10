import client from './client'

export const getFriendships = () => client.get('/api/v1/friendships')
export const getAcceptedFriends = () => client.get('/api/v1/friendships/accepted')
export const getPendingCount = () => client.get('/api/v1/friendships/pending_count')
export const sendFriendRequest = (friendId) =>
  client.post('/api/v1/friendships', { friend_id: friendId })
export const acceptFriendship = (id) => client.patch(`/api/v1/friendships/${id}/accept`)
export const rejectFriendship = (id) => client.patch(`/api/v1/friendships/${id}/reject`)
export const removeFriend = (id) => client.delete(`/api/v1/friendships/${id}`)

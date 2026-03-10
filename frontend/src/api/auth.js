import client from './client'

export const login = (email, password) =>
  client.post('/session', { email_address: email, password })

export const signup = (email, password) =>
  client.post('/api/v1/users', { user: { email: email, password } })

export const logout = () => client.delete('/session')

export const getCurrentUser = () =>
  client.get('/api/v1/users/current_with_role')

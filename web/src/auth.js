import { useQuery } from '@tanstack/react-query'
import { api } from './api.js'

export const useUser = () => useQuery({ queryKey: ['me'], queryFn: () => api('/auth/me') })

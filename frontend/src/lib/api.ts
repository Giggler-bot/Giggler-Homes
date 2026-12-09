import axios from 'axios'
import { useAuthStore } from '../stores/auth.store'

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 15000, // 15 seconds
})

api.interceptors.request.use((config) => {
    const accessToken = useAuthStore.getState().accessToken

    if(accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`
    }

    return config
})
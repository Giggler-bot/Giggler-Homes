import { api } from "../../lib/api"

import type {
    ApiResponse,
    LoginCredentials,
    LoginResponse,
    RegisterCredentials,
    RegisterResponse,
} from './auth.types'

export const authApi = {
    register: async (credentials: RegisterCredentials) => {
        const { data } = await api.post<ApiResponse<RegisterResponse>>(
            '/auth/register',
            credentials
        )

        return data
    },

    login: async (credentials: LoginCredentials) => {
        const { data } = await api.post<ApiResponse<LoginResponse>>(
            '/auth/login',
            credentials,
        )

        return data
    },
}
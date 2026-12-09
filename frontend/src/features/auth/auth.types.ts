
export interface AuthUser {
    id: string,
    email: string,
    password: string,
    role: string,
    firstName?: string,
    lastName?: string,
    phone?: string,
}

export interface ApiResponse<T> {
    success: boolean
    message: string
    data: T
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export interface RegisterResponse {
  user: AuthUser
}
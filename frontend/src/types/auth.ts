export interface User {
  id: string
  email: string
  username: string
  created_at: string
}

export interface UserProfile {
  id: string
  email: string
  username: string
  name: string | null
  phone: string | null
  address: string | null
  created_at: string
}

export interface LoginResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface RegisterRequest {
  email: string
  username: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface ChangePasswordRequest {
  current_password: string
  new_password: string
}

export interface UpdateProfileRequest {
  name?: string
  phone?: string
  address?: string
}

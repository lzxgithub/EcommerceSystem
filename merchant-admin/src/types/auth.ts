export interface Merchant {
  id: string
  email: string
  shop_name: string
  created_at: string
}

export interface MerchantProfile {
  id: string
  email: string
  shop_name: string
  contact_name: string | null
  contact_phone: string | null
  contact_address: string | null
  created_at: string
}

export interface MerchantRegisterRequest {
  email: string
  shop_name: string
  password: string
}

export interface MerchantLoginRequest {
  email: string
  password: string
}

export interface MerchantTokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface UpdateMerchantProfileRequest {
  shop_name?: string
  contact_name?: string
  contact_phone?: string
  contact_address?: string
}

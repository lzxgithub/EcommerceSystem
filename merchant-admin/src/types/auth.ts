export interface Merchant {
  id: string
  email: string
  shop_name: string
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

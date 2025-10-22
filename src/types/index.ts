export interface User {
  id: string
  email: string
  name: string
  cpf: string
  createdAt: Date
}

export interface Product {
  id: string
  name: string
  description: string
  price: number
  image: string
  stock: number
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface Cart {
  items: CartItem[]
  total: number
}

export type PaymentMethod = 'pix' | 'credit_card' | 'boleto'

export type OrderStatus = 'pending' | 'processing' | 'paid' | 'failed' | 'expired'

export interface PixPayment {
  method: 'pix'
  qrCode: string
  qrCodeText: string
  expiresAt: Date
}

export interface CreditCardPayment {
  method: 'credit_card'
  cardNumber: string
  cardHolder: string
  expiryDate: string
  cvv: string
}

export interface BoletoPayment {
  method: 'boleto'
  barcode: string
  pdf: string
  expiresAt: Date
}

export type PaymentData = PixPayment | CreditCardPayment | BoletoPayment

export interface Order {
  id: string
  userId: string
  items: CartItem[]
  total: number
  paymentMethod: PaymentMethod
  paymentData: PaymentData
  status: OrderStatus
  createdAt: Date
  updatedAt: Date
}

export interface CheckoutData {
  name: string
  email: string
  cpf: string
}

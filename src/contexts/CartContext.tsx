'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Cart, CartItem, Product } from '@/types'

interface CartContextType {
  cart: Cart
  addToCart: (product: Product, quantity?: number) => void
  removeFromCart: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

const CART_KEY = 'payment_system_cart'

function calculateTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>({ items: [], total: 0 })

  useEffect(() => {
    const savedCart = localStorage.getItem(CART_KEY)
    if (savedCart) {
      try {
        const items = JSON.parse(savedCart)
        setCart({ items, total: calculateTotal(items) })
      } catch {
        setCart({ items: [], total: 0 })
      }
    }
  }, [])

  useEffect(() => {
    if (cart.items.length > 0) {
      localStorage.setItem(CART_KEY, JSON.stringify(cart.items))
    } else {
      localStorage.removeItem(CART_KEY)
    }
  }, [cart])

  const addToCart = (product: Product, quantity: number = 1) => {
    setCart(prev => {
      const existingItem = prev.items.find(item => item.product.id === product.id)

      let newItems: CartItem[]

      if (existingItem) {
        newItems = prev.items.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      } else {
        newItems = [...prev.items, { product, quantity }]
      }

      return { items: newItems, total: calculateTotal(newItems) }
    })
  }

  const removeFromCart = (productId: string) => {
    setCart(prev => {
      const newItems = prev.items.filter(item => item.product.id !== productId)
      return { items: newItems, total: calculateTotal(newItems) }
    })
  }

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId)
      return
    }

    setCart(prev => {
      const newItems = prev.items.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      )
      return { items: newItems, total: calculateTotal(newItems) }
    })
  }

  const clearCart = () => {
    setCart({ items: [], total: 0 })
  }

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

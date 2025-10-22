'use client'

import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { Button } from '@/components/ui/button'
import { ShoppingCart, LogOut, User } from 'lucide-react'
import { useRouter } from 'next/navigation'

export function Header() {
  const { user, logout } = useAuth()
  const { cart } = useCart()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push('/auth')
  }

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <header className="border-b border-zinc-200 bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/products" className="text-xl font-bold">
          Payment System
        </Link>

        {user && (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm text-zinc-600">
              <User className="h-4 w-4" />
              <span>{user.name}</span>
            </div>

            <Link href="/cart" className="relative">
              <Button variant="outline" size="icon" aria-label={`Carrinho com ${itemCount} itens`}>
                <ShoppingCart className="h-5 w-5" />
                {itemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-zinc-900 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
              </Button>
            </Link>

            <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Sair">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}

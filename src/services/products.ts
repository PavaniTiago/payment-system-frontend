import { Product } from '@/types'

const PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Notebook Gamer',
    description: 'Notebook de alta performance para jogos e trabalho',
    price: 4599.90,
    image: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=400&h=300&fit=crop',
    stock: 15
  },
  {
    id: '2',
    name: 'Smartphone Premium',
    description: 'Smartphone com câmera profissional e 5G',
    price: 3299.00,
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=300&fit=crop',
    stock: 25
  },
  {
    id: '3',
    name: 'Fone Bluetooth',
    description: 'Fone de ouvido com cancelamento de ruído',
    price: 599.90,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop',
    stock: 50
  },
  {
    id: '4',
    name: 'Smart Watch',
    description: 'Relógio inteligente com monitor cardíaco',
    price: 899.00,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=300&fit=crop',
    stock: 30
  },
  {
    id: '5',
    name: 'Tablet Pro',
    description: 'Tablet profissional com caneta stylus',
    price: 2499.00,
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=300&fit=crop',
    stock: 20
  },
  {
    id: '6',
    name: 'Câmera DSLR',
    description: 'Câmera profissional com lente 18-55mm',
    price: 3799.00,
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&h=300&fit=crop',
    stock: 10
  }
]

export const productsService = {
  async getAll(): Promise<Product[]> {
    await new Promise(resolve => setTimeout(resolve, 600))
    return PRODUCTS
  },

  async getById(id: string): Promise<Product | null> {
    await new Promise(resolve => setTimeout(resolve, 300))
    return PRODUCTS.find(p => p.id === id) || null
  }
}

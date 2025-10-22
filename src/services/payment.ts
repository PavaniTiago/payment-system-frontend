import { Order, PaymentMethod, PaymentData, CartItem, OrderStatus } from '@/types'

const ORDERS_KEY = 'payment_system_orders'

function generatePixQRCode(): string {
  return `00020126580014br.gov.bcb.pix0136${crypto.randomUUID()}520400005303986540510.005802BR5913LOJA VIRTUAL6009SAO PAULO62070503***6304${Math.random().toString(36).substring(2, 6).toUpperCase()}`
}

function generateBoletoBarcode(): string {
  const randomDigits = () => Math.floor(Math.random() * 10)
  return `23791${Array.from({length: 39}, randomDigits).join('')}`
}

export const paymentService = {
  async createPixPayment(total: number): Promise<PaymentData> {
    await new Promise(resolve => setTimeout(resolve, 800))

    const qrCodeText = generatePixQRCode()

    return {
      method: 'pix',
      qrCode: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrCodeText)}`,
      qrCodeText,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000)
    }
  },

  async processCreditCardPayment(
    cardNumber: string,
    cardHolder: string,
    expiryDate: string,
    cvv: string
  ): Promise<PaymentData> {
    await new Promise(resolve => setTimeout(resolve, 1500))

    const lastDigit = parseInt(cardNumber.slice(-1))
    if (lastDigit % 3 === 0) {
      throw new Error('Cartão recusado pela operadora')
    }

    return {
      method: 'credit_card',
      cardNumber: cardNumber.slice(-4),
      cardHolder,
      expiryDate,
      cvv
    }
  },

  async createBoletoPayment(total: number): Promise<PaymentData> {
    await new Promise(resolve => setTimeout(resolve, 1000))

    return {
      method: 'boleto',
      barcode: generateBoletoBarcode(),
      pdf: `data:application/pdf;base64,JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXMKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSCiAgL1Jlc291cmNlcyA8PAogICAgL0ZvbnQgPDwKICAgICAgL0YxIDQgMCBSIAogICAgPj4KICA+PgogIC9Db250ZW50cyA1IDAgUgo+PgplbmRvYmoKCjQgMCBvYmoKPDwKICAvVHlwZSAvRm9udAogIC9TdWJ0eXBlIC9UeXBlMQogIC9CYXNlRm9udCAvVGltZXMtUm9tYW4KPj4KZW5kb2JqCgo1IDAgb2JqICAlIHBhZ2UgY29udGVudAo8PAogIC9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCjcwIDUwIFRECi9GMSAxMiBUZgooQm9sZXRvIEJhbmNhcmlvKSBUagpFVAplbmRzdHJlYW0KZW5kb2JqCgp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTAgMDAwMDAgbiAKMDAwMDAwMDA3OSAwMDAwMCBuIAowMDAwMDAwMTczIDAwMDAwIG4gCjAwMDAwMDAzMDEgMDAwMDAgbiAKMDAwMDAwMDM4MCAwMDAwMCBuIAp0cmFpbGVyCjw8CiAgL1NpemUgNgogIC9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgo0OTIKJSVFT0YK`,
      expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    }
  },

  async createOrder(
    userId: string,
    items: CartItem[],
    total: number,
    paymentMethod: PaymentMethod,
    paymentData: PaymentData
  ): Promise<Order> {
    await new Promise(resolve => setTimeout(resolve, 500))

    const order: Order = {
      id: crypto.randomUUID(),
      userId,
      items,
      total,
      paymentMethod,
      paymentData,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const orders = this.getOrders()
    orders.push(order)
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))

    this.simulateOrderStatusUpdate(order.id, paymentMethod)

    return order
  },

  async getOrder(orderId: string): Promise<Order | null> {
    await new Promise(resolve => setTimeout(resolve, 300))

    const orders = this.getOrders()
    const order = orders.find(o => o.id === orderId)

    if (!order) return null

    return {
      ...order,
      createdAt: new Date(order.createdAt),
      updatedAt: new Date(order.updatedAt),
      paymentData: order.paymentData.method === 'pix'
        ? { ...order.paymentData, expiresAt: new Date(order.paymentData.expiresAt) }
        : order.paymentData.method === 'boleto'
        ? { ...order.paymentData, expiresAt: new Date(order.paymentData.expiresAt) }
        : order.paymentData
    }
  },

  private getOrders(): Order[] {
    const orders = localStorage.getItem(ORDERS_KEY)
    if (!orders) return []

    try {
      const parsed = JSON.parse(orders)
      return parsed.map((order: any) => ({
        ...order,
        createdAt: new Date(order.createdAt),
        updatedAt: new Date(order.updatedAt)
      }))
    } catch {
      return []
    }
  },

  private updateOrderStatus(orderId: string, status: OrderStatus): void {
    const orders = this.getOrders()
    const order = orders.find(o => o.id === orderId)

    if (order) {
      order.status = status
      order.updatedAt = new Date()
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
    }
  },

  private simulateOrderStatusUpdate(orderId: string, paymentMethod: PaymentMethod): void {
    const getRandomOutcome = () => {
      const rand = Math.random()
      if (rand < 0.7) return 'paid'
      if (rand < 0.85) return 'failed'
      return 'expired'
    }

    setTimeout(() => {
      this.updateOrderStatus(orderId, 'processing')
    }, 2000)

    const timeToComplete = paymentMethod === 'pix'
      ? Math.random() * 8000 + 5000
      : paymentMethod === 'credit_card'
      ? Math.random() * 4000 + 3000
      : Math.random() * 10000 + 7000

    setTimeout(() => {
      const outcome = getRandomOutcome()
      this.updateOrderStatus(orderId, outcome as OrderStatus)
    }, timeToComplete)
  },

  subscribeToOrderStatus(orderId: string, callback: (order: Order | null) => void): () => void {
    const interval = setInterval(async () => {
      const order = await this.getOrder(orderId)
      callback(order)
    }, 1000)

    return () => clearInterval(interval)
  }
}

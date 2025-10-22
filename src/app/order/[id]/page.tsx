'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { paymentService } from '@/services/payment'
import { Order, OrderStatus } from '@/types'
import { Header } from '@/components/Header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { formatCurrency } from '@/lib/utils'
import { Loader2, CheckCircle2, XCircle, Clock, Copy, Download } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Image from 'next/image'
import Link from 'next/link'

const STATUS_CONFIG = {
  pending: {
    icon: Clock,
    title: 'Pedido Criado',
    description: 'Aguardando processamento',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
  },
  processing: {
    icon: Loader2,
    title: 'Processando Pagamento',
    description: 'Seu pagamento está sendo processado',
    color: 'text-yellow-600',
    bg: 'bg-yellow-50',
    animate: true,
  },
  paid: {
    icon: CheckCircle2,
    title: 'Pagamento Confirmado',
    description: 'Seu pedido foi confirmado com sucesso!',
    color: 'text-green-600',
    bg: 'bg-green-50',
  },
  failed: {
    icon: XCircle,
    title: 'Pagamento Falhou',
    description: 'Não foi possível processar seu pagamento',
    color: 'text-red-600',
    bg: 'bg-red-50',
  },
  expired: {
    icon: XCircle,
    title: 'Pagamento Expirado',
    description: 'O prazo para pagamento expirou',
    color: 'text-red-600',
    bg: 'bg-red-50',
  },
}

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    if (!user) {
      router.push('/auth')
      return
    }

    const loadOrder = async () => {
      const orderData = await paymentService.getOrder(id)
      if (!orderData) {
        router.push('/products')
        return
      }
      setOrder(orderData)
      setLoading(false)
    }

    loadOrder()

    const unsubscribe = paymentService.subscribeToOrderStatus(id, (updatedOrder) => {
      if (updatedOrder) {
        setOrder(updatedOrder)
      }
    })

    return unsubscribe
  }, [id, user, router])

  const handleCopyPix = () => {
    if (order?.paymentData.method === 'pix') {
      navigator.clipboard.writeText(order.paymentData.qrCodeText)
      toast({
        title: 'Código copiado!',
        description: 'O código Pix foi copiado para a área de transferência.',
      })
    }
  }

  const handleDownloadBoleto = () => {
    if (order?.paymentData.method === 'boleto') {
      const link = document.createElement('a')
      link.href = order.paymentData.pdf
      link.download = `boleto-${order.id}.pdf`
      link.click()
      toast({
        title: 'Download iniciado',
        description: 'O boleto está sendo baixado.',
      })
    }
  }

  const handleCopyBarcode = () => {
    if (order?.paymentData.method === 'boleto') {
      navigator.clipboard.writeText(order.paymentData.barcode)
      toast({
        title: 'Código de barras copiado!',
        description: 'O código foi copiado para a área de transferência.',
      })
    }
  }

  const handleRetry = () => {
    if (order) {
      const itemsInCart = JSON.parse(localStorage.getItem('payment_system_cart') || '[]')

      order.items.forEach(item => {
        const existingItem = itemsInCart.find((i: any) => i.product.id === item.product.id)
        if (!existingItem) {
          itemsInCart.push(item)
        }
      })

      localStorage.setItem('payment_system_cart', JSON.stringify(itemsInCart))
    }

    router.push('/checkout')
  }

  const handleNewOrder = () => {
    router.push('/products')
  }

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-zinc-900" />
        </div>
      </>
    )
  }

  if (!order) return null

  const statusConfig = STATUS_CONFIG[order.status]
  const StatusIcon = statusConfig.icon
  const isFinalStatus = ['paid', 'failed', 'expired'].includes(order.status)
  const canRetry = ['failed', 'expired'].includes(order.status)

  return (
    <>
      <Header />
      <main className="min-h-screen bg-zinc-50">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <Card className={`mb-6 ${statusConfig.bg} border-2 ${statusConfig.color.replace('text-', 'border-')}`}>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <StatusIcon
                  className={`h-16 w-16 ${statusConfig.color} mb-4 ${
                    statusConfig.animate ? 'animate-spin' : ''
                  }`}
                />
                <h1 className={`text-2xl font-bold mb-2 ${statusConfig.color}`}>
                  {statusConfig.title}
                </h1>
                <p className="text-zinc-600 text-lg">{statusConfig.description}</p>
                {!isFinalStatus && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-zinc-500">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-current rounded-full animate-pulse"></div>
                      <div className="w-2 h-2 bg-current rounded-full animate-pulse delay-75"></div>
                      <div className="w-2 h-2 bg-current rounded-full animate-pulse delay-150"></div>
                    </div>
                    <span>Aguardando confirmação do pagamento</span>
                  </div>
                )}
                {isFinalStatus && (
                  <div className="mt-4 text-sm text-zinc-600">
                    {new Date(order.updatedAt).toLocaleString('pt-BR')}
                  </div>
                )}
              </div>

              {!isFinalStatus && (
                <div className="mt-6 pt-6 border-t border-current/20">
                  <div className="flex justify-between items-center max-w-md mx-auto">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${order.status === 'pending' || order.status === 'processing' ? 'bg-green-600' : 'bg-zinc-300'}`}>
                        <CheckCircle2 className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-xs mt-1">Criado</span>
                    </div>
                    <div className={`flex-1 h-1 mx-2 ${order.status === 'processing' ? 'bg-yellow-600' : 'bg-zinc-300'}`}></div>
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${order.status === 'processing' ? 'bg-yellow-600' : 'bg-zinc-300'}`}>
                        {order.status === 'processing' ? (
                          <Loader2 className="w-5 h-5 text-white animate-spin" />
                        ) : (
                          <Clock className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <span className="text-xs mt-1">Processando</span>
                    </div>
                    <div className={`flex-1 h-1 mx-2 bg-zinc-300`}></div>
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-zinc-300">
                        <CheckCircle2 className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-xs mt-1">Confirmado</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Detalhes do Pedido</CardTitle>
                <CardDescription>Pedido #{order.id.slice(0, 8)}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div key={item.product.id} className="flex gap-3">
                      <div className="relative w-16 h-16 bg-zinc-100 rounded overflow-hidden flex-shrink-0">
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{item.product.name}</p>
                        <p className="text-sm text-zinc-600">Quantidade: {item.quantity}</p>
                        <p className="text-sm font-medium">
                          {formatCurrency(item.product.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(order.total)}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pagamento</CardTitle>
                <CardDescription>
                  {order.paymentMethod === 'pix' && 'Pix'}
                  {order.paymentMethod === 'credit_card' && 'Cartão de Crédito'}
                  {order.paymentMethod === 'boleto' && 'Boleto Bancário'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {order.paymentData.method === 'pix' && !isFinalStatus && (
                  <>
                    <div className="flex justify-center p-4 bg-white rounded-lg border-2 border-dashed border-zinc-200">
                      <Image
                        src={order.paymentData.qrCode}
                        alt="QR Code Pix"
                        width={200}
                        height={200}
                      />
                    </div>
                    <Button onClick={handleCopyPix} variant="outline" className="w-full">
                      <Copy className="h-4 w-4" />
                      Copiar código Pix
                    </Button>
                    <p className="text-xs text-zinc-500 text-center">
                      Válido até {new Date(order.paymentData.expiresAt).toLocaleString('pt-BR')}
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-sm text-blue-800">
                        📱 Escaneie o QR Code ou copie o código Pix para pagar. O status será atualizado automaticamente.
                      </p>
                    </div>
                  </>
                )}

                {order.paymentData.method === 'pix' && order.status === 'paid' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                    <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-2" />
                    <p className="text-green-800 font-medium">Pagamento Pix confirmado!</p>
                  </div>
                )}

                {order.paymentData.method === 'pix' && (order.status === 'failed' || order.status === 'expired') && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                    <XCircle className="h-12 w-12 text-red-600 mx-auto mb-2" />
                    <p className="text-red-800 font-medium">
                      {order.status === 'expired' ? 'Pagamento Pix expirado' : 'Pagamento não confirmado'}
                    </p>
                  </div>
                )}

                {order.paymentData.method === 'credit_card' && (
                  <div className={`rounded-lg p-4 text-center ${
                    order.status === 'processing' ? 'bg-yellow-50 border border-yellow-200' :
                    order.status === 'paid' ? 'bg-green-50 border border-green-200' :
                    'bg-red-50 border border-red-200'
                  }`}>
                    {order.status === 'processing' && (
                      <>
                        <Loader2 className="h-12 w-12 text-yellow-600 mx-auto mb-2 animate-spin" />
                        <p className="text-yellow-800 font-medium">Processando pagamento no cartão...</p>
                        <p className="text-sm text-yellow-700 mt-1">Aguarde a confirmação da operadora</p>
                      </>
                    )}
                    {order.status === 'paid' && (
                      <>
                        <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-2" />
                        <p className="text-green-800 font-medium">Pagamento aprovado!</p>
                        <p className="text-sm text-green-700 mt-1">Seu pedido está confirmado</p>
                      </>
                    )}
                    {order.status === 'failed' && (
                      <>
                        <XCircle className="h-12 w-12 text-red-600 mx-auto mb-2" />
                        <p className="text-red-800 font-medium">Pagamento recusado</p>
                        <p className="text-sm text-red-700 mt-1">Verifique os dados do cartão ou tente outro método</p>
                      </>
                    )}
                  </div>
                )}

                {order.paymentData.method === 'boleto' && !isFinalStatus && (
                  <>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Código de barras:</p>
                      <div className="p-2 bg-zinc-100 rounded text-xs font-mono break-all">
                        {order.paymentData.barcode}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Button onClick={handleDownloadBoleto} variant="outline" className="w-full">
                        <Download className="h-4 w-4" />
                        Baixar boleto PDF
                      </Button>
                      <Button onClick={handleCopyBarcode} variant="outline" className="w-full">
                        <Copy className="h-4 w-4" />
                        Copiar código de barras
                      </Button>
                    </div>
                    <p className="text-xs text-zinc-500 text-center">
                      Válido até {new Date(order.paymentData.expiresAt).toLocaleString('pt-BR')}
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-sm text-blue-800">
                        🏦 Pague o boleto em qualquer banco ou app. O status será atualizado após a compensação.
                      </p>
                    </div>
                  </>
                )}

                {order.paymentData.method === 'boleto' && order.status === 'paid' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                    <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-2" />
                    <p className="text-green-800 font-medium">Boleto compensado!</p>
                  </div>
                )}

                {order.paymentData.method === 'boleto' && (order.status === 'failed' || order.status === 'expired') && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                    <XCircle className="h-12 w-12 text-red-600 mx-auto mb-2" />
                    <p className="text-red-800 font-medium">
                      {order.status === 'expired' ? 'Boleto vencido' : 'Pagamento não identificado'}
                    </p>
                  </div>
                )}

                <Separator />

                {order.status === 'paid' && (
                  <div className="space-y-2">
                    <Button onClick={handleNewOrder} className="w-full">
                      Fazer novo pedido
                    </Button>
                  </div>
                )}

                {canRetry && (
                  <div className="space-y-2">
                    <Button onClick={handleRetry} className="w-full">
                      Tentar outro método de pagamento
                    </Button>
                    <Button onClick={handleNewOrder} variant="outline" className="w-full">
                      Voltar às compras
                    </Button>
                  </div>
                )}

                {(order.status === 'pending' || order.status === 'processing') && (
                  <div className="text-center">
                    <p className="text-sm text-zinc-500">
                      Esta página será atualizada automaticamente
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  )
}

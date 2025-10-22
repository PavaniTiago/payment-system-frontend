'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { Header } from '@/components/Header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/components/ui/use-toast'
import { formatCurrency, formatCPF, formatCardNumber, formatCardExpiry, formatCVV } from '@/lib/utils'
import { paymentService } from '@/services/payment'
import { PaymentMethod, PaymentData } from '@/types'
import { Loader2, CreditCard, QrCode, FileText, Check, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

type Step = 'info' | 'payment' | 'review'

export default function CheckoutPage() {
  const { user } = useAuth()
  const { cart, clearCart } = useCart()
  const router = useRouter()
  const { toast } = useToast()

  const [step, setStep] = useState<Step>('info')
  const [loading, setLoading] = useState(false)

  const [customerData, setCustomerData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    cpf: user?.cpf || '',
  })

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix')
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null)

  const [cardData, setCardData] = useState({
    number: '',
    holder: '',
    expiry: '',
    cvv: '',
  })

  useEffect(() => {
    if (!user) {
      router.push('/auth')
      return
    }

    if (cart.items.length === 0) {
      const hasJustCleared = sessionStorage.getItem('checkout_in_progress')
      if (!hasJustCleared) {
        router.push('/products')
      }
    }
  }, [user, cart.items.length, router])

  if (!user) return null
  if (cart.items.length === 0) return null

  const handleInfoSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setStep('payment')
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      let payment: PaymentData

      if (paymentMethod === 'pix') {
        payment = await paymentService.createPixPayment(cart.total)
      } else if (paymentMethod === 'credit_card') {
        payment = await paymentService.processCreditCardPayment(
          cardData.number.replace(/\s/g, ''),
          cardData.holder,
          cardData.expiry,
          cardData.cvv
        )
      } else {
        payment = await paymentService.createBoletoPayment(cart.total)
      }

      setPaymentData(payment)
      setStep('review')
    } catch (error) {
      toast({
        title: 'Erro no pagamento',
        description: error instanceof Error ? error.message : 'Ocorreu um erro',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmOrder = async () => {
    if (!paymentData) {
      toast({
        title: 'Erro',
        description: 'Dados de pagamento não encontrados',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)
    sessionStorage.setItem('checkout_in_progress', 'true')

    try {
      const order = await paymentService.createOrder(
        user.id,
        cart.items,
        cart.total,
        paymentMethod,
        paymentData
      )

      if (!order || !order.id) {
        throw new Error('Pedido não foi criado corretamente')
      }

      clearCart()
      sessionStorage.removeItem('checkout_in_progress')

      setTimeout(() => {
        router.push(`/order/${order.id}`)
      }, 100)
    } catch (error) {
      sessionStorage.removeItem('checkout_in_progress')
      toast({
        title: 'Erro ao criar pedido',
        description: error instanceof Error ? error.message : 'Ocorreu um erro ao processar o pedido',
        variant: 'destructive',
      })
      setLoading(false)
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-zinc-50">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Checkout</h1>
            <div className="flex items-center gap-2 text-sm text-zinc-600">
              <span className={step === 'info' ? 'text-zinc-900 font-medium' : ''}>
                1. Dados
              </span>
              <span>→</span>
              <span className={step === 'payment' ? 'text-zinc-900 font-medium' : ''}>
                2. Pagamento
              </span>
              <span>→</span>
              <span className={step === 'review' ? 'text-zinc-900 font-medium' : ''}>
                3. Revisão
              </span>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              {step === 'info' && (
                <Card>
                  <CardHeader>
                    <CardTitle>Dados do Comprador</CardTitle>
                    <CardDescription>Confirme seus dados para continuar</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleInfoSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Nome completo</Label>
                        <Input
                          id="name"
                          value={customerData.name}
                          onChange={(e) => setCustomerData({ ...customerData, name: e.target.value })}
                          required
                          autoComplete="name"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={customerData.email}
                          onChange={(e) => setCustomerData({ ...customerData, email: e.target.value })}
                          required
                          autoComplete="email"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cpf">CPF</Label>
                        <Input
                          id="cpf"
                          value={formatCPF(customerData.cpf)}
                          onChange={(e) => setCustomerData({ ...customerData, cpf: e.target.value })}
                          required
                          autoComplete="off"
                          maxLength={14}
                        />
                      </div>

                      <Button type="submit" className="w-full">
                        Continuar para pagamento
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}

              {step === 'payment' && (
                <Card>
                  <CardHeader>
                    <CardTitle>Método de Pagamento</CardTitle>
                    <CardDescription>Escolha como deseja pagar</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handlePaymentSubmit} className="space-y-6">
                      <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                        <div className="flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:bg-zinc-50">
                          <RadioGroupItem value="pix" id="pix" />
                          <Label htmlFor="pix" className="flex items-center gap-2 cursor-pointer flex-1">
                            <QrCode className="h-5 w-5" />
                            <div>
                              <div className="font-medium">Pix</div>
                              <div className="text-sm text-zinc-600">Aprovação instantânea</div>
                            </div>
                          </Label>
                        </div>

                        <div className="flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:bg-zinc-50">
                          <RadioGroupItem value="credit_card" id="credit_card" />
                          <Label htmlFor="credit_card" className="flex items-center gap-2 cursor-pointer flex-1">
                            <CreditCard className="h-5 w-5" />
                            <div>
                              <div className="font-medium">Cartão de Crédito</div>
                              <div className="text-sm text-zinc-600">Em até 1x sem juros</div>
                            </div>
                          </Label>
                        </div>

                        <div className="flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:bg-zinc-50">
                          <RadioGroupItem value="boleto" id="boleto" />
                          <Label htmlFor="boleto" className="flex items-center gap-2 cursor-pointer flex-1">
                            <FileText className="h-5 w-5" />
                            <div>
                              <div className="font-medium">Boleto Bancário</div>
                              <div className="text-sm text-zinc-600">Vence em 3 dias</div>
                            </div>
                          </Label>
                        </div>
                      </RadioGroup>

                      {paymentMethod === 'credit_card' && (
                        <div className="space-y-4 pt-4 border-t">
                          <div className="space-y-2">
                            <Label htmlFor="cardNumber">Número do cartão</Label>
                            <Input
                              id="cardNumber"
                              value={formatCardNumber(cardData.number)}
                              onChange={(e) => setCardData({ ...cardData, number: e.target.value })}
                              placeholder="0000 0000 0000 0000"
                              required
                              maxLength={19}
                              autoComplete="cc-number"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="cardHolder">Nome no cartão</Label>
                            <Input
                              id="cardHolder"
                              value={cardData.holder}
                              onChange={(e) => setCardData({ ...cardData, holder: e.target.value.toUpperCase() })}
                              placeholder="NOME COMO NO CARTÃO"
                              required
                              autoComplete="cc-name"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="cardExpiry">Validade</Label>
                              <Input
                                id="cardExpiry"
                                value={formatCardExpiry(cardData.expiry)}
                                onChange={(e) => setCardData({ ...cardData, expiry: e.target.value })}
                                placeholder="MM/AA"
                                required
                                maxLength={5}
                                autoComplete="cc-exp"
                              />
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="cardCvv">CVV</Label>
                              <Input
                                id="cardCvv"
                                value={formatCVV(cardData.cvv)}
                                onChange={(e) => setCardData({ ...cardData, cvv: e.target.value })}
                                placeholder="000"
                                required
                                maxLength={4}
                                autoComplete="cc-csc"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button type="button" variant="outline" onClick={() => setStep('info')} className="flex-1">
                          <ArrowLeft className="h-4 w-4" />
                          Voltar
                        </Button>
                        <Button type="submit" className="flex-1" disabled={loading}>
                          {loading && <Loader2 className="animate-spin" />}
                          Continuar
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}

              {step === 'review' && paymentData && (
                <Card>
                  <CardHeader>
                    <CardTitle>Revisão do Pedido</CardTitle>
                    <CardDescription>Confirme os dados antes de finalizar</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <Check className="h-5 w-5 text-green-600" />
                        Dados confirmados
                      </h3>
                      <div className="text-sm text-zinc-600 space-y-1 ml-7">
                        <p>{customerData.name}</p>
                        <p>{customerData.email}</p>
                        <p>{formatCPF(customerData.cpf)}</p>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <Check className="h-5 w-5 text-green-600" />
                        Pagamento configurado
                      </h3>
                      <div className="text-sm text-zinc-600 ml-7">
                        {paymentMethod === 'pix' && <p>Pix - Aguardando pagamento</p>}
                        {paymentMethod === 'credit_card' && <p>Cartão de Crédito</p>}
                        {paymentMethod === 'boleto' && <p>Boleto Bancário</p>}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button type="button" variant="outline" onClick={() => setStep('payment')} className="flex-1">
                        <ArrowLeft className="h-4 w-4" />
                        Voltar
                      </Button>
                      <Button onClick={handleConfirmOrder} className="flex-1" disabled={loading}>
                        {loading && <Loader2 className="animate-spin" />}
                        Confirmar Pedido
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="lg:col-span-1">
              <Card className="sticky top-20">
                <CardHeader>
                  <CardTitle>Resumo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    {cart.items.map((item) => (
                      <div key={item.product.id} className="flex justify-between text-sm">
                        <span className="text-zinc-600">
                          {item.product.name} x{item.quantity}
                        </span>
                        <span className="font-medium">
                          {formatCurrency(item.product.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>{formatCurrency(cart.total)}</span>
                  </div>

                  <Link href="/cart">
                    <Button variant="outline" className="w-full" size="sm">
                      Editar carrinho
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}

import { User } from '@/types'

const USERS_KEY = 'payment_system_users'
const SESSION_KEY = 'payment_system_session'

export const authService = {
  async login(email: string, password: string): Promise<User> {
    await new Promise(resolve => setTimeout(resolve, 800))

    const users = this.getUsers()
    const user = users.find(u => u.email === email)

    if (!user) {
      throw new Error('Usuário não encontrado')
    }

    const savedPassword = localStorage.getItem(`password_${user.id}`)
    if (savedPassword !== password) {
      throw new Error('Senha incorreta')
    }

    this.setSession(user)
    return user
  },

  async register(name: string, email: string, cpf: string, password: string): Promise<User> {
    await new Promise(resolve => setTimeout(resolve, 1000))

    const users = this.getUsers()

    if (users.some(u => u.email === email)) {
      throw new Error('Email já cadastrado')
    }

    if (users.some(u => u.cpf === cpf)) {
      throw new Error('CPF já cadastrado')
    }

    const user: User = {
      id: crypto.randomUUID(),
      email,
      name,
      cpf,
      createdAt: new Date()
    }

    users.push(user)
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
    localStorage.setItem(`password_${user.id}`, password)

    this.setSession(user)
    return user
  },

  logout(): void {
    localStorage.removeItem(SESSION_KEY)
  },

  getSession(): User | null {
    const session = localStorage.getItem(SESSION_KEY)
    if (!session) return null

    try {
      return JSON.parse(session)
    } catch {
      return null
    }
  },

  private setSession(user: User): void {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  },

  private getUsers(): User[] {
    const users = localStorage.getItem(USERS_KEY)
    if (!users) return []

    try {
      return JSON.parse(users)
    } catch {
      return []
    }
  }
}

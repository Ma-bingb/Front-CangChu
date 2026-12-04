import { ref } from 'vue'
import { request } from '@/lib/api'

export type User = { id: number; username: string; role: 'admin' | 'operator' }
export const user = ref<User | null>(null)
let loaded = false

export async function getCurrentUser() {
  if (!loaded) {
    try { user.value = await request<User>('/auth/me') } catch { user.value = null }
    loaded = true
  }
  return user.value
}

export function setUser(value: User) { user.value = value; loaded = true }
export function clearUser() { user.value = null; loaded = true }

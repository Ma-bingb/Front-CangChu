import { createRouter, createWebHistory } from 'vue-router'
import { getCurrentUser } from '@/stores/session'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/goods' },
    { path: '/login', component: () => import('@/views/LoginView.vue') },
    { path: '/goods', component: () => import('@/views/CatalogView.vue'), props: { kind: 'goods' } },
    { path: '/shelves', component: () => import('@/views/CatalogView.vue'), props: { kind: 'shelves' } },
    { path: '/users', component: () => import('@/views/UsersView.vue') },
    { path: '/stock-in', component: () => import('@/views/OrderView.vue'), props: { kind: 'stock-in' } },
    { path: '/stock-out', component: () => import('@/views/OrderView.vue'), props: { kind: 'stock-out' } },
    { path: '/inventory', component: () => import('@/views/InventoryView.vue') },
    { path: '/stock-check', component: () => import('@/views/OrderView.vue'), props: { kind: 'stock-check' } },
    { path: '/pending', component: () => import('@/views/PendingView.vue') },
  ],
})

router.beforeEach(async (to) => {
  const user = await getCurrentUser()
  if (!user && to.path !== '/login') return '/login'
  if (user && to.path === '/login') return '/goods'
})

export default router

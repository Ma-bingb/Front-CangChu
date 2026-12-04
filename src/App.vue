<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { user, clearUser } from '@/stores/session'
import { request } from '@/lib/api'

const router = useRouter()
async function logout() {
  try { await request('/auth/logout', { method: 'POST' }) } catch { /* Session may already have expired. */ } finally {
    clearUser()
    await router.push('/login')
  }
}
</script>

<template>
  <div class="app-shell">
    <header v-if="user" class="topbar">
      <div class="brand">仓储管理 <span>WAREHOUSE</span></div>
      <nav aria-label="主导航">
        <RouterLink to="/goods">商品档案</RouterLink>
        <RouterLink to="/shelves">货架档案</RouterLink>
        <RouterLink v-if="user.role === 'admin'" to="/users">账号</RouterLink>
        <RouterLink to="/stock-in">入库</RouterLink>
        <RouterLink to="/stock-out">出库</RouterLink>
        <RouterLink to="/inventory">库存</RouterLink>
        <RouterLink to="/stock-check">盘点</RouterLink>
        <RouterLink v-if="user.role === 'admin'" to="/pending">待审核</RouterLink>
      </nav>
      <div class="account"><span>{{ user.username }} · {{ user.role === 'admin' ? '管理员' : '操作员' }}</span><button type="button" @click="logout">退出</button></div>
    </header>
    <main><RouterView /></main>
  </div>
</template>

<style>
@media print{.topbar{display:none}.app-shell main{min-height:0}}
:root{font-family:Inter,"Microsoft YaHei",sans-serif;color:#202a28;background:#f4f6f5;font-synthesis:none}*{box-sizing:border-box}body{margin:0}button,input{font:inherit}button{cursor:pointer}button:disabled{cursor:not-allowed;opacity:.5}.topbar{height:64px;background:#fff;border-bottom:1px solid #dce3df;display:flex;align-items:center;gap:38px;padding:0 max(24px,calc((100vw - 1180px)/2));white-space:nowrap}.brand{font-size:19px;font-weight:700;color:#173b32}.brand span{font-size:10px;letter-spacing:1px;color:#7b8b85;margin-left:6px}.topbar nav{display:flex;align-self:stretch;gap:24px}.topbar nav a{display:flex;align-items:center;color:#53615d;text-decoration:none;font-size:14px;border-bottom:2px solid transparent}.topbar nav a.router-link-active{color:#12694e;border-color:#12694e;font-weight:600}.account{margin-left:auto;display:flex;gap:14px;align-items:center;color:#64736e;font-size:13px}.account button{border:0;background:transparent;color:#12694e;padding:8px}.app-shell main{min-height:calc(100vh - 64px)}@media(max-width:650px){.topbar{height:auto;min-height:62px;flex-wrap:wrap;gap:0 16px;padding:12px 18px}.brand{width:100%}.topbar nav{gap:16px;height:42px}.account{font-size:12px}.brand span{display:none}}
</style>

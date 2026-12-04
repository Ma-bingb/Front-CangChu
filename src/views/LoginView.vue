<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { request } from '@/lib/api'
import { setUser, type User } from '@/stores/session'

const router = useRouter()
const username = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
async function login() {
  error.value = ''
  busy.value = true
  try {
    setUser(await request<User>('/auth/login', { method: 'POST', body: JSON.stringify({ username: username.value, password: password.value }) }))
    await router.push('/goods')
  } catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
</script>

<template>
  <div class="login-screen"><div class="login-panel"><div class="mark">W</div><h1>仓储管理系统</h1><p>登录工作台</p>
    <form @submit.prevent="login"><label>账号<input v-model.trim="username" required autocomplete="username" maxlength="50" placeholder="请输入账号" /></label><label>密码<input v-model="password" required type="password" autocomplete="current-password" placeholder="请输入密码" /></label><p v-if="error" class="error" role="alert">{{ error }}</p><button :disabled="busy" type="submit">{{ busy ? '登录中…' : '登录' }}</button></form>
  </div></div>
</template>

<style scoped>
.login-screen{min-height:100vh;display:grid;place-items:center;padding:24px;background:#edf2ef}.login-panel{width:min(100%,400px);padding:42px;background:#fff;border:1px solid #dbe4df;box-shadow:0 14px 40px #213d3212}.mark{width:38px;height:38px;display:grid;place-items:center;background:#17674d;color:#fff;font-weight:800;border-radius:4px}h1{font-size:24px;margin:24px 0 4px}p{margin:0;color:#6f7e77;font-size:14px}form{margin-top:30px;display:grid;gap:18px}label{display:grid;gap:8px;font-size:13px;font-weight:600}input{height:42px;border:1px solid #cbd6d0;border-radius:4px;padding:0 12px;outline:none}input:focus{border-color:#17674d;box-shadow:0 0 0 3px #17674d1a}button{height:44px;border:0;border-radius:4px;background:#17674d;color:white;font-weight:600;margin-top:6px}.error{color:#b53733}
</style>

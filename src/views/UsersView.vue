<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { request } from '@/lib/api'
import { user, clearUser } from '@/stores/session'
import { useRouter } from 'vue-router'

type Account = { id: number; username: string; role: string; status: number }
const router = useRouter()
const accounts = ref<Account[]>([])
const username = ref('')
const password = ref('')
const role = ref('operator')
const error = ref('')
const busy = ref(false)
function fail(e: unknown) { error.value = (e as Error).message; if (error.value.includes('登录') || error.value.includes('会话')) { clearUser(); router.push('/login') } }
async function load() { try { accounts.value = await request<Account[]>('/users') } catch (e) { fail(e) } }
async function create() {
  busy.value = true; error.value = ''
  try {
    await request('/users', { method: 'POST', body: JSON.stringify({ username: username.value, password: password.value, role: role.value }) })
    username.value = ''; password.value = ''; await load()
  } catch (e) { fail(e) } finally { busy.value = false }
}
async function setStatus(a: Account) {
  error.value = ''
  try { await request(`/users/${a.id}/status`, { method: 'PUT', body: JSON.stringify({ status: a.status === 1 ? 0 : 1 }) }); await load() }
  catch (e) { fail(e) }
}
onMounted(load)
</script>

<template>
  <section class="users"><small>系统管理 / 账号</small><h1>账号管理</h1><p v-if="error" class="error" role="alert">{{ error }}</p>
    <form class="panel create" @submit.prevent="create"><h2>新增账号</h2><label>账号<input v-model.trim="username" required maxlength="50" autocomplete="off" /></label><label>初始密码<input v-model="password" type="password" required minlength="8" maxlength="72" autocomplete="new-password" /></label><label>角色<select v-model="role"><option value="operator">仓库操作员</option><option value="admin">管理员</option></select></label><button :disabled="busy">创建</button></form>
    <div class="panel"><h2>账号列表</h2><div class="table-scroll"><table><thead><tr><th>账号</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody><tr v-for="a in accounts" :key="a.id"><td>{{ a.username }}</td><td>{{ a.role === 'admin' ? '管理员' : '操作员' }}</td><td>{{ a.status === 1 ? '启用' : '停用' }}</td><td><button :disabled="a.id === user?.id" @click="setStatus(a)">{{ a.status === 1 ? '停用' : '启用' }}</button></td></tr></tbody></table></div></div>
  </section>
</template>

<style scoped>
.users{max-width:1180px;margin:auto;padding:36px 24px}.users small{color:#74837b}.users h1{font-size:25px;margin:8px 0 26px}h2{font-size:18px;margin:0 0 16px}.panel{background:white;border:1px solid #dce4df;padding:22px;margin-bottom:18px}.create{display:flex;align-items:end;gap:12px;flex-wrap:wrap}.create h2{width:100%}.create label{display:grid;gap:6px;font-size:13px}.create input,.create select{height:38px;border:1px solid #cbd7d0;border-radius:4px;padding:0 10px}.users button{border:1px solid #17674d;color:#17674d;background:white;border-radius:4px;padding:8px 14px}.create button{background:#17674d;color:white}.users button:disabled{opacity:.5}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;min-width:500px}th,td{text-align:left;border-bottom:1px solid #e8ede9;padding:13px;font-size:13px}th{background:#f8faf8}.error{background:#fff0ed;color:#ad423b;padding:12px}
</style>

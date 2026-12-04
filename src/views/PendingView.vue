<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { request, type Page } from '@/lib/api'
import { clearUser, user } from '@/stores/session'

type Pending = { type: 'stock-in' | 'stock-out' | 'stock-check'; id: number; number: string; owner: number; created: string }
const router = useRouter()
const page = ref(1)
const data = ref<Page<Pending>>({ list: [], total: 0, pageNum: 1, pageSize: 20 })
const error = ref('')
async function load() {
  error.value = ''
  try { data.value = await request<Page<Pending>>(`/orders/pending?pageNum=${page.value}`) }
  catch (e) { error.value = (e as Error).message; if (error.value.includes('登录') || error.value.includes('会话')) { clearUser(); router.push('/login') } }
}
const typeName = (type: Pending['type']) => ({ 'stock-in': '入库', 'stock-out': '出库', 'stock-check': '盘点' })[type]
onMounted(() => { if (user.value?.role !== 'admin') { router.push('/goods'); return }; load() })
</script>

<template>
  <section class="pending"><small>仓储业务 / 审核</small><div class="heading"><h1>待审核单据</h1><button @click="load">刷新</button></div><p v-if="error" class="error" role="alert">{{ error }}</p><div class="panel"><p class="count">共 {{ data.total }} 张待审核单据</p><div class="table-scroll"><table><thead><tr><th>业务</th><th>单号</th><th>创建时间</th><th>提交人 ID</th><th>操作</th></tr></thead><tbody><tr v-for="item in data.list" :key="`${item.type}-${item.id}`"><td>{{ typeName(item.type) }}</td><td>{{ item.number }}</td><td>{{ item.created?.replace('T', ' ') }}</td><td>{{ item.owner }}</td><td><RouterLink :to="{ path: `/${item.type}`, query: { id: item.id } }">查看审核</RouterLink></td></tr><tr v-if="!data.list.length"><td colspan="5" class="empty">暂无待审核单据</td></tr></tbody></table></div><div class="pager"><button :disabled="page <= 1" @click="page--; load()">上一页</button><span>第 {{ page }} 页</span><button :disabled="page * 20 >= data.total" @click="page++; load()">下一页</button></div></div></section>
</template>

<style scoped>
.pending{max-width:1180px;margin:auto;padding:36px 24px}.pending small,.count{color:#718077;font-size:13px}.heading,.pager{display:flex;justify-content:space-between;align-items:center}.heading{margin-bottom:24px}h1{font-size:25px;margin:8px 0}.panel{background:#fff;border:1px solid #dce4df;padding:22px}.pending button{border:1px solid #cbd7d0;background:#fff;border-radius:4px;padding:8px 12px;color:#17674d}.pending button:disabled{opacity:.5}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;min-width:600px}th,td{border-bottom:1px solid #e8ede9;padding:14px;text-align:left;font-size:13px}th{background:#f8faf8;color:#718077}a{color:#17674d}.empty{text-align:center;color:#89958f;padding:36px}.pager{justify-content:flex-end;gap:12px;margin-top:16px;font-size:13px}.error{color:#ad423b;background:#fff0ed;padding:12px}
</style>

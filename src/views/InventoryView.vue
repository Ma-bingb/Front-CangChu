<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { request, type Page } from '@/lib/api'
import { clearUser } from '@/stores/session'
import { useRouter } from 'vue-router'

type Goods = { goodsId: number; goodsCode: string; goodsName: string; unit: string; safeStock: number; currentStock: number }
type Location = { shelfId: number; shelfCode: string; quantity: number }
type Movement = { id: number; goodsId: number; goodsCode: string; goodsName: string; orderKind: 'IN' | 'OUT' | 'CHECK'; orderId: number; orderNo: string; delta: number; beforeStock: number; afterStock: number; actor: string; created: string }
const router = useRouter()
const keyword = ref('')
const page = ref(1)
const list = ref<Page<Goods>>({ list: [], total: 0, pageNum: 1, pageSize: 20 })
const warnings = ref<Goods[]>([])
const selected = ref<Goods | null>(null)
const locations = ref<Location[]>([])
const movementGoods = ref<Goods | null>(null)
const movementPage = ref(1)
const movements = ref<Page<Movement>>({ list: [], total: 0, pageNum: 1, pageSize: 20 })
const error = ref('')
function fail(e: unknown) { error.value = (e as Error).message; if (error.value.includes('登录') || error.value.includes('会话')) { clearUser(); router.push('/login') } }
async function load() {
  error.value = ''
  try {
    list.value = await request<Page<Goods>>(`/inventory?keyword=${encodeURIComponent(keyword.value)}&pageNum=${page.value}`)
    warnings.value = await request<Goods[]>('/inventory/warnings')
    await loadMovements()
  } catch (e) { fail(e) }
}
async function show(g: Goods) { selected.value = g; try { locations.value = await request<Location[]>(`/inventory/${g.goodsId}/locations`) } catch (e) { fail(e) } }
async function loadMovements() {
  try { movements.value = await request<Page<Movement>>(`/inventory/movements?pageNum=${movementPage.value}${movementGoods.value ? `&goodsId=${movementGoods.value.goodsId}` : ''}`) }
  catch (e) { fail(e) }
}
function filterMovements(g: Goods | null) { movementGoods.value = g; movementPage.value = 1; loadMovements() }
function search() { page.value = 1; load() }
onMounted(load)
</script>

<template>
  <section class="inventory"><small>仓储业务 / 库存监控</small><h1>库存监控</h1><p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="warning"><h2>补货预警 <span>{{ warnings.length }}</span></h2><p v-if="!warnings.length">当前没有低于安全库存的商品。</p><div v-else class="warning-list"><button v-for="g in warnings" :key="g.goodsId" @click="show(g)">{{ g.goodsCode }} · {{ g.goodsName }}　当前 {{ g.currentStock }} / 安全 {{ g.safeStock }}</button></div></div>
    <div class="panel"><div class="panel-head"><h2>商品库存</h2><form @submit.prevent="search"><input v-model="keyword" placeholder="商品编码或名称" aria-label="检索库存" /><button>查询</button></form></div><div class="table-scroll"><table><thead><tr><th>商品编码</th><th>商品名称</th><th>当前库存</th><th>安全库存</th><th>操作</th></tr></thead><tbody><tr v-for="g in list.list" :key="g.goodsId"><td>{{ g.goodsCode }}</td><td>{{ g.goodsName }}</td><td :class="{ low: g.currentStock < g.safeStock }">{{ g.currentStock }} {{ g.unit }}</td><td>{{ g.safeStock }}</td><td><button @click="show(g)">查看货架</button> <button @click="filterMovements(g)">查看流水</button></td></tr><tr v-if="!list.list.length"><td colspan="5" class="empty">暂无商品</td></tr></tbody></table></div><div class="pager"><button :disabled="page <= 1" @click="page--; load()">上一页</button><span>第 {{ page }} 页 / 共 {{ list.total }} 条</span><button :disabled="page * 20 >= list.total" @click="page++; load()">下一页</button></div></div>
    <div v-if="selected" class="panel"><div class="panel-head"><h2>{{ selected.goodsName }} · 货架分布</h2><button @click="selected = null">关闭</button></div><p v-if="!locations.length">暂无货架库存。</p><table v-else><thead><tr><th>货架编号</th><th>存放数量</th></tr></thead><tbody><tr v-for="l in locations" :key="l.shelfId"><td>{{ l.shelfCode }}</td><td>{{ l.quantity }}</td></tr></tbody></table></div>
    <div class="panel"><div class="panel-head"><h2>库存变动流水{{ movementGoods ? ` · ${movementGoods.goodsName}` : '' }}</h2><button v-if="movementGoods" @click="filterMovements(null)">查看全部</button></div><p class="history-note">从启用流水记录后发生的审核开始展示；旧单据无前后库存快照。</p><div class="table-scroll"><table><thead><tr><th>时间</th><th>商品</th><th>来源单号</th><th>变动</th><th>变动前</th><th>变动后</th><th>审核人</th></tr></thead><tbody><tr v-for="m in movements.list" :key="m.id"><td>{{ m.created?.replace('T', ' ') }}</td><td>{{ m.goodsCode }} · {{ m.goodsName }}</td><td>{{ m.orderNo }}</td><td :class="{ low: m.delta < 0 }">{{ m.delta > 0 ? `+${m.delta}` : m.delta }}</td><td>{{ m.beforeStock }}</td><td>{{ m.afterStock }}</td><td>{{ m.actor }}</td></tr><tr v-if="!movements.list.length"><td colspan="7" class="empty">暂无流水</td></tr></tbody></table></div><div class="pager"><button :disabled="movementPage <= 1" @click="movementPage--; loadMovements()">上一页</button><span>第 {{ movementPage }} 页 / 共 {{ movements.total }} 条</span><button :disabled="movementPage * 20 >= movements.total" @click="movementPage++; loadMovements()">下一页</button></div></div>
  </section>
</template>

<style scoped>
.history-note{color:#718077;font-size:13px;margin:0 0 12px}
.inventory{max-width:1180px;margin:auto;padding:36px 24px}.inventory small{color:#74837b}h1{font-size:25px;margin:8px 0 26px}h2{font-size:18px;margin:0}.warning,.panel{background:white;border:1px solid #dce4df;padding:22px;margin-bottom:18px}.warning{border-left:4px solid #d89942}.warning h2 span{font-size:14px;color:#aa6c21}.warning p{font-size:13px;color:#728077}.warning-list{display:flex;gap:8px;flex-wrap:wrap;margin-top:15px}.warning-list button{background:#fff6e8;border:1px solid #eacda6;color:#765021;padding:8px 12px}.panel-head,.pager{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px}.panel button,.panel-head input{border:1px solid #cbd7d0;background:white;border-radius:4px;padding:8px 12px}.panel button{color:#17674d}.panel-head form{display:flex;gap:8px}.table-scroll{overflow:auto}table{width:100%;min-width:500px;border-collapse:collapse}th,td{padding:13px;text-align:left;border-bottom:1px solid #e8ede9;font-size:13px}th{background:#f8faf8;color:#718077}.low{color:#ab581e;font-weight:700}.empty{text-align:center;color:#89958f;padding:35px}.pager{justify-content:flex-end;margin:16px 0 0;color:#718077;font-size:13px}.error{background:#fff0ed;color:#ad423b;padding:12px}@media(max-width:640px){.inventory{padding:20px 14px}.panel-head{align-items:start;flex-wrap:wrap}}
</style>

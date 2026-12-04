<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { request, type Page } from '@/lib/api'
import { user, clearUser } from '@/stores/session'
import { useRoute, useRouter } from 'vue-router'

type Kind = 'stock-in' | 'stock-out' | 'stock-check'
type Header = { id: number; number: string; owner: number; auditor: number | null; status: string; created: string; audited: string | null }
type Item = { id: number; goodsId: number; goodsName: string; quantity: number; shelfId: number | null; shelfCode: string | null; bookStock: number | null; realStock: number | null; diffNum: number | null }
type Pick = { itemId: number; goodsId: number; goodsCode: string; goodsName: string; shelfCode: string; quantity: number }
type Detail = { header: Header; items: Item[]; picks: Pick[] }
type Goods = { goodsId: number; goodsCode: string; goodsName: string; currentStock: number }
type DraftItem = { goodsId: number; name: string; quantity: number }

const props = defineProps<{ kind: Kind }>()
const router = useRouter()
const route = useRoute()
const title = computed(() => ({ 'stock-in': '入库管理', 'stock-out': '出库管理', 'stock-check': '批量盘点' })[props.kind])
const isCheck = computed(() => props.kind === 'stock-check')
const list = ref<Page<Header>>({ list: [], total: 0, pageNum: 1, pageSize: 20 })
const page = ref(1)
const status = ref('')
const number = ref('')
const detail = ref<Detail | null>(null)
const editing = ref(false)
const items = ref<DraftItem[]>([])
const goodsSearch = ref('')
const goodsResults = ref<Goods[]>([])
const busy = ref(false)
const error = ref('')

function fail(e: unknown) {
  error.value = (e as Error).message
  if (error.value.includes('登录') || error.value.includes('会话')) { clearUser(); router.push('/login') }
}
async function load() {
  try { list.value = await request<Page<Header>>(`/${props.kind}?pageNum=${page.value}&status=${status.value}&number=${encodeURIComponent(number.value)}`) } catch (e) { fail(e) }
}
watch(() => props.kind, () => { detail.value = null; editing.value = false; page.value = 1; status.value = ''; number.value = ''; error.value = ''; load() }, { immediate: true })
watch(() => [props.kind, route.query.id], ([, id]) => { if (typeof id === 'string' && /^\d+$/.test(id)) open(Number(id)) }, { immediate: true })
function searchOrders() { page.value = 1; load() }
function pendingOnly() { status.value = 'PENDING'; number.value = ''; searchOrders() }
function printPick() { window.print() }
async function open(id: number) {
  error.value = ''
  try { detail.value = await request<Detail>(`/${props.kind}/${id}`); editing.value = false } catch (e) { fail(e) }
}
function begin() { detail.value = null; items.value = []; editing.value = true; error.value = ''; goodsResults.value = [] }
function edit() {
  if (!detail.value) return
  items.value = detail.value.items.map(i => ({ goodsId: i.goodsId, name: i.goodsName, quantity: i.quantity }))
  editing.value = true; error.value = ''
}
async function findGoods() {
  try { goodsResults.value = (await request<Page<Goods>>(`/goods?keyword=${encodeURIComponent(goodsSearch.value)}&pageSize=20`)).list }
  catch (e) { fail(e) }
}
function addGoods(g: Goods) {
  if (items.value.some(i => i.goodsId === g.goodsId)) { error.value = '同一商品只能添加一次'; return }
  items.value.push({ goodsId: g.goodsId, name: `${g.goodsCode} · ${g.goodsName}`, quantity: isCheck.value ? g.currentStock : 1 })
  goodsResults.value = []; goodsSearch.value = ''; error.value = ''
}
async function save() {
  if (!items.value.length) { error.value = '请至少添加一件商品'; return }
  if (items.value.some(i => !Number.isInteger(i.quantity) || i.quantity < (isCheck.value ? 0 : 1))) {
    error.value = '数量必须是有效整数'; return
  }
  busy.value = true; error.value = ''
  try {
    const path = `/${props.kind}${detail.value ? `/${detail.value.header.id}` : ''}`
    detail.value = await request<Detail>(path, { method: detail.value ? 'PUT' : 'POST', body: JSON.stringify({ items: items.value.map(i => ({ goodsId: i.goodsId, quantity: i.quantity })) }) })
    editing.value = false; await load()
  } catch (e) { fail(e) } finally { busy.value = false }
}
async function act(action: 'submit' | 'audit', approved?: boolean) {
  if (!detail.value) return
  busy.value = true; error.value = ''
  try {
    detail.value = await request<Detail>(`/${props.kind}/${detail.value.header.id}/${action}`, { method: 'POST', ...(action === 'audit' ? { body: JSON.stringify({ approved }) } : {}) })
    await load()
  } catch (e) { fail(e) } finally { busy.value = false }
}
async function removeDraft() {
  if (!detail.value || !confirm('确定删除这张草稿单？')) return
  try { await request(`/${props.kind}/${detail.value.header.id}`, { method: 'DELETE' }); detail.value = null; await load() }
  catch (e) { fail(e) }
}
const canEdit = computed(() => detail.value && user.value?.id === detail.value.header.owner && ['DRAFT', 'REJECTED'].includes(detail.value.header.status))
const canAudit = computed(() => detail.value?.header.status === 'PENDING' && user.value?.role === 'admin' && user.value.id !== detail.value.header.owner)
const statusName = (s: string) => ({ DRAFT: '草稿', PENDING: '待审核', APPROVED: '已通过', REJECTED: '已驳回' })[s as 'DRAFT'] || s
</script>

<template>
  <section class="business"><div class="business-head"><div><small>仓储业务 / {{ title }}</small><h1>{{ title }}</h1></div><button class="main-button" @click="begin">+ 新建{{ isCheck ? '盘点单' : '申请单' }}</button></div>
    <p v-if="error" class="business-error" role="alert">{{ error }}</p>
    <div v-if="editing" class="panel"><div class="panel-head"><h2>{{ detail ? '编辑' : '新建' }}{{ title }}单</h2><button @click="editing = false">关闭</button></div>
      <form class="goods-picker" @submit.prevent="findGoods"><input v-model="goodsSearch" placeholder="按商品编码或名称检索" aria-label="检索商品" /><button type="submit">查找商品</button></form>
      <div v-if="goodsResults.length" class="search-results"><button v-for="g in goodsResults" :key="g.goodsId" type="button" @click="addGoods(g)">{{ g.goodsCode }} · {{ g.goodsName }}（现存 {{ g.currentStock }}）</button></div>
      <p v-if="!items.length" class="muted">先检索并添加商品，每种商品在一张单中只能出现一次。</p>
      <div v-for="(item,index) in items" :key="item.goodsId" class="item-edit"><span>{{ item.name }}</span><label>{{ isCheck ? '实盘数量' : '数量' }}<input v-model.number="item.quantity" type="number" :min="isCheck ? 0 : 1" step="1" required /></label><button type="button" @click="items.splice(index,1)">移除</button></div>
      <div class="panel-actions"><button class="main-button" :disabled="busy" @click="save">保存草稿</button></div>
    </div>
    <div v-if="detail && !editing" class="panel"><div class="panel-head"><div><h2>{{ detail.header.number }}</h2><span class="tag">{{ statusName(detail.header.status) }}</span></div><button @click="detail = null">返回列表</button></div>
      <p class="muted">创建时间：{{ detail.header.created?.replace('T', ' ') }}　创建人 ID：{{ detail.header.owner }}<template v-if="detail.header.auditor">　审核人 ID：{{ detail.header.auditor }}</template></p>
      <div class="table-scroll"><table><thead><tr><th>商品</th><th>{{ isCheck ? '账面库存' : '数量' }}</th><th v-if="isCheck">实盘数量</th><th v-if="isCheck">盘盈盘亏</th><th v-else>{{ props.kind === 'stock-in' ? '上架货架' : '主出库货架' }}</th></tr></thead><tbody><tr v-for="item in detail.items" :key="item.id"><td>{{ item.goodsName }}</td><td>{{ isCheck ? item.bookStock : item.quantity }}</td><td v-if="isCheck">{{ item.realStock }}</td><td v-if="isCheck">{{ item.diffNum }}</td><td v-else>{{ item.shelfCode ?? '审核后分配' }}</td></tr></tbody></table></div>
      <section v-if="props.kind === 'stock-out' && detail.header.status === 'APPROVED'" class="pick-sheet"><div class="panel-head"><h3>出库拣货清单</h3><button v-if="detail.picks.length" @click="printPick">打印</button></div><p v-if="!detail.picks.length" class="muted">这张历史单据未保存逐货架分配记录。</p><div v-else class="table-scroll"><table><thead><tr><th>货架编号</th><th>商品编码</th><th>商品</th><th>拣取数量</th></tr></thead><tbody><tr v-for="pick in detail.picks" :key="`${pick.itemId}-${pick.shelfCode}`"><td class="number">{{ pick.shelfCode }}</td><td>{{ pick.goodsCode }}</td><td>{{ pick.goodsName }}</td><td>{{ pick.quantity }}</td></tr></tbody></table></div></section>
      <div class="panel-actions"><template v-if="canEdit"><button v-if="detail.header.status === 'DRAFT'" @click="removeDraft">删除草稿</button><button @click="edit">编辑明细</button><button class="main-button" :disabled="busy" @click="act('submit')">提交审核</button></template><template v-if="canAudit"><button :disabled="busy" @click="act('audit', false)">驳回</button><button class="main-button" :disabled="busy" @click="act('audit', true)">审核通过</button></template></div>
    </div>
    <div class="panel"><div class="panel-head"><h2>单据列表</h2><span class="muted">共 {{ list.total }} 张</span></div><form class="order-filter" @submit.prevent="searchOrders"><input v-model.trim="number" maxlength="20" placeholder="搜索单号" aria-label="搜索单号" /><select v-model="status" aria-label="筛选状态"><option value="">全部状态</option><option value="DRAFT">草稿</option><option value="PENDING">待审核</option><option value="APPROVED">已通过</option><option value="REJECTED">已驳回</option></select><button type="submit">查询</button><button type="button" @click="pendingOnly">只看待审核</button></form><div class="table-scroll"><table><thead><tr><th>单号</th><th>状态</th><th>创建时间</th><th>创建人 ID</th><th>操作</th></tr></thead><tbody><tr v-for="h in list.list" :key="h.id"><td class="number">{{ h.number }}</td><td>{{ statusName(h.status) }}</td><td>{{ h.created?.replace('T', ' ') }}</td><td>{{ h.owner }}</td><td><button @click="open(h.id)">查看</button></td></tr><tr v-if="!list.list.length"><td colspan="5" class="empty">暂无单据</td></tr></tbody></table></div><div class="pager"><button :disabled="page <= 1" @click="page--; load()">上一页</button><span>第 {{ page }} 页</span><button :disabled="page * 20 >= list.total" @click="page++; load()">下一页</button></div></div>
  </section>
</template>

<style scoped>
.order-filter{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.order-filter input,.order-filter select{border:1px solid #cddbd2;border-radius:4px;padding:8px 12px;min-width:150px}.pick-sheet{margin-top:24px;border-top:1px solid #dce4df;padding-top:18px}.pick-sheet h3{font-size:16px;margin:0}
@media print{.business-head,.business-error,.business>.panel:not(:has(.pick-sheet)),.panel-head>button,.panel-actions,.pick-sheet~*{display:none!important}.business{padding:0}.panel{border:0;padding:0}.pick-sheet{border:0}.pick-sheet table{min-width:0}}
.business{max-width:1180px;margin:auto;padding:36px 24px}.business-head,.panel-head,.panel-actions,.pager{display:flex;justify-content:space-between;align-items:center;gap:12px}.business-head{margin-bottom:26px}.business-head small{color:#74837b}.business h1{font-size:25px;margin:8px 0}.panel{background:#fff;border:1px solid #dce4df;padding:22px;margin-bottom:18px}.panel-head{margin-bottom:18px}.panel h2{font-size:18px;margin:0}.panel button,.goods-picker button,.pager button{border:1px solid #cddbd2;border-radius:4px;background:#fff;color:#17674d;padding:8px 12px}.business .main-button{background:#17674d;color:#fff;border:1px solid #17674d;border-radius:4px;padding:10px 16px}.business button:disabled{opacity:.5}.business-error{background:#fff0ed;color:#ad423b;padding:12px}.muted{color:#718077;font-size:13px}.tag{display:inline-block;margin-top:8px;background:#eaf3ef;color:#17674d;padding:4px 8px;font-size:12px}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;min-width:600px}td,th{text-align:left;border-bottom:1px solid #e8ede9;padding:13px;font-size:13px}th{background:#f8faf8;color:#6e7c74}.number{font-weight:600;color:#174d3d}.empty{text-align:center;color:#89958f;padding:35px}.panel-actions{justify-content:flex-end;margin-top:20px}.pager{justify-content:flex-end;margin-top:16px;font-size:13px;color:#718077}.goods-picker{display:flex;gap:8px;margin:10px 0}.goods-picker input{min-width:250px;border:1px solid #cbd7d0;border-radius:4px;padding:8px}.search-results{display:grid;gap:4px;background:#f8faf8;padding:8px;max-height:160px;overflow:auto}.search-results button{text-align:left}.item-edit{display:flex;align-items:center;gap:16px;padding:12px;border-bottom:1px solid #e8ede9}.item-edit span{flex:1}.item-edit label{font-size:13px}.item-edit input{width:90px;margin-left:8px;padding:6px;border:1px solid #cbd7d0}@media(max-width:640px){.business{padding:20px 14px}.item-edit{flex-wrap:wrap}.goods-picker input{min-width:0;width:100%}}
</style>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { request, type Page } from '@/lib/api'
import { user, clearUser } from '@/stores/session'
import { useRouter } from 'vue-router'

type Goods = { goodsId: number; goodsCode: string; goodsName: string; spec: string; unit: string; safeStock: number; currentStock: number }
type Shelf = { shelfId: number; shelfCode: string; maxCapacity: number; nowCount: number; shelfStatus: string }
type RecordItem = Goods | Shelf
const props = defineProps<{ kind: 'goods' | 'shelves' }>()
const router = useRouter()
const isGoods = computed(() => props.kind === 'goods')
const title = computed(() => isGoods.value ? '商品档案' : '货架档案')
const keyword = ref('')
const page = ref(1)
const data = ref<Page<RecordItem>>({ list: [], total: 0, pageNum: 1, pageSize: 20 })
const error = ref('')
const busy = ref(false)
const editing = ref<RecordItem | null | undefined>(undefined)
const form = ref({ code: '', name: '', spec: '', unit: '件', safeStock: 0, maxCapacity: 1, disabled: false })

function message(e: unknown) {
  error.value = (e as Error).message
  if (error.value.includes('登录') || error.value.includes('会话')) { clearUser(); router.push('/login') }
}
async function load() {
  error.value = ''
  busy.value = true
  try { data.value = await request<Page<RecordItem>>(`/${props.kind}?keyword=${encodeURIComponent(keyword.value)}&pageNum=${page.value}&pageSize=20`) }
  catch (e) { message(e) }
  finally { busy.value = false }
}
watch(() => props.kind, () => { keyword.value = ''; page.value = 1; editing.value = undefined; load() }, { immediate: true })
function search() { page.value = 1; load() }
function open(item: RecordItem | null) {
  editing.value = item
  form.value = item ? ('goodsId' in item
    ? { code: item.goodsCode, name: item.goodsName, spec: item.spec, unit: item.unit, safeStock: item.safeStock, maxCapacity: 1, disabled: false }
    : { code: item.shelfCode, name: '', spec: '', unit: '件', safeStock: 0, maxCapacity: item.maxCapacity, disabled: item.shelfStatus === 'disabled' })
    : { code: '', name: '', spec: '', unit: '件', safeStock: 0, maxCapacity: 1, disabled: false }
}
async function save() {
  if (editing.value === undefined) return
  error.value = ''
  busy.value = true
  const item = editing.value
  const path = `/${props.kind}${item ? `/${'goodsId' in item ? item.goodsId : item.shelfId}` : ''}`
  const body = isGoods.value
    ? { goodsCode: form.value.code.trim(), goodsName: form.value.name.trim(), spec: form.value.spec.trim(), unit: form.value.unit.trim(), safeStock: form.value.safeStock }
    : { shelfCode: form.value.code.trim(), maxCapacity: form.value.maxCapacity, disabled: form.value.disabled }
  try { await request(path, { method: item ? 'PUT' : 'POST', body: JSON.stringify(body) }); editing.value = undefined; await load() }
  catch (e) { message(e) }
  finally { busy.value = false }
}
async function remove(item: RecordItem) {
  if (!confirm(`确定删除${'goodsId' in item ? item.goodsName : item.shelfCode}？`)) return
  error.value = ''
  try { await request(`/${props.kind}/${'goodsId' in item ? item.goodsId : item.shelfId}`, { method: 'DELETE' }); await load() }
  catch (e) { message(e) }
}
</script>

<template>
  <section class="content"><div class="heading"><div><span class="eyebrow">基础档案 / {{ title }}</span><h1>{{ title }}</h1></div><button v-if="user?.role === 'admin'" class="primary" @click="open(null)">+ 新增{{ isGoods ? '商品' : '货架' }}</button></div>
    <div class="toolbar"><form @submit.prevent="search"><input v-model="keyword" :placeholder="isGoods ? '搜索商品编码或名称' : '搜索货架编号'" aria-label="搜索" maxlength="100" /><button type="submit">查询</button></form><span>共 {{ data.total }} 条记录</span></div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="table-wrap"><table><thead><tr v-if="isGoods"><th>商品编码</th><th>商品名称</th><th>规格</th><th>单位</th><th>安全库存</th><th>当前库存</th><th v-if="user?.role === 'admin'">操作</th></tr><tr v-else><th>货架编号</th><th>最大容量</th><th>当前存量</th><th>剩余容量</th><th>状态</th><th v-if="user?.role === 'admin'">操作</th></tr></thead>
      <tbody><tr v-for="item in data.list" :key="'goodsId' in item ? item.goodsId : item.shelfId"><template v-if="'goodsId' in item"><td class="code">{{ item.goodsCode }}</td><td>{{ item.goodsName }}</td><td>{{ item.spec || '—' }}</td><td>{{ item.unit }}</td><td>{{ item.safeStock }}</td><td><span :class="{ warning: item.currentStock < item.safeStock }">{{ item.currentStock }}</span></td></template><template v-else><td class="code">{{ item.shelfCode }}</td><td>{{ item.maxCapacity }}</td><td>{{ item.nowCount }}</td><td>{{ item.maxCapacity - item.nowCount }}</td><td><span class="status" :class="item.shelfStatus">{{ { idle: '空闲', occupy: '占用', disabled: '停用' }[item.shelfStatus] || item.shelfStatus }}</span></td></template><td v-if="user?.role === 'admin'" class="actions"><button @click="open(item)">编辑</button><button class="danger" @click="remove(item)">删除</button></td></tr><tr v-if="!data.list.length"><td :colspan="user?.role === 'admin' ? (isGoods ? 7 : 6) : (isGoods ? 6 : 5)" class="empty">{{ busy ? '加载中…' : '暂无记录' }}</td></tr></tbody></table></div>
    <div class="pagination"><button :disabled="page <= 1 || busy" @click="page--; load()">上一页</button><span>第 {{ page }} 页</span><button :disabled="page * 20 >= data.total || busy" @click="page++; load()">下一页</button></div>
    <div v-if="editing !== undefined" class="overlay" @click.self="editing = undefined"><div class="dialog" role="dialog" aria-modal="true" :aria-label="`${editing ? '编辑' : '新增'}${title}`"><div class="dialog-head"><h2>{{ editing ? '编辑' : '新增' }}{{ isGoods ? '商品' : '货架' }}</h2><button type="button" aria-label="关闭" @click="editing = undefined">×</button></div><form @submit.prevent="save"><label>{{ isGoods ? '商品编码' : '货架编号' }}<input v-model="form.code" required maxlength="30" /></label><template v-if="isGoods"><label>商品名称<input v-model="form.name" required maxlength="100" /></label><label>规格<input v-model="form.spec" maxlength="100" /></label><label>单位<input v-model="form.unit" required maxlength="20" /></label><label>安全库存<input v-model.number="form.safeStock" type="number" min="0" required /></label></template><template v-else><label>最大容量（件）<input v-model.number="form.maxCapacity" type="number" min="1" required /></label><label class="check"><input v-model="form.disabled" type="checkbox" />停用货架</label></template><div class="dialog-actions"><button type="button" @click="editing = undefined">取消</button><button type="submit" class="primary" :disabled="busy">保存</button></div></form></div></div>
  </section>
</template>

<style scoped>
.content{max-width:1180px;margin:auto;padding:36px 24px}.heading{display:flex;justify-content:space-between;align-items:end;gap:16px;margin-bottom:30px}.eyebrow{font-size:12px;color:#73837b}h1{font-size:25px;margin:8px 0 0}h2{font-size:18px;margin:0}.primary{background:#17674d;color:#fff;border:1px solid #17674d;border-radius:4px;padding:10px 16px;font-weight:600}.toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;color:#788780;font-size:13px}.toolbar form{display:flex;gap:8px}.toolbar input{width:min(300px,55vw);height:38px;border:1px solid #cfd9d3;border-radius:4px;padding:0 12px}.toolbar button,.pagination button,.dialog-actions button:not(.primary){border:1px solid #cbd7d0;background:#fff;border-radius:4px;padding:8px 14px;color:#344940}.table-wrap{background:#fff;border:1px solid #dce4df;overflow:auto}table{width:100%;border-collapse:collapse;min-width:760px}th,td{text-align:left;padding:15px 18px;border-bottom:1px solid #e8ede9;font-size:13px}th{background:#f9fbf9;color:#687970;font-weight:600}tbody tr:last-child td{border-bottom:0}.code{font-weight:600;color:#174d3d}.warning{color:#b4521d;font-weight:700}.status{display:inline-block;padding:4px 8px;border-radius:3px;background:#e9f4ec;color:#266a43}.status.occupy{background:#eaf0fa;color:#365c92}.status.disabled{background:#eef0ee;color:#697570}.actions{white-space:nowrap}.actions button{border:0;background:none;color:#17674d;padding:4px 8px}.actions button.danger{color:#ad423b}.empty{text-align:center;color:#89958f;padding:40px}.pagination{display:flex;justify-content:flex-end;align-items:center;gap:14px;margin-top:18px;color:#687970;font-size:13px}.error{color:#ad423b;background:#fff1ef;padding:10px 14px;border-radius:4px}.overlay{position:fixed;inset:0;background:#1c2b2580;display:grid;place-items:center;padding:20px}.dialog{width:min(100%,440px);background:#fff;border-radius:6px;padding:24px;box-shadow:0 20px 60px #101f1740}.dialog-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:24px}.dialog-head button{border:0;background:none;font-size:25px;color:#65756d}.dialog form{display:grid;gap:16px}.dialog label{display:grid;gap:7px;color:#405248;font-size:13px;font-weight:600}.dialog input:not([type=checkbox]){height:38px;border:1px solid #cad6cd;border-radius:4px;padding:0 10px}.dialog .check{display:flex;align-items:center;font-weight:400}.dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}@media(max-width:650px){.content{padding:24px 16px}.heading{align-items:center}h1{font-size:21px}}
</style>

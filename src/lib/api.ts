export type Page<T> = { list: T[]; total: number; pageNum: number; pageSize: number }

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...options.headers },
  })
  const result = await response.json() as { code: number; msg: string; data: T }
  if (!response.ok || result.code !== 0) throw new Error(result.msg || '请求失败')
  return result.data
}

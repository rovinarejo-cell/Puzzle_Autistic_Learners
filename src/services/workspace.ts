import type { Role } from '../types/exploration'
import type { ProfileState } from '../types/profiles'
import type { ResponseSession } from '../types/responseHistory'

interface Workspace {
  account: { id: string; username: string; role: Role }
  profiles: ProfileState
  activities: { revision: number; record: ResponseSession }[]
  accessCode?: string
}

export class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

let current: Workspace | null = null
let selected: string | null = null
const cache = new Map<string, string>()

export const workspaceStorage = {
  get length() { return cache.size },
  key: (index: number) => [...cache.keys()][index] ?? null,
  getItem: (key: string) => cache.get(key) ?? null,
  setItem: (key: string, value: string) => { cache.set(key, value) },
  removeItem: (key: string) => { cache.delete(key) },
}

export const activityKey = (id: string) => `puzzle-grove.response-session.v1.${id}`

async function request<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    ...(payload === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  })
  const data = await response.json()
  if (!response.ok) throw new RequestError(data.error, response.status)
  return data as T
}

function accept(data: Workspace) {
  if (current?.account.id !== data.account.id) selected = null
  current = data
  cache.clear()
  for (const { record } of data.activities) cache.set(activityKey(record.sessionId), JSON.stringify(record))
  return data
}

export function requireProfiles(): ProfileState {
  if (!current) throw new Error('Sign in to view profiles.')
  return { ...current.profiles, facilitatorLearnerId: selected }
}

export function selectForFacilitator(id: string) { selected = id }

export async function refreshWorkspace() {
  return accept(await request<Workspace>('workspace'))
}

export async function signIn(role: Role, username: string, password: string, name?: string) {
  return accept(await request<Workspace>(name === undefined ? 'login' : 'register', 'POST', { role, username, password, name }))
}

export async function signOut() {
  await request('logout', 'POST')
  current = null
  selected = null
  cache.clear()
}

export async function updateAccount(path: string, method: 'POST' | 'PATCH', values: unknown) {
  return accept(await request<Workspace>(path, method, values))
}

export async function persistActivity(record: ResponseSession) {
  const old = current?.activities.find(item => item.record.sessionId === record.sessionId)
  try {
    const { revision } = await request<{ revision: number }>('activity', 'PUT', { record, revision: old?.revision ?? 0 })
    if (current) current.activities = [...current.activities.filter(item => item.record.sessionId !== record.sessionId), { revision, record }]
    workspaceStorage.setItem(activityKey(record.sessionId), JSON.stringify(record))
    return record
  } catch (error) {
    if (old) workspaceStorage.setItem(activityKey(record.sessionId), JSON.stringify(old.record))
    else workspaceStorage.removeItem(activityKey(record.sessionId))
    throw error
  }
}

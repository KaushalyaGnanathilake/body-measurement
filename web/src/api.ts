export type WeightEntry = {
  id: number
  date: string
  weightKg: number
  notes: string | null
}

export type UpsertWeightRequest = {
  date: string
  weightKg: number
  notes?: string | null
}

const API_BASE = 'http://localhost:5247'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json()
      if (body?.message) message = body.message
    } catch {
      // ignore parse errors
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export function listWeights() {
  return request<WeightEntry[]>('/api/weights')
}

export function createWeight(payload: UpsertWeightRequest) {
  return request<WeightEntry>('/api/weights', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateWeight(id: number, payload: UpsertWeightRequest) {
  return request<WeightEntry>(`/api/weights/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteWeight(id: number) {
  return request<void>(`/api/weights/${id}`, { method: 'DELETE' })
}

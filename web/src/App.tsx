import { useEffect, useState, type FormEvent } from 'react'
import {
  createWeight,
  deleteWeight,
  listWeights,
  updateWeight,
  type WeightEntry,
} from './api'
import './App.css'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function App() {
  const [entries, setEntries] = useState<WeightEntry[]>([])
  const [date, setDate] = useState(todayIso())
  const [weightKg, setWeightKg] = useState('')
  const [notes, setNotes] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    setLoading(true)
    setError(null)
    try {
      setEntries(await listWeights())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load weights')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  function resetForm() {
    setDate(todayIso())
    setWeightKg('')
    setNotes('')
    setEditingId(null)
  }

  function startEdit(entry: WeightEntry) {
    setEditingId(entry.id)
    setDate(entry.date)
    setWeightKg(String(entry.weightKg))
    setNotes(entry.notes ?? '')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const value = Number(weightKg)
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter a valid weight in kg.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const payload = {
        date,
        weightKg: value,
        notes: notes.trim() || null,
      }

      if (editingId == null) {
        await createWeight(payload)
      } else {
        await updateWeight(editingId, payload)
      }

      resetForm()
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id: number) {
    if (!window.confirm('Delete this entry?')) return
    setError(null)
    try {
      await deleteWeight(id)
      if (editingId === id) resetForm()
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete')
    }
  }

  const latest = entries[0]

  return (
    <div className="app">
      <header className="header">
        <p className="eyebrow">Personal log</p>
        <h1>Body Weight</h1>
        <p className="subtitle">Track one reading per day.</p>
        {latest && (
          <p className="latest">
            Latest: <strong>{latest.weightKg} kg</strong> on {latest.date}
          </p>
        )}
      </header>

      <main className="layout">
        <form className="panel form" onSubmit={onSubmit}>
          <h2>{editingId == null ? 'Add weight' : 'Edit weight'}</h2>

          <label>
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>

          <label>
            Weight (kg)
            <input
              type="number"
              min="1"
              max="500"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="e.g. 72.5"
              required
            />
          </label>

          <label>
            Notes
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
            />
          </label>

          {error && <p className="error">{error}</p>}

          <div className="actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editingId == null ? 'Save' : 'Update'}
            </button>
            {editingId != null && (
              <button type="button" className="secondary" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="panel history">
          <div className="history-head">
            <h2>History</h2>
            <button type="button" className="secondary" onClick={() => void refresh()}>
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="muted">Loading…</p>
          ) : entries.length === 0 ? (
            <p className="muted">No entries yet. Add today’s weight to get started.</p>
          ) : (
            <ul className="entry-list">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <div>
                    <p className="entry-weight">{entry.weightKg} kg</p>
                    <p className="entry-meta">
                      {entry.date}
                      {entry.notes ? ` · ${entry.notes}` : ''}
                    </p>
                  </div>
                  <div className="row-actions">
                    <button type="button" className="secondary" onClick={() => startEdit(entry)}>
                      Edit
                    </button>
                    <button type="button" className="danger" onClick={() => void onDelete(entry.id)}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}

export default App

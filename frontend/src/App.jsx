import { useMemo, useState } from 'react'
import './App.css'

function App() {
  const API_BASE = import.meta.env.VITE_API_URL || '/api'

  const [form, setForm] = useState({
    gc_content: '',
    at_content: '',
    kmer_frequency: '',
    mutation_flag: '0',
    file_name: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const update = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  const issues = useMemo(() => {
    const errs = []
    const asNum = (v) => (v === '' ? NaN : Number(v))
    const gc = asNum(form.gc_content)
    const at = asNum(form.at_content)
    const kf = asNum(form.kmer_frequency)
    if (Number.isNaN(gc) || gc < 0 || gc > 1) errs.push('GC content must be between 0 and 1')
    if (Number.isNaN(at) || at < 0 || at > 1) errs.push('AT content must be between 0 and 1')
    if (Number.isNaN(kf) || kf < 0 || kf > 1) errs.push('K-mer frequency must be between 0 and 1')
    return errs
  }, [form])

  const submit = async (e) => {
    e.preventDefault()
    if (issues.length) {
      setError(issues[0])
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const payload = {
        gc_content: Number(form.gc_content),
        at_content: Number(form.at_content),
        kmer_frequency: Number(form.kmer_frequency),
        mutation_flag: Number(form.mutation_flag),
        file_name: form.file_name || null
      }
      const res = await fetch(`${API_BASE}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `Request failed: ${res.status}`)
      }
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const riskBadgeClass = useMemo(() => {
    if (!result?.risk) return 'badge'
    const r = String(result.risk).toLowerCase()
    if (r === 'low') return 'badge success'
    if (r === 'medium') return 'badge warn'
    return 'badge danger'
  }, [result])

  return (
    <div id="root-inner">
      <div className="header">
        <h1>DNA Risk Prediction</h1>
        <div className="muted">API Base: {API_BASE}</div>
      </div>

      <div className="panel">
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field">
              <label>GC Content (0 - 1)</label>
              <input className="input" name="gc_content" type="number" min="0" max="1" step="0.0001" value={form.gc_content} onChange={update} required />
            </div>
            <div className="field">
              <label>AT Content (0 - 1)</label>
              <input className="input" name="at_content" type="number" min="0" max="1" step="0.0001" value={form.at_content} onChange={update} required />
            </div>
            <div className="field">
              <label>K-mer Frequency (0 - 1)</label>
              <input className="input" name="kmer_frequency" type="number" min="0" max="1" step="0.0001" value={form.kmer_frequency} onChange={update} required />
            </div>
            <div className="field">
              <label>Mutation Flag</label>
              <select className="select" name="mutation_flag" value={form.mutation_flag} onChange={update}>
                <option value="0">0 (False)</option>
                <option value="1">1 (True)</option>
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>File Name (optional)</label>
              <input className="input" name="file_name" type="text" value={form.file_name} onChange={update} placeholder="sample.fasta" />
            </div>
          </div>
          <div className="actions">
            <button className="btn" type="submit" disabled={loading}>{loading ? 'Predicting…' : 'Predict'}</button>
            {!!issues.length && <span className="muted">{issues[0]}</span>}
          </div>
        </form>

        {error && (
          <div className="card" style={{ marginTop: 12, borderColor: 'rgba(239,68,68,.35)', color: '#ef4444' }}>Error: {error}</div>
        )}

        {result && (
          <div className="result">
            <div className="row">
              <div className={riskBadgeClass}>Risk: {result.risk}</div>
              <div className="badge">Disease: {result.disease}</div>
              <div className="badge">Confidence: {Math.round((result.confidence || 0) * 100)}%</div>
            </div>

            {Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
              <div className="card">
                <strong>Recommendations</strong>
                <ul className="list">
                  {result.recommendations.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="card">
              <strong>Input</strong>
              <div className="code"><pre>{JSON.stringify(result.input, null, 2)}</pre></div>
            </div>

            <div className="card">
              <strong>Raw Response</strong>
              <div className="code"><pre>{JSON.stringify(result, null, 2)}</pre></div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App

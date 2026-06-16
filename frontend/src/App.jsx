import { useMemo, useState } from 'react'

const API_BASE = '' // same origin (FastAPI serves both UI and API)

export default function App() {
  const [tab, setTab] = useState('home')
  const [reports, setReports] = useState([])
  const [epdpMsg, setEpdpMsg] = useState('')

  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(20)
  const [status, setStatus] = useState('')
  const [rows, setRows] = useState([])
  const [selectedIdx, setSelectedIdx] = useState(-1)

  const [form, setForm] = useState({
    powerapps_id: '',
    new_mweight: '',
    new_cweight: '',
    new_compnt_cat: '',
    new_compnt_type: '',
    new_matl_sust_class: ''
  })
  const [updateStatus, setUpdateStatus] = useState('')

  const cols = useMemo(() => rows.length ? Object.keys(rows[0]) : [], [rows])

  async function loadReports() {
    const r = await fetch(`${API_BASE}/home/reports`)
    const d = await r.json()
    setReports(d.reports || [])
  }

  async function loadEpdp() {
    const r = await fetch(`${API_BASE}/epdp`)
    const d = await r.json()
    setEpdpMsg(JSON.stringify(d))
  }

  async function doSearch() {
    setStatus('Searching...')
    setSelectedIdx(-1)
    setRows([])
    try {
      const r = await fetch(`${API_BASE}/materials/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ search, limit: Number(limit) })
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d?.detail || 'Search failed')
      setRows(d.items || [])
      setStatus(`Found ${d.total || 0} rows (${d.mode || ''})`)
    } catch (e) {
      setStatus(`Search failed: ${e.message}`)
    }
  }

  function selectRow(i) {
    setSelectedIdx(i)
    const r = rows[i] || {}
    setForm({
      powerapps_id: r.__PowerAppsId__ || '',
      new_mweight: r.NEW_MWEIGHT ?? r.MWEIGHT ?? '',
      new_cweight: r.NEW_CWEIGHT ?? r.CWEIGHT ?? '',
      new_compnt_cat: r.NEW_COMPNT_CAT ?? r.COMPNT_CAT ?? '',
      new_compnt_type: r.NEW_COMPNT_TYPE ?? r.COMPNT_TYPE ?? '',
      new_matl_sust_class: r.NEW_MATL_SUST_CLASS ?? r.MATL_SUST_CLASS ?? ''
    })
  }

  async function doUpdate() {
    if (!form.powerapps_id) {
      setUpdateStatus('Select one row first.')
      return
    }
    setUpdateStatus('Updating...')
    try {
      const payload = {
        powerapps_id: form.powerapps_id,
        new_mweight: Number(form.new_mweight),
        new_cweight: Number(form.new_cweight),
        new_compnt_cat: form.new_compnt_cat || null,
        new_compnt_type: form.new_compnt_type || null,
        new_matl_sust_class: form.new_matl_sust_class || null
      }

      const r = await fetch(`${API_BASE}/materials/update`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d?.detail || 'Update failed')
      setUpdateStatus(`Success: ${d.message}`)
    } catch (e) {
      setUpdateStatus(`Update failed: ${e.message}`)
    }
  }

  return (
    <div>
      <div className="topbar">Pack and Device Sustainability App</div>

      <div className="tabs">
        <button className={tab==='home'?'active':''} onClick={()=>setTab('home')}>Home</button>
        <button className={tab==='epdp'?'active':''} onClick={()=>setTab('epdp')}>EPDP</button>
        <button className={tab==='materials'?'active':''} onClick={()=>setTab('materials')}>Materials</button>
      </div>

      {tab==='home' && (
        <section className="card">
          <h3>Home</h3>
          <button onClick={loadReports}>Load Reports</button>
          <ul>
            {reports.map((x, i) => (
              <li key={i}><b>{x.title}</b> — {x.description} — <a href={x.url} target="_blank">Open</a></li>
            ))}
          </ul>
        </section>
      )}

      {tab==='epdp' && (
        <section className="card">
          <h3>EPDP</h3>
          <button onClick={loadEpdp}>Check EPDP</button>
          <p>{epdpMsg}</p>
        </section>
      )}

      {tab==='materials' && (
        <>
          <section className="card">
            <h3>Materials Search</h3>
            <div className="row">
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="e.g. STELARA" />
              <input type="number" value={limit} onChange={e=>setLimit(e.target.value)} min="1" max="50" />
              <button onClick={doSearch}>Search</button>
            </div>
            <p>{status}</p>

            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>SELECT</th>
                    {cols.map(c => <th key={c}>{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIdx===i}
                          onChange={() => selectRow(i)}
                        />
                      </td>
                      {cols.map(c => <td key={c}>{String(r[c] ?? '')}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h3>Update Material Row</h3>
            <div className="row">
              <input value={form.powerapps_id} onChange={e=>setForm({...form, powerapps_id:e.target.value})} placeholder="powerapps_id" />
            </div>
            <div className="row">
              <input type="number" step="0.01" value={form.new_mweight} onChange={e=>setForm({...form, new_mweight:e.target.value})} placeholder="new_mweight" />
              <input type="number" step="0.01" value={form.new_cweight} onChange={e=>setForm({...form, new_cweight:e.target.value})} placeholder="new_cweight" />
            </div>
            <div className="row">
              <input value={form.new_compnt_cat} onChange={e=>setForm({...form, new_compnt_cat:e.target.value})} placeholder="new_compnt_cat" />
              <input value={form.new_compnt_type} onChange={e=>setForm({...form, new_compnt_type:e.target.value})} placeholder="new_compnt_type" />
              <input value={form.new_matl_sust_class} onChange={e=>setForm({...form, new_matl_sust_class:e.target.value})} placeholder="new_matl_sust_class" />
            </div>
            <button onClick={doUpdate}>Update</button>
            <p>{updateStatus}</p>
          </section>
        </>
      )}
    </div>
  )
}

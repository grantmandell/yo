import { useState, useEffect, useCallback, useRef } from 'react'
import Head from 'next/head'
import { CITIES, KEYWORDS, DEFAULT_KEYWORDS, fetchCityPermits } from '../lib/cities'

const KEYWORD_OPTIONS = [
  'hydraulic', 'press', 'stamping', 'manufacturing',
  'industrial', 'machine shop', 'fabrication', 'crane',
  'compressor', 'injection mold', 'cnc', 'conveyor',
]

function SearchIcon() {
  return (
    <svg className="search-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="6.5" cy="6.5" r="4.5"/><path d="m10.5 10.5 3 3"/>
    </svg>
  )
}

function RefreshIcon({ spinning }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      style={{ animation: spinning ? 'spin 0.7s linear infinite' : 'none' }}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
      <path d="M21 3v5h-5"/>
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
      <path d="M8 16H3v5"/>
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  )
}

function ExternalIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  )
}

function GoogleMapsUrl(address) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
}

export default function Dashboard() {
  const [permits, setPermits] = useState([])
  const [errors, setErrors] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeCities, setActiveCities] = useState(CITIES.map(c => c.id))
  const [activeKeywords, setActiveKeywords] = useState(['hydraulic', 'press', 'manufacturing', 'industrial', 'fabrication'])
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('date')
  const [lastUpdated, setLastUpdated] = useState(null)
  const cityCounts = useRef({})

  const loadPermits = useCallback(async () => {
    if (!activeCities.length || !activeKeywords.length) return
    setLoading(true)
    setErrors([])

    const citiesToFetch = CITIES.filter(c => activeCities.includes(c.id))
    const results = await Promise.all(
      citiesToFetch.map(city => fetchCityPermits(city, activeKeywords, 100))
    )

    const allPermits = []
    const newErrors = []
    const counts = {}

    results.forEach((result, i) => {
      const city = citiesToFetch[i]
      if (Array.isArray(result)) {
        allPermits.push(...result)
        counts[city.id] = result.length
      } else {
        newErrors.push({ city: city.name, message: result.error })
        counts[city.id] = 0
      }
    })

    cityCounts.current = counts
    setPermits(allPermits)
    setErrors(newErrors)
    setLastUpdated(new Date())
    setLoading(false)
  }, [activeCities, activeKeywords])

  useEffect(() => { loadPermits() }, [loadPermits])

  const toggleCity = (id) => {
    setActiveCities(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  const toggleKeyword = (kw) => {
    setActiveKeywords(prev =>
      prev.includes(kw) ? prev.filter(k => k !== kw) : [...prev, kw]
    )
  }

  const filtered = permits.filter(p => {
    if (!search) return true
    const s = search.toLowerCase()
    return (
      p.address.toLowerCase().includes(s) ||
      p.description.toLowerCase().includes(s) ||
      p.contractor.toLowerCase().includes(s) ||
      p.cityName.toLowerCase().includes(s)
    )
  }).sort((a, b) => {
    if (sortBy === 'date') return (b.date || '').localeCompare(a.date || '')
    if (sortBy === 'city') return a.cityName.localeCompare(b.cityName)
    if (sortBy === 'cost') {
      const ac = parseFloat((a.cost || '').replace(/[$,]/g, '')) || 0
      const bc = parseFloat((b.cost || '').replace(/[$,]/g, '')) || 0
      return bc - ac
    }
    return 0
  })

  const cityCounts2 = {}
  filtered.forEach(p => {
    cityCounts2[p.cityId] = (cityCounts2[p.cityId] || 0) + 1
  })

  function exportCSV() {
    const headers = ['Date', 'City', 'Address', 'Permit Type', 'Description', 'Contractor', 'Phone', 'Est. Cost', 'Permit ID']
    const rows = filtered.map(p => [
      p.date, p.cityName, p.fullAddress, p.permitType,
      p.description, p.contractor, p.phone, p.cost, p.rawId
    ].map(v => `"${(v || '').replace(/"/g, '""')}"`).join(','))
    const csv = [headers.join(','), ...rows].join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = `omen-permit-leads-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const totalWithPhone = filtered.filter(p => p.phone).length

  return (
    <>
      <Head>
        <title>Omen — Industrial Permit Leads</title>
        <meta name="description" content="Live industrial building permit leads across 5 US cities" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="app">
        {/* Header */}
        <div className="header">
          <div className="header-top">
            <div>
              <h1>Industrial permit leads <span>for Omen</span></h1>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                Live building permits filtered for hydraulic &amp; industrial equipment · 5 cities
                {lastUpdated && ` · Updated ${lastUpdated.toLocaleTimeString()}`}
              </p>
            </div>
            <span className="live-pill">
              <span className="live-dot" />
              Live
            </span>
          </div>

          {/* City toggles */}
          <div className="city-row">
            {CITIES.map(city => {
              const isActive = activeCities.includes(city.id)
              const count = cityCounts2[city.id] || 0
              return (
                <button
                  key={city.id}
                  className={`city-pill ${isActive ? 'active' : ''}`}
                  style={isActive ? { backgroundColor: city.color, borderColor: city.color } : {}}
                  onClick={() => toggleCity(city.id)}
                >
                  <span className="city-dot" style={{ background: isActive ? 'rgba(255,255,255,0.7)' : city.color }} />
                  {city.name}
                  {count > 0 && <span className="city-count">({count})</span>}
                </button>
              )
            })}
          </div>

          {/* Keyword toggles */}
          <div className="keyword-row">
            <span className="keyword-label">Keywords:</span>
            {KEYWORD_OPTIONS.map(kw => (
              <button
                key={kw}
                className={`kw-pill ${activeKeywords.includes(kw) ? 'active' : ''}`}
                onClick={() => toggleKeyword(kw)}
              >
                {kw}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Total permits</div>
            <div className="stat-value">{loading ? '—' : filtered.length}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Cities live</div>
            <div className="stat-value">{activeCities.length}</div>
          </div>
          <div className="stat">
            <div className="stat-label">With phone</div>
            <div className="stat-value">{loading ? '—' : totalWithPhone}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Keywords active</div>
            <div className="stat-value">{activeKeywords.length}</div>
          </div>
        </div>

        {/* Controls */}
        <div className="controls">
          <div className="search-wrap">
            <SearchIcon />
            <input
              type="text"
              placeholder="Search address, description, contractor..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="filter-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="date">Sort: newest first</option>
            <option value="city">Sort: by city</option>
            <option value="cost">Sort: by cost</option>
          </select>
          <button className="btn btn-primary" onClick={loadPermits} disabled={loading}>
            <RefreshIcon spinning={loading} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
          <button className="btn" onClick={exportCSV} disabled={loading || !filtered.length}>
            <DownloadIcon />
            Export CSV
          </button>
        </div>

        {/* City errors */}
        {errors.length > 0 && (
          <div className="city-errors">
            {errors.map((e, i) => (
              <div key={i} className="city-error">
                {e.city}: {e.message} — API may be temporarily unavailable
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '22%' }}>Location</th>
                <th style={{ width: '28%' }}>Work description</th>
                <th style={{ width: '18%' }}>Contractor / contact</th>
                <th style={{ width: '10%' }} className="hide-mobile">Est. cost</th>
                <th style={{ width: '10%' }}>Date</th>
                <th style={{ width: '12%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="loading-row">
                  <td colSpan={6}>
                    <span className="spinner" />
                    Searching {activeCities.length} cities for industrial permits...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr className="empty-row">
                  <td colSpan={6}>
                    No permits found. Try adding more keywords or cities above.
                  </td>
                </tr>
              ) : (
                filtered.map(p => (
                  <tr key={p.id}>
                    <td>
                      <span
                        className="city-tag"
                        style={{ backgroundColor: p.cityColor }}
                      >
                        {p.cityName}, {p.cityState}
                      </span>
                      <div className="permit-addr">{p.address}</div>
                      {p.permitType && (
                        <div className="permit-type">{p.permitType}</div>
                      )}
                    </td>
                    <td>
                      <div className="desc-text">{p.description || '—'}</div>
                      {p.matchedKeywords.length > 0 && (
                        <div style={{ marginTop: 4 }}>
                          {p.matchedKeywords.map(kw => (
                            <span key={kw} className="kw-match">{kw}</span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="contact-block">
                        {p.contractor ? (
                          <span className="contact-name">{p.contractor}</span>
                        ) : (
                          <span className="contact-none">No contractor listed</span>
                        )}
                        {p.phone ? (
                          <a href={`tel:${p.phone}`} className="contact-phone">{p.phone}</a>
                        ) : (
                          <span className="contact-none">Look up via Google</span>
                        )}
                      </div>
                    </td>
                    <td className="hide-mobile">
                      <span className="cost-val">{p.cost || '—'}</span>
                    </td>
                    <td>
                      <span className="date-val">{p.date || '—'}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <a
                          href={GoogleMapsUrl(p.fullAddress)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn"
                          style={{ fontSize: 11, padding: '3px 8px' }}
                        >
                          <ExternalIcon /> Map
                        </a>
                        <a
                          href={`https://www.google.com/search?q=${encodeURIComponent(p.address + ' ' + p.cityName + ' ' + p.cityState)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn"
                          style={{ fontSize: 11, padding: '3px 8px' }}
                        >
                          <ExternalIcon /> Search
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="footer-row">
          <span className="result-count">
            {!loading && `${filtered.length} permits across ${activeCities.length} cities`}
          </span>
          <button className="btn" onClick={exportCSV} disabled={loading || !filtered.length}>
            <DownloadIcon />
            Export CSV
          </button>
        </div>
      </main>
    </>
  )
}

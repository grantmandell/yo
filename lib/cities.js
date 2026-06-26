// City configurations for building permit APIs
export const CITIES = [
  {
    id: 'chicago',
    name: 'Chicago',
    state: 'IL',
    color: '#185FA5',
    endpoint: 'https://data.cityofchicago.org/resource/ydr8-5enu.json',
    descField: 'work_description',
    addressField: 'street_number',
    addressFields: ['street_number', 'street_direction', 'street_name', 'suffix'],
    contractorField: 'contact_1_name',
    phoneField: 'contact_1_phone',
    dateField: 'issue_date',
    costField: 'reported_cost',
    permitTypeField: 'permit_type',
    idField: 'id',
  },
  {
    id: 'nyc',
    name: 'New York City',
    state: 'NY',
    color: '#993C1D',
    endpoint: 'https://data.cityofnewyork.us/resource/ipu4-2q9a.json',
    descField: 'job_description',
    addressFields: ['house__', 'street_name'],
    contractorField: 'applicant_s_last_name',
    phoneField: 'applicant_s_phone__',
    dateField: 'approved_date',
    costField: 'initial_cost',
    permitTypeField: 'job_type',
    idField: 'job__',
  },
  {
    id: 'austin',
    name: 'Austin',
    state: 'TX',
    color: '#3B6D11',
    endpoint: 'https://data.austintexas.gov/resource/3syk-w9eu.json',
    descField: 'work_description',
    addressFields: ['original_address1'],
    contractorField: 'contractor_company_name',
    phoneField: 'contractor_phone',
    dateField: 'issued_date',
    costField: 'total_valuation',
    permitTypeField: 'permit_type_desc',
    idField: 'permit_num',
  },
  {
    id: 'sf',
    name: 'San Francisco',
    state: 'CA',
    color: '#534AB7',
    endpoint: 'https://data.sfgov.org/resource/i98e-djp9.json',
    descField: 'description',
    addressFields: ['street_number', 'street_name'],
    contractorField: 'contractor',
    phoneField: null,
    dateField: 'filed_date',
    costField: 'estimated_cost',
    permitTypeField: 'permit_type_definition',
    idField: 'permit_number',
  },
  {
    id: 'seattle',
    name: 'Seattle',
    state: 'WA',
    color: '#085041',
    endpoint: 'https://data.seattle.gov/resource/uyyd-8gak.json',
    descField: 'description',
    addressFields: ['address'],
    contractorField: 'applicant_name',
    phoneField: null,
    dateField: 'application_date',
    costField: 'value',
    permitTypeField: 'permit_type',
    idField: 'permit_number',
  },
]

export const KEYWORDS = [
  'hydraulic',
  'press',
  'stamping',
  'manufacturing',
  'industrial',
  'machine shop',
  'fabrication',
  'crane',
  'compressor',
  'injection mold',
  'conveyor',
  'cnc',
  'lathe',
  'forklift',
  'lift equipment',
]

export const DEFAULT_KEYWORDS = ['hydraulic', 'press', 'manufacturing', 'industrial', 'fabrication']

function buildWhereClause(city, keywords) {
  const desc = city.descField
  const conditions = keywords.map(k => `upper(${desc}) LIKE upper('%${k}%')`).join(' OR ')
  return conditions
}

export async function fetchCityPermits(city, keywords, limit = 50) {
  try {
    const where = buildWhereClause(city, keywords)
    const dateField = city.dateField
    const params = new URLSearchParams({
      '$where': where,
      '$order': `${dateField} DESC`,
      '$limit': String(limit),
    })
    const url = `${city.endpoint}?${params}`
    const res = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(12000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()

    return data.map(r => normalizePermit(r, city))
  } catch (e) {
    console.error(`${city.name} fetch failed:`, e.message)
    return { error: e.message, city: city.id }
  }
}

function normalizePermit(raw, city) {
  // Build address string
  let address = ''
  if (city.id === 'chicago') {
    address = [raw.street_number, raw.street_direction, raw.street_name, raw.suffix]
      .filter(Boolean).join(' ')
  } else if (city.id === 'nyc') {
    address = [raw['house__'], raw.street_name].filter(Boolean).join(' ')
  } else if (city.id === 'austin') {
    address = raw.original_address1 || ''
  } else if (city.id === 'sf') {
    address = [raw.street_number, raw.street_name].filter(Boolean).join(' ')
  } else if (city.id === 'seattle') {
    address = raw.address || ''
  }

  const desc = raw[city.descField] || ''
  const contractor = raw[city.contractorField] || ''
  const phone = city.phoneField ? (raw[city.phoneField] || '') : ''
  const date = raw[city.dateField] || ''
  const cost = raw[city.costField] || ''
  const permitType = raw[city.permitTypeField] || ''
  const id = raw[city.idField] || ''

  return {
    id: `${city.id}-${id}`,
    cityId: city.id,
    cityName: city.name,
    cityState: city.state,
    cityColor: city.color,
    address: address || 'Address not listed',
    fullAddress: `${address}, ${city.name}, ${city.state}`,
    description: desc,
    contractor: contractor,
    phone: phone,
    date: date ? date.split('T')[0] : '',
    cost: cost ? `$${Number(cost).toLocaleString()}` : '',
    permitType: permitType,
    rawId: id,
    matchedKeywords: DEFAULT_KEYWORDS.filter(k =>
      desc.toLowerCase().includes(k.toLowerCase())
    ),
  }
}

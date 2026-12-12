
const API_BASE_URL = 'https://rxnav.nlm.nih.gov/REST'

export async function searchMedicines(query) {
  const searchTerm = query.trim()

  if (!searchTerm) return []

  const url = `${API_BASE_URL}/drugs.json?name=${encodeURIComponent(searchTerm)}`

  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Medicine API error: ${response.status}`)
  }

  const data = await response.json()

  const groups = data?.drugGroup?.conceptGroup ?? []

  const medicines = groups.flatMap((group) =>
    (group.conceptProperties ?? []).map((medicine) => ({
      id: medicine.rxcui,
      name: medicine.name,
    }))
  )

  return medicines
}

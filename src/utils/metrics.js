export function toNullableNumber(value) {
  if (value === null || value === undefined || value === '') return null

  const parsed = Number(String(value).replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

export function toNullableInteger(value) {
  const parsed = toNullableNumber(value)
  return parsed === null ? null : Math.round(parsed)
}

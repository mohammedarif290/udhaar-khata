export const MAX = 999_999_999_999

export function amount(value: string) {
  if (!/^\d+(\.\d{0,2})?$/.test(value)) return 0
  const [whole, fraction = ''] = value.split('.')
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(paise) && paise > 0 && paise <= MAX ? paise : 0
}

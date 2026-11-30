import { ledger, money, type Customer, type Entry } from './data'
import type { T } from './ui'
export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  const segments = Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text.replace(/\s+/g, ' ')), item => item.segment) : Array.from(text.replace(/\s+/g, ' '))
  for (const segment of segments) {
    if (line && ctx.measureText(line + segment).width > width) { lines.push(line); line = '' }
    line += segment
  }
  return [...lines, line]
}
export async function shareLedger(customer: Customer, entries: Entry[], t: T) {
  const all = ledger(entries)
  const canvas = document.createElement('canvas')
  canvas.width = 900
  const ctx = canvas.getContext('2d')!
  const files: File[] = []
  for (let start = 0; start < Math.max(1, all.length); start += 40) {
    ctx.font = '24px sans-serif'
    const rows = all.slice(start, start + 40).map(e => ({ e, lines: e.note ? wrap(ctx, e.note, 790) : [] }))
    canvas.height = 218 + rows.reduce((h, row) => h + 84 + row.lines.length * 31, 0)
    ctx.fillStyle = '#f5f7f3'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#164d42'; ctx.font = 'bold 42px sans-serif'; ctx.fillText(t('app'), 48, 70)
    ctx.font = '28px sans-serif'; ctx.fillText(customer.name, 48, 119, 800)
    ctx.font = '24px sans-serif'; ctx.fillText(t('balance') + '  ' + money(all[0]?.running ?? 0), 48, 161)
    ctx.textAlign = 'right'; ctx.fillText(String(start / 40 + 1), 852, 70); ctx.textAlign = 'left'
    let y = 218
    for (const { e, lines } of rows) {
      ctx.fillStyle = '#164d42'; ctx.fillText(e.date + '   ' + t(e.kind) + '   ' + money(e.paise), 48, y)
      ctx.textAlign = 'right'; ctx.fillText(money(e.running), 852, y); ctx.textAlign = 'left'
      for (const line of lines) { y += 31; ctx.fillText(line, 48, y) }
      ctx.fillStyle = '#dce5dc'; ctx.fillRect(48, y + 22, 804, 1); y += 84
    }
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve))
    if (!blob) throw Error('imageError')
    files.push(new File([blob], `udhaar-ledger-${start / 40 + 1}.png`, { type: 'image/png' }))
  }
  if (navigator.userActivation?.isActive && navigator.canShare?.({ files })) await navigator.share({ files })
  else for (const file of files) download(file, file.name)
}



// Saving files works two ways:
//  - inside the claude.ai artifact viewer, through the platform "downloads" capability (viewer confirms);
//  - anywhere else (local dev / opened as a file), through a normal browser download.
type DL = { save: (r: { filename: string; data: string }) => Promise<{ status: string }> }
type W = { claude?: { use?: (n: string) => Promise<DL | null> } }

let dlPromise: Promise<DL | null> | null = null
function getDownloads(): Promise<DL | null> {
  const c = (window as unknown as W).claude
  if (!c?.use) return Promise.resolve(null)
  if (!dlPromise) dlPromise = c.use('downloads').catch(() => null)
  return dlPromise
}

export async function saveFile(filename: string, data: string, mime: string): Promise<'saved' | 'declined' | 'started' | 'failed'> {
  const dl = await getDownloads()
  if (dl) {
    try { await dl.save({ filename, data }); return 'saved' } catch (e) {
      const code = (e as { code?: string })?.code
      if (code === 'declined') return 'declined'
      // fall through to a normal download attempt
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([data], { type: mime }))
    const a = document.createElement('a')
    a.href = url; a.download = filename
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    return 'started'
  } catch { return 'failed' }
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}

import { useEffect, useState } from 'react'
import { GUIDES, savedAsset, useOffline } from '../lib/offline'
import { getDocument, listDocuments, removeDocument, saveDocument, type DocumentInfo } from '../lib/privateDocuments'
import { Button, Section } from './ui'

export function SavedDocuments() {
  const offline = useOffline()
  const [files, setFiles] = useState<DocumentInfo[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<{ url: string; name: string; type: string } | null>(null)
  const refresh = async () => { try { setFiles(await listDocuments()) } catch (e) { setMessage(e instanceof Error ? e.message : 'Document storage unavailable.') } }
  useEffect(() => { void refresh() }, [])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url) }, [preview])
  const show = (blob: Blob, name: string, type: string) => setPreview({ url: URL.createObjectURL(blob), name, type })
  async function openGuide(id: string) {
    try {
      const guide = GUIDES.find((g) => g.id === id)!
      const response = await savedAsset(guide)
      if (!response) throw new Error('Download this guide first while connected.')
      show(await response.blob(), guide.title + '.pdf', 'application/pdf')
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Could not open guide.') }
  }
  async function openPrivate(id: string) {
    try {
      const doc = await getDocument(id)
      if (!doc) throw new Error('This file is no longer saved.')
      show(doc.blob, doc.name, doc.type)
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Could not open file.') }
  }
  return <>
    <Section title="Official park guides">
      <p className="mb-3 text-sm">Six NPS PDFs: park roads, hiking trails, surrounding area, and your three campgrounds. Saved copies open without service. Download them using the button above.</p>
      <ul className="space-y-2 text-sm">{GUIDES.map((g) => <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2"><span>{g.title} · {(g.bytes / 1e6).toFixed(1)} MB</span><Button size="sm" disabled={!offline.savedIds.includes(g.id)} onClick={() => { void openGuide(g.id) }}>{offline.savedIds.includes(g.id) ? 'Open saved PDF' : 'Not downloaded'}</Button></li>)}</ul>
      <p className="mt-3 text-xs text-muted">Downloaded from <a className="underline" href="https://www.nps.gov/grsm/planyourvisit/maps.htm" target="_blank" rel="noreferrer">NPS Maps</a> on December 1, 2026. Map publication dates vary. These are reference maps, not live closure reports.</p>
    </Section>
    <Section title="Your reservations & screenshots">
      <p className="mb-3 text-sm">Add campsite confirmations, your site numbers, parking tag or other trip documents. Files stay in this browser on this device; they are not uploaded to GitHub or shared with anyone. This does not make or verify a reservation.</p>
      <label className="block text-sm font-semibold">Add PDF or screenshot<input className="mt-2 block w-full text-sm" aria-label="Add PDF or screenshot" type="file" accept="application/pdf,image/png,image/jpeg,image/webp,.pdf,.png,.jpg,.jpeg,.webp" multiple disabled={busy} onChange={async (e) => {
        const input = e.currentTarget, selected = Array.from(input.files || [])
        setBusy(true); setMessage('Saving documents…')
        try { for (const file of selected) await saveDocument(file); setMessage(`${selected.length} document(s) saved on this device.`) }
        catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save documents.') }
        finally { input.value = ''; setBusy(false); await refresh() }
      }} /></label>
      {files.length === 0 && <p className="mt-3 text-sm text-muted">No personal documents saved yet.</p>}
      <ul className="mt-3 space-y-2 text-sm">{files.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-2 rounded border border-line p-2"><span className="min-w-0 flex-1 break-words">{f.name} · {(f.bytes / 1e6).toFixed(1)} MB</span><Button size="sm" onClick={() => { void openPrivate(f.id) }}>Open document</Button><Button size="sm" disabled={busy} onClick={async () => { try { await removeDocument(f.id); await refresh() } catch { setMessage('Could not remove document.') } }}>Remove document</Button></li>)}</ul>
      <p className="mt-3 text-xs text-muted">Up to 20 files, 20 MB each, 100 MB total. Personal files are separate from Trip controls exports. Keep the originals in Files or Photos too; clearing website data can remove these copies.</p>
      <p role="status" aria-live="polite" className="mt-2 text-sm">{message}</p>
    </Section>
    {preview && <Section title={preview.name} actions={<Button onClick={() => setPreview(null)}>Close document</Button>}>
      <div className="mb-3 flex flex-wrap gap-3 text-sm"><a className="underline" href={preview.url} target="_blank" rel="noreferrer">Open full document</a><a className="underline" href={preview.url} download={preview.name}>Save a copy in Files</a></div>
      {preview.type === 'application/pdf' ? <iframe title={preview.name} src={preview.url} className="h-[65vh] w-full border border-line" /> : <img src={preview.url} alt={preview.name} className="max-h-[70vh] max-w-full object-contain" />}
    </Section>}
  </>
}

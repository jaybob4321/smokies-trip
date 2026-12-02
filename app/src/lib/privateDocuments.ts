export interface PrivateDocument { id: string; name: string; type: string; bytes: number; addedAt: string; blob: Blob }
export type DocumentInfo = Omit<PrivateDocument, 'blob'>
interface StoredDocument extends DocumentInfo { data?: ArrayBuffer; blob?: Blob }

async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('smokies-private-documents-v1', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('documents', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(new Error('Document storage is unavailable. Save a copy in Files instead.'))
    request.onblocked = () => reject(new Error('Close other planner windows and try again.'))
  })
}

async function read<T>(operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('documents', 'readonly')
      const request = operation(tx.objectStore('documents'))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error('Could not read saved documents.'))
    })
  } finally { db.close() }
}

export async function listDocuments(): Promise<DocumentInfo[]> {
  return (await read<StoredDocument[]>((store) => store.getAll())).map(({ blob: _blob, data: _data, ...info }) => info).sort((a, b) => a.addedAt.localeCompare(b.addedAt))
}
export async function getDocument(id: string): Promise<PrivateDocument | undefined> {
  const item = await read<StoredDocument | undefined>((store) => store.get(id))
  if (!item) return
  return { id: item.id, name: item.name, type: item.type, bytes: item.bytes, addedAt: item.addedAt, blob: item.blob || new Blob([item.data!], { type: item.type }) }
}

async function write(operation: (store: IDBObjectStore) => void) {
  const db = await database()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('documents', 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onerror = tx.onabort = () => reject(new Error(`Could not save the document${tx.error ? ` (${tx.error.name})` : ''}. Check free storage and try again.`))
      operation(tx.objectStore('documents'))
    })
  } finally { db.close() }
}

export async function saveDocument(file: File) {
  if (file.size > 20_000_000 || file.size === 0) throw new Error('Choose a PDF or screenshot smaller than 20 MB.')
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const text = new TextDecoder().decode(header)
  const type = text.startsWith('%PDF-') ? 'application/pdf' : header[0] === 137 && text.slice(1, 4) === 'PNG' ? 'image/png' : header[0] === 255 && header[1] === 216 ? 'image/jpeg' : text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP' ? 'image/webp' : ''
  if (!type) throw new Error('Use a PDF, PNG, JPG or WebP screenshot. Export other image formats as JPG first.')
  const existing = await listDocuments()
  if (existing.length >= 20 || existing.reduce((n, f) => n + f.bytes, 0) + file.size > 100_000_000) throw new Error('Document storage limit reached (20 files / 100 MB). Remove an old file or save it in Files.')
  // Store plain binary data, then create a Blob only for viewing. This avoids
  // browser-specific failures serializing file-backed Blobs into IndexedDB.
  const item: StoredDocument = { id: crypto.randomUUID(), name: file.name, type, bytes: file.size, addedAt: new Date().toISOString(), data: await file.arrayBuffer() }
  await write((store) => { store.put(item) })
}
export const removeDocument = (id: string) => write((store) => { store.delete(id) })

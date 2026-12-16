import type { Document } from './corpus';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('margen', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('library');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function library(value?: Document[]): Promise<Document[] | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('library', value ? 'readwrite' : 'readonly');
    const store = transaction.objectStore('library');
    const request = value ? store.put(value, 'documents') : store.get('documents');
    transaction.oncomplete = () => { db.close(); resolve(value ?? request.result); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
}

export function validateDocuments(value: unknown): value is Document[] {
  return Array.isArray(value) && value.length <= 30 && value.every(item => item &&
    typeof item.id === 'string' && typeof item.title === 'string' && typeof item.text === 'string' &&
    typeof item.origin === 'string' && item.text.length <= 200_000 && item.title.length <= 200) &&
    new Set(value.map(item => item.id)).size === value.length;
}

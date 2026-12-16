import './style.css';
import { examples, type Document } from './corpus';
import { chunkDocuments, retrieve, messagesFor, type Match } from './retrieval';
import { library, validateDocuments } from './storage';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let documents = examples.map(item => ({ ...item }));
let matches: Match[] = [];
let worker: Worker | undefined;
let loaded = false;
let busy = false;
let activeDocument = '';
let lastQuestion = '';
let began = 0;
let toastTimer: ReturnType<typeof setTimeout>;

function toast(message: string) {
  $('toast').textContent = message; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 6500);
}

function showDocument(id: string) {
  const item = documents.find(item => item.id === id);
  if (!item) return;
  activeDocument = id;
  $('document-title').textContent = item.title;
  $('document-origin').textContent = item.origin;
  $('document-text').textContent = item.text;
  $<HTMLDialogElement>('document-dialog').showModal();
}

function renderLibrary() {
  $('document-count').textContent = String(documents.length);
  $('passage-count').textContent = `${chunkDocuments(documents).length} fragmentos disponibles`;
  $('document-list').replaceChildren(...documents.map(item => {
    const button = document.createElement('button'); button.className = 'document-row';
    const icon = document.createElement('span'); icon.className = 'document-icon'; icon.ariaHidden = 'true';
    const title = document.createElement('span'); title.textContent = item.title;
    const size = document.createElement('small'); size.textContent = `${chunkDocuments([item]).length} fragmentos · ${Math.ceil(item.text.length / 1024)} KB`;
    title.append(size); button.append(icon, title);
    button.onclick = () => showDocument(item.id); return button;
  }));
}

async function save(next: Document[]) {
  await library(next);
  documents = next; renderLibrary();
  $('answer-section').hidden = true; $('evidence-section').hidden = true; $('empty-desk').hidden = false;
  matches = []; $('storage-status').textContent = 'Guardado en este navegador';
}

function setBusy(value: boolean) {
  busy = value;
  $<HTMLButtonElement>('ask').disabled = value;
  $<HTMLButtonElement>('load-model').disabled = value || loaded;
  $('cancel').hidden = !value;
  for (const id of ['upload', 'import', 'delete-document']) ($<HTMLInputElement>(id)).disabled = value;
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./model.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = event => {
    const message = event.data;
    if (message.type === 'progress') {
      const p = message.progress;
      $('model-status').textContent = p.status === 'progress' ? `Descargando ${p.file ?? 'modelo'} · ${Math.round(p.progress ?? 0)} %` : 'Preparando el modelo…';
      if (p.status === 'progress') { $('model-progress').hidden = false; $<HTMLProgressElement>('model-progress').value = p.progress ?? 0; }
    } else if (message.type === 'ready') {
      loaded = true; setBusy(false); $('load-model').textContent = 'Modelo listo'; $('model-status').textContent = 'Qwen3 · generación en este navegador'; $('model-progress').hidden = true;
      $('query-status').textContent = 'El modelo está listo para responder con tus documentos.';
    } else if (message.type === 'token') {
      $('answer').textContent = message.text;
    } else if (message.type === 'done') {
      $('answer').textContent = message.text; $('answer-kind').textContent = 'Generada con contexto';
      $('query-status').textContent = `Respuesta generada en ${((performance.now() - began) / 1000).toFixed(1)} s. Comprueba las fuentes.`;
      $('download-answer').hidden = false; setBusy(false);
    } else if (message.type === 'error') {
      console.error('Motor de generación:', message.message);
      fail('No se pudo ejecutar el modelo. Comprueba la conexión y la memoria disponible. Puedes seguir consultando los fragmentos.');
    }
  };
  worker.onerror = () => fail('El motor se detuvo. Puedes reactivarlo o consultar los fragmentos.');
  return worker;
}

function fail(message: string) {
  worker?.terminate(); worker = undefined; loaded = false; setBusy(false);
  $('model-progress').hidden = true; $('load-model').textContent = 'Reintentar carga del modelo';
  $('model-status').textContent = message; $('query-status').textContent = message;
  if (!$('answer-section').hidden) $('answer-kind').textContent = 'Generación interrumpida';
  toast(message);
}

$('load-model').onclick = () => {
  if (busy || loaded) return;
  setBusy(true); $('model-status').textContent = 'Iniciando descarga…';
  $('query-status').textContent = 'Preparando el modelo. La primera descarga puede tardar varios minutos.';
  getWorker().postMessage({ type: 'load' });
};
$('cancel').onclick = () => fail('Proceso detenido. Los documentos se conservan.');

function renderMatches() {
  $('matches').replaceChildren(...matches.map((item, i) => {
    const card = document.createElement('article'); card.className = 'match';
    const heading = document.createElement('div'); heading.className = 'match-title';
    const ref = document.createElement('span'); ref.className = 'reference'; ref.textContent = `[${i + 1}]`;
    const title = document.createElement('button'); title.textContent = item.title; title.onclick = () => showDocument(item.documentId);
    const body = document.createElement('p'); body.textContent = item.text;
    const meta = document.createElement('small'); meta.textContent = `Fragmento ${item.position + 1} · BM25 ${item.score.toFixed(2)}`;
    heading.append(ref, title); card.append(heading, body, meta); return card;
  }));
}

$('query-form').onsubmit = event => {
  event.preventDefault(); if (busy) return;
  const question = $<HTMLTextAreaElement>('question').value.trim();
  if (!question || question.length > 600) return;
  lastQuestion = question; began = performance.now();
  matches = retrieve(question, chunkDocuments(documents));
  $('empty-desk').hidden = true; $('answer-section').hidden = false;
  $('answer').textContent = ''; $('download-answer').hidden = true;
  $('evidence-section').hidden = !matches.length;
  $('retrieval-time').textContent = `${matches.length} resultados · ${(performance.now() - began).toFixed(1)} ms`;
  renderMatches();
  if (!matches.length) {
    $('answer').textContent = 'No encuentro esa información en los documentos. Prueba con otros términos o añade una fuente.';
    $('answer-kind').textContent = 'Sin evidencia'; $('generation-note').hidden = true;
    $('query-status').textContent = 'Sin coincidencias relevantes; no se envió la pregunta al modelo.';
  } else if (!loaded) {
    $('answer').textContent = 'Encontré estos fragmentos. Activa el modelo y vuelve a consultar para generar una respuesta.';
    $('answer-kind').textContent = 'Solo recuperación'; $('generation-note').hidden = true;
    $('query-status').textContent = 'Fragmentos recuperados. Puedes abrir cada documento para leerlo completo.';
  } else {
    $('answer-kind').textContent = 'Generando…'; $('generation-note').hidden = false;
    $('query-status').textContent = 'El modelo está leyendo los fragmentos recuperados…';
    setBusy(true); getWorker().postMessage({ type: 'generate', messages: messagesFor(question, matches) });
  }
};

document.querySelectorAll<HTMLButtonElement>('.suggestions button').forEach(button => {
  button.onclick = () => { $<HTMLTextAreaElement>('question').value = button.textContent; $<HTMLTextAreaElement>('question').focus(); };
});
$('close-document').onclick = () => $<HTMLDialogElement>('document-dialog').close();
$('delete-document').onclick = async () => {
  if (busy) return;
  if (!confirm('¿Eliminar este documento de tu biblioteca?')) return;
  try { await save(documents.filter(item => item.id !== activeDocument)); $<HTMLDialogElement>('document-dialog').close(); }
  catch { toast('No se pudo guardar el cambio. El documento se conserva.'); }
};
$('upload').onchange = async () => {
  const input = $<HTMLInputElement>('upload');
  try {
    const files = [...(input.files ?? [])];
    if (documents.length + files.length > 30) throw Error('La biblioteca admite hasta 30 documentos.');
    const added: Document[] = [];
    for (const file of files) {
      if (!/\.(txt|md)$/i.test(file.name) || file.size > 200_000) throw Error('Usa archivos TXT o Markdown de hasta 200 KB.');
      const text = (await file.text()).trim();
      if (!text || text.includes('\0')) throw Error('El archivo debe contener texto legible.');
      added.push({ id: crypto.randomUUID(), title: file.name.replace(/\.(txt|md)$/i, '').slice(0, 200), text, origin: 'Documento añadido a tu biblioteca' });
    }
    await save([...documents, ...added]); toast('Documentos añadidos a la biblioteca.');
  } catch (error) { toast(error instanceof Error ? error.message : 'No se pudo guardar el documento.'); }
  input.value = '';
};

function download(name: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('export').onclick = () => download('margen-biblioteca.json', JSON.stringify(documents, null, 2), 'application/json');
$('import').onchange = async () => {
  const input = $<HTMLInputElement>('import'); const file = input.files?.[0];
  if (!file) return;
  try {
    if (file.size > 6_500_000) throw Error('La copia supera 6,5 MB.');
    const data: unknown = JSON.parse(await file.text());
    if (!validateDocuments(data)) throw Error('La copia no tiene el formato de biblioteca de Margen.');
    if (confirm('¿Reemplazar la biblioteca con esta copia?')) { await save(data); toast('Biblioteca importada.'); }
  } catch (error) { toast(error instanceof Error ? error.message : 'No se pudo importar la biblioteca.'); }
  input.value = '';
};
$('download-answer').onclick = () => download('margen-consulta.txt', `PREGUNTA\n${lastQuestion}\n\nRESPUESTA GENERADA\n${$('answer').textContent}\n\nFUENTES RECUPERADAS\n${matches.map((m, i) => `[${i + 1}] ${m.title}\n${m.text}`).join('\n\n')}\n\nGenerado por un modelo de lenguaje. Verifica las fuentes.`, 'text/plain');

try {
  const saved = await library();
  if (validateDocuments(saved)) documents = saved;
  else await library(documents);
} catch { $('storage-status').textContent = 'Almacenamiento no disponible. Exporta una copia antes de cerrar.'; }
renderLibrary();

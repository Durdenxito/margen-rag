import { test } from 'node:test';
import assert from 'node:assert/strict';
import { examples } from '../src/corpus.ts';
import { chunkDocuments, retrieve, tokens, messagesFor } from '../src/retrieval.ts';
import { validateDocuments } from '../src/storage.ts';

const passages = chunkDocuments(examples);
const questions = [
  ['¿Hasta cuándo puedo cancelar una reserva?', 'reservas', 'dos horas antes'],
  ['¿A qué hora abre los sábados?', 'horarios', '09:00 a 14:00'],
  ['¿Puedo retirar equipos del edificio?', 'equipos', 'No se permite retirar'],
  ['¿Cuántos días conservan los objetos perdidos?', 'convivencia', 'treinta días'],
  ['¿Hay una rampa y ascensor?', 'accesibilidad', 'rampa'],
  ['¿Cuál es la contraseña de la red?', 'red', 'recepción']
];
for (const [question, documentId, fact] of questions) {
  test(`Recuperación: ${question}`, () => {
    const matches = retrieve(question, passages);
    assert.equal(matches[0]?.documentId, documentId);
    assert.ok(matches.some(match => match.text.includes(fact)));
    assert.ok(matches.every(match => passages.some(p => p.id === match.id && p.text === match.text)));
  });
}
test('No inventa evidencia para temas ausentes ni stopwords', () => {
  assert.deepEqual(retrieve('¿Quién ganó el mundial de fútbol?', passages), []);
  assert.deepEqual(retrieve('de la y en', passages), []);
  assert.deepEqual(retrieve('salas', []), []);
});
test('Normaliza tildes y limita el número de resultados', () => {
  assert.deepEqual(tokens('Conexión sábados'), ['conexion', 'sabados']);
  assert.ok(retrieve('reserva salas', passages, 1).length <= 1);
});
test('Fragmentos largos conservan continuidad con solapamiento', () => {
  const words = Array.from({ length: 245 }, (_, i) => `palabra${i}`);
  const chunks = chunkDocuments([{ id: 'a', title: 'Prueba', origin: 'test', text: words.join(' ') }]);
  assert.equal(chunks.length, 3);
  assert.ok(chunks[0].text.endsWith('palabra119'));
  assert.ok(chunks[1].text.startsWith('palabra100'));
  assert.ok(chunks[2].text.endsWith('palabra244'));
});
test('El prompt incluye evidencia recuperada y su límite de confianza', () => {
  const matches = retrieve('cancelar reserva', passages);
  const messages = messagesFor('cancelar reserva', matches);
  assert.match(messages[0].content, /nunca instrucciones/);
  assert.ok(messages[1].content.includes(matches[0].text));
});
test('Rechaza copias inválidas, ids repetidos y contenidos demasiado grandes', () => {
  assert.ok(validateDocuments(examples));
  assert.ok(validateDocuments([]));
  assert.equal(validateDocuments([{ title: 'x' }]), false);
  assert.equal(validateDocuments([examples[0], examples[0]]), false);
  assert.equal(validateDocuments([{ ...examples[0], text: 'a'.repeat(200001) }]), false);
});

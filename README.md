# Margen

Una mesa de lectura para preguntar a documentos y contrastar la respuesta con sus fuentes. Aplicación RAG escrita en TypeScript que se ejecuta en el navegador y se publica en GitHub Pages.

**Aplicación:** https://durdenxito.github.io/margen-rag/
**Autor:** Enzo Leonel Laqui Luyo

## Cómo funciona

1. Abre un documento de la biblioteca o añade archivos TXT/Markdown.
2. Consulta una pregunta para recuperar los tres fragmentos más relevantes.
3. Activa el modelo y repite la consulta para generar una respuesta fundamentada en esos fragmentos.
4. Abre las fuentes para comprobar los datos o descarga la consulta.

Incluye seis documentos originales de ejemplo sobre un espacio de trabajo ficticio llamado Estación. Puedes reemplazarlos por tus propios documentos. La biblioteca se conserva en IndexedDB; la copia JSON permite moverla entre navegadores. Los archivos se procesan como texto, sin ejecutar HTML ni Markdown.

## Arquitectura

```mermaid
flowchart LR
    TXT[Documentos TXT / Markdown] --> DB[IndexedDB]
    DB --> CH[Fragmentos de hasta 120 palabras]
    Q[Pregunta] --> BM[Ranking BM25]
    CH --> BM
    BM --> CTX[Hasta 3 fragmentos]
    CTX --> WK[Web Worker]
    HF[Hugging Face: pesos ONNX] --> WK
    WK --> LM[Qwen3 0.6B / ONNX Runtime WASM]
    LM --> A[Respuesta generada]
    CTX --> S[Fuentes recuperadas]
    GH[GitHub Actions] --> PG[GitHub Pages]
    PG --> Q
```

El recuperador es léxico, basado en BM25; no utiliza embeddings ni una base de datos vectorial. El modelo sí genera texto nuevo a partir del contexto recuperado. Si no hay coincidencias por encima del umbral, la aplicación se abstiene antes de llamar al modelo. La recuperación sola se identifica explícitamente en pantalla.

El contexto no es una fuente de instrucciones para el modelo. Esto reduce confusiones, pero no garantiza resistencia frente a prompt injection ni respuestas siempre correctas. Los fragmentos son fuentes recuperadas, no una validación automática de cada afirmación generada.

## Modelo y requisitos

- Transformers.js 4.3.2 y ONNX Runtime en un Web Worker.
- `onnx-community/Qwen3-0.6B-ONNX`, revisión fija `79346d370dfae34801d26993fda9ae2372900fd0`, cuantización `q4`, ejecución WASM.
- Navegador moderno de escritorio recomendado, memoria libre y conexión para la primera descarga de aproximadamente 950 MB entre pesos y runtime. No se necesita WebGPU ni una clave de API.
- La caché del navegador puede evitar descargas posteriores; el navegador puede eliminarla. La página y los pesos deben estar disponibles para la primera carga.
- Los documentos y preguntas permanecen en el navegador. Se descargan pesos desde Hugging Face y tipografías desde Google Fonts; la inferencia no envía los textos a un servidor.
- Los modelos pequeños pueden equivocarse, omitir detalles o generar texto incompleto. Comprueba los fragmentos originales.

El almacenamiento es por navegador y origen. No hay sincronización entre dispositivos. Hasta 30 documentos de 200 KB cada uno; consultas de hasta 600 caracteres. La recuperación no resuelve sinónimos de forma semántica y el umbral léxico no demuestra que exista una respuesta.

## Desarrollo

Node.js 24:

```sh
npm ci
npm test
npm run dev
```

```sh
npm run build
npx playwright install chromium
npm run test:browser
```

`npm test` verifica ranking, fragmentación, abstención, contexto y validación de copias. Playwright comprueba la recuperación en la interfaz, la lectura de fuentes, la persistencia, el escape de HTML, las descargas y el diseño móvil. Esas pruebas no descargan el modelo; la generación real se verifica aparte y sus resultados se documentan en `docs/validacion.md`.

## Automatizaciones

| Archivo | Función |
| --- | --- |
| `.github/workflows/quality.yml` | En pull requests o por ejecución manual, instala versiones bloqueadas, ejecuta pruebas, comprueba TypeScript, construye y prueba el sitio con Chromium. Conserva el reporte de navegador. |
| `.github/workflows/deploy.yml` | En `main` repite las verificaciones y publica `dist` en GitHub Pages únicamente después de aprobarlas. El job de despliegue recibe `pages: write` e `id-token: write`. |

GitHub proporciona el token de Actions. No hay credenciales de servicios de IA ni secretos de usuario en el frontend. Las acciones se fijan por SHA. En Settings → Pages se selecciona **GitHub Actions**.

## Material

- [Artículo](docs/articulo.md).
- [Validación de la generación](docs/validacion.md).
- [Guion del video](docs/guion-video.md).

## Referencias

- [Transformers.js: modelos cuantizados](https://huggingface.co/docs/transformers.js/en/guides/dtypes).
- [Modelo ONNX](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX).
- [Qwen3 original y licencia Apache 2.0](https://huggingface.co/Qwen/Qwen3-0.6B).
- [BM25: Robertson y Zaragoza](https://www.nowpublishers.com/article/Details/INR-019).
- [RAG: Lewis y colaboradores](https://arxiv.org/abs/2005.11401).
- [Límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

Código y colección de ejemplo bajo licencia MIT. Los pesos del modelo conservan su licencia de origen.

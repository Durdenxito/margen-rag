---
title: "Margen: una aplicación RAG que funciona en GitHub Pages"
published: false
description: "Recuperación BM25 y generación con Qwen3 dentro del navegador, con documentos persistidos en IndexedDB."
tags: typescript, ai, rag, githubactions
---

## Introducción de la aplicación

Un manual puede contener la respuesta a una pregunta y seguir siendo incómodo de consultar. Para saber cuándo se puede cancelar una reserva, no hace falta leer todas sus reglas. Hace falta encontrar el párrafo adecuado, interpretarlo y poder volver a él.

**Margen** es una mesa de lectura para esa tarea. Permite añadir documentos de texto, formular preguntas y consultar una respuesta generada junto con los fragmentos recuperados. Incluye una biblioteca de ejemplo sobre Estación, un espacio de trabajo ficticio, para probar horarios, préstamos, reservas y convivencia.

El [código es público en GitHub](https://github.com/Durdenxito/margen-rag) y la [aplicación está publicada en GitHub Pages](https://durdenxito.github.io/margen-rag/). Los documentos se guardan en el navegador y el modelo también se ejecuta allí. Pages entrega los archivos de la aplicación; no ejecuta un servidor de inferencia.

## Propósito y herramientas utilizadas

El objetivo es construir una aplicación de **Retrieval-Augmented Generation**, o RAG, y observar por separado sus dos partes: la selección de información y la generación de una respuesta. El modelo recibe un contexto pequeño procedente de los documentos, en lugar de depender únicamente de lo aprendido durante su entrenamiento. El [trabajo de Lewis y colaboradores](https://arxiv.org/abs/2005.11401) presenta esta combinación de recuperación y generación.

Elegí **TypeScript** porque toda la aplicación debía funcionar como un sitio estático. **Vite** empaqueta la interfaz y el Worker. **IndexedDB** conserva la biblioteca, mientras que **BM25** ordena los fragmentos según los términos de la pregunta. BM25 es un método léxico: no necesita calcular embeddings ni mantener una base vectorial. Su formulación y sus límites están descritos por [Robertson y Zaragoza](https://www.nowpublishers.com/article/Details/INR-019).

La generación utiliza **Qwen3-0.6B-ONNX** con pesos ONNX publicados en Hugging Face. **Transformers.js** y **ONNX Runtime** ejecutan el modelo dentro de un Web Worker mediante WebAssembly. Se fija la revisión del modelo para conservar una referencia concreta de los pesos. La [documentación de Transformers.js](https://huggingface.co/docs/transformers.js/en/guides/dtypes) explica la selección de cuantización y dispositivo.

Las pruebas se dividen entre `node:test`, para las funciones de recuperación y validación, y **Playwright**, para las operaciones de la interfaz. **GitHub Actions** ejecuta esas verificaciones antes de publicar.

## Desarrollo

### Preparar una biblioteca que pueda consultarse

La biblioteca inicial contiene seis documentos originales. Cada uno tiene un identificador, título, procedencia y texto. También se admiten archivos TXT o Markdown de hasta 200 KB, con un máximo de treinta documentos. El contenido se muestra mediante `textContent`: escribir HTML en un archivo no lo convierte en código ejecutable.

Los documentos se dividen por párrafos. Los párrafos largos se separan en ventanas de hasta 120 palabras, con veinte palabras de solapamiento. Así se limita el tamaño de cada unidad sin perder por completo la continuidad en los cortes. Los fragmentos conservan el identificador del documento y su posición, lo que permite abrir la fuente completa desde un resultado.

IndexedDB conserva los cambios al recargar la página. Exportar e importar una copia JSON permite mover la biblioteca entre navegadores. Esta persistencia no sincroniza datos entre dispositivos: depende del origen y del almacenamiento de cada navegador.

### Recuperar antes de generar

La pregunta y los fragmentos se normalizan a minúsculas, se eliminan las tildes para la comparación y se descartan palabras frecuentes. BM25 considera la frecuencia de cada término, su presencia en el conjunto de fragmentos y la longitud del texto. Se muestran hasta tres resultados que superen un umbral de puntuación.

Por ejemplo, la pregunta «¿Hasta cuándo puedo cancelar una reserva?» recupera la regla de cancelación. El párrafo establece un plazo de dos horas y describe qué sucede después. El resultado incluye su documento de origen; una persona puede leer la regla completa antes de aceptar la respuesta.

Cuando no hay coincidencias suficientes, la aplicación indica que no encuentra esa información y no llama al modelo. El control evita generar para preguntas claramente ajenas a la biblioteca. No demuestra que toda pregunta con coincidencias tenga respuesta: una puntuación léxica mide relación entre términos, no suficiencia de la evidencia.

### Construir el contexto del modelo

La generación utiliza los dos fragmentos mejor posicionados y una instrucción de responder únicamente con la información proporcionada. La pregunta se trata como una consulta independiente, sin arrastrar respuestas previas como si fueran evidencia.

```ts
const passages = chunkDocuments(documents);
const matches = retrieve(question, passages);

if (matches.length) {
  worker.postMessage({
    type: 'generate',
    messages: messagesFor(question, matches),
  });
}
```

El Worker mantiene el modelo cargado y envía el texto a medida que se genera. La interfaz queda disponible para mostrar el progreso y detener el proceso. Si la descarga o la ejecución falla, conserva los documentos y permite seguir leyendo los fragmentos.

La activación es explícita porque la primera descarga de pesos es grande. Después el navegador puede reutilizar la caché, aunque puede eliminarla cuando necesite espacio. Los textos de la biblioteca no se envían a una API de generación. La red se utiliza para obtener los recursos del sitio, las tipografías y los pesos del modelo.

Una instrucción que diferencia contexto e instrucciones ayuda a delimitar la tarea, pero no elimina el riesgo de prompt injection. Tampoco garantiza que un modelo pequeño mantenga cada cifra. Por eso Margen muestra las fuentes recuperadas como una parte central de la consulta y permite descargar la respuesta junto con ellas.

### Comprobar el comportamiento

La suite verifica seis preguntas con documentos y hechos esperados: cancelaciones, horarios, equipos, objetos perdidos, accesibilidad y red. Además comprueba el rechazo de preguntas ajenas a la biblioteca, la fragmentación con solapamiento, la normalización de tildes, la construcción del contexto y la validación de las copias.

Las pruebas de Playwright recorren la interfaz real: recuperan información, abren una fuente, añaden un documento, recargan la página y comprueban su persistencia. También verifican que un texto con HTML se muestre sin ejecutarse, que una biblioteca vacía no se repueble al recargar y que la vista móvil no desborde horizontalmente.

Estas verificaciones detectan errores que alteran la información entregada al modelo o hacen perder documentos. La generación se comprueba por separado con los pesos reales y preguntas concretas; los registros están en [la validación del proyecto](https://github.com/Durdenxito/margen-rag/blob/main/docs/validacion.md). Aprobar las pruebas de recuperación no significa que todas las respuestas generadas sean correctas.

### Publicar mediante automatización

`quality.yml` comprueba los cambios propuestos. `deploy.yml` ejecuta las mismas verificaciones cuando cambia `main`, genera `dist` y prueba el sitio construido con Chromium. Solo después un segundo job publica el artefacto en GitHub Pages.

El job de construcción tiene acceso de lectura al repositorio. El despliegue recibe los permisos de Pages y el identificador OIDC que necesita la acción oficial. Las acciones se fijan por SHA y `npm ci` utiliza el archivo de versiones bloqueadas. No se añade una clave de un proveedor de IA al frontend.

## Conclusiones

Margen muestra que una aplicación RAG pequeña puede funcionar en un alojamiento estático. El navegador conserva los documentos, calcula el ranking y ejecuta un modelo generativo. El coste de esa decisión se nota en la descarga inicial, el consumo de memoria y la velocidad de respuesta del equipo.

BM25 resulta adecuado para una biblioteca breve con términos reconocibles, pero puede perder preguntas formuladas mediante sinónimos. La generación tampoco convierte un fragmento relevante en una respuesta necesariamente correcta. Conservar las fuentes visibles permite comprobar lo que el modelo dice y distinguir una recuperación útil de una explicación que añade información.

El resultado es una consulta reproducible: los documentos, el código de recuperación, la revisión del modelo y el flujo de despliegue están identificados. Esa trazabilidad permite mejorar cada parte del sistema y comprobar qué cambia en las respuestas.

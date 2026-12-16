# Validación

## Pruebas automatizadas

- Once pruebas con `node:test`: seis consultas con documento y hecho esperados; consultas sin evidencia; normalización; fragmentación; construcción del contexto; validación de copias.
- Cuatro pruebas de Playwright sobre el sitio construido: recuperación y fuentes, carga de archivos y persistencia, bibliotecas vacías y copias inválidas, diseño móvil sin desbordamiento.
- Compilación TypeScript y construcción Vite aprobadas.
- `npm audit`: cero vulnerabilidades reportadas para las versiones instaladas.

## Generación real

Ejecución de Qwen3-0.6B-ONNX, revisión `79346d370dfae34801d26993fda9ae2372900fd0`, cuantización `q4`, Transformers.js 4.3.2 y ONNX Runtime WASM en un Worker de Chromium. `enable_thinking: false` se pasa a la plantilla del tokenizer para producir directamente la respuesta.

| Pregunta | Respuesta obtenida | Tiempo observado |
| --- | --- | --- |
| ¿Hasta cuándo puedo cancelar una reserva? | La reserva se puede cancelar hasta dos horas antes del inicio. | 40,2 s |
| ¿A qué hora abre los sábados? | Los sábados abren de 09:00 a 14:00. | 47,8 s |

[Registro de las dos consultas](model-validation.json).

![Consulta generada y sus fuentes](images/consulta.png)

Los tiempos corresponden a ese equipo y no incluyen la descarga ni la preparación inicial del modelo. No son una promesa de rendimiento. La recuperación fue validada por separado. Estos dos casos no constituyen una evaluación exhaustiva de factualidad, inyección de instrucciones o seguridad del modelo.

## Repetir la comprobación del modelo

```sh
npm run build
npm run preview
# En otra terminal:
npm run test:model
```

Requiere conexión, memoria disponible y la descarga de aproximadamente 950 MB entre pesos y recursos del motor. `APP_URL` permite apuntar el script al despliegue público. El perfil de pruebas y sus resultados permanecen en `artifacts/`, fuera de Git.

La prueba usa generación real y comprueba los datos esperados de cancelaciones y horarios. Las pruebas ordinarias de CI no descargan el modelo.

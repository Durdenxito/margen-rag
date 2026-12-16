import { pipeline, env, TextStreamer } from '@huggingface/transformers';

env.allowLocalModels = false;
env.backends.onnx.wasm!.numThreads = 1;
let generator: Awaited<ReturnType<typeof pipeline<'text-generation'>>> | undefined;
const model = 'onnx-community/Qwen3-0.6B-ONNX';
const revision = '79346d370dfae34801d26993fda9ae2372900fd0';
let busy = false;

self.onmessage = async event => {
  if (busy) return;
  busy = true;
  try {
    generator ??= await pipeline('text-generation', model, {
      dtype: 'q4', device: 'wasm', revision,
      progress_callback: (progress: { status: string; file?: string; progress?: number }) => self.postMessage({ type: 'progress', progress })
    });
    if (event.data.type === 'load') self.postMessage({ type: 'ready' });
    else {
      let answer = '';
      const streamer = new TextStreamer(generator.tokenizer, {
        skip_prompt: true, skip_special_tokens: true,
        callback_function: (text: string) => { answer += text; self.postMessage({ type: 'token', text: answer }); }
      });
      await generator(event.data.messages, {
        max_new_tokens: 110, do_sample: false, repetition_penalty: 1.1, streamer,
        tokenizer_encode_kwargs: { enable_thinking: false }
      });
      if (!answer.trim()) throw Error('El modelo no produjo una respuesta.');
      self.postMessage({ type: 'done', text: answer.trim() });
    }
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'No se pudo ejecutar el modelo.' });
    generator = undefined;
  } finally { busy = false; }
};

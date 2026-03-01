import { cronJobCreate } from '@openclaw/cron';
import { sessions_history } from '@openclaw/functions';
import { memory_get, memory_search } from '@openclaw/functions';

async function extractImportantInfo() {
  // Aquí iría la lógica para revisar las conversaciones del día,
  // identificar información importante y actualizar la memoria.
  // Simplificado como ejemplo.

  console.log('Iniciando revisión de conversaciones para actualizar memoria...');

  // Ejemplo: buscar términos relevantes en la memoria (se puede ampliar con procesamiento de lenguaje)
  const searchResults = await memory_search({ query: 'tarea OR decisión OR importante', maxResults: 5 });

  for (const result of searchResults) {
    const snippet = await memory_get({ path: result.path, from: result.line, lines: 5 });
    // Procesar snippet para decidir si actualizar MEMORY.md o archivos en /memory/*
    console.log(`Analizando snippet de ${result.path}:
${snippet}`);
    // Aquí se incluiría lógica de extracción y actualización efectiva.
  }

  console.log('Actualización de memoria completada.');
}

cronJobCreate({
  name: 'Actualización nocturna de memoria',
  schedule: '0 2 * * *', // Corre cada noche a las 2am
  task: extractImportantInfo,
});

export default extractImportantInfo;

import { memory_get } from '@openclaw/functions';

export default async function bootMdHook() {
  // Cargar contexto de memoria al iniciar sesión
  const recentMemory = await memory_get({ path: 'MEMORY.md', lines: 50 });
  // Aquí podrías expandir lógica para cargar más archivos y contextos
  return recentMemory;
}

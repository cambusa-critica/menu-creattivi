import { useEffect, useState } from 'react'

/** Prefisso diverso da quello di Cambusa Critica (cc:): sullo stesso dominio la memoria del browser è in comune. */
const PREFISSO = 'mc:'

/** Scrive subito e dice se ci è riuscito: serve prima di dire all'utente «salvata». */
export function scriviMemoria(nome: string, valore: unknown): boolean {
  try { localStorage.setItem(PREFISSO + nome, JSON.stringify(valore)); return true } catch { return false }
}

export function useMemoria<T>(nome: string, iniziale: T) {
  const [valore, imposta] = useState<T>(() => {
    try {
      const s = localStorage.getItem(PREFISSO + nome)
      return s ? (JSON.parse(s) as T) : iniziale
    } catch { return iniziale }
  })
  useEffect(() => {
    scriviMemoria(nome, valore) // memoria piena o bloccata: si continua senza salvare
  }, [nome, valore])
  // se l'app è aperta in due schede, la seconda non deve cancellare quello che si scrive nella prima
  useEffect(() => {
    const altra = (e: StorageEvent) => {
      if (e.key !== PREFISSO + nome || !e.newValue) return
      try { imposta(JSON.parse(e.newValue) as T) } catch { /* dato illeggibile: si tiene quello che c'è */ }
    }
    addEventListener('storage', altra)
    return () => removeEventListener('storage', altra)
  }, [nome])
  return [valore, imposta] as const
}

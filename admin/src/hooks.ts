import { useCallback, useEffect, useState } from 'react'
import type { Store } from './services/store'
/** Loads a store's list and exposes reload; keeps pages free of fetch logic. */
export function useList<T extends { id: string }>(store: Store<T>) {
  const [items, setItems] = useState<T[] | null>(null)
  const reload = useCallback(() => { void store.list().then(setItems).catch(() => setItems([])) }, [store])
  useEffect(reload, [reload])
  return { items, reload }
}

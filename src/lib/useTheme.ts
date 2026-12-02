import { useSyncExternalStore } from 'react'
import { getTheme, setTheme, subscribeTheme, type Theme } from './theme.ts'
import { supabase } from './supabaseClient'

// Utseendet som er valgt nå. Komponenten tegnes på nytt når det byttes.
export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, getTheme, getTheme)
}

// Bytter utseende og husker valget på brukeren (user_metadata.theme), så
// det følger med til andre enheter. Uten nett gjelder valget likevel her.
export async function chooseTheme(theme: Theme, signedIn: boolean): Promise<void> {
  setTheme(theme)
  if (!signedIn) return
  await supabase.auth.updateUser({ data: { theme } })
}

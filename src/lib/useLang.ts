import { useSyncExternalStore } from 'react'
import { getLang, setLang, subscribeLang, type Lang } from './i18n.ts'
import { supabase } from './supabaseClient'

// Språket som er valgt nå. Komponenten tegnes på nytt når det byttes.
export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, getLang)
}

// Bytter språk og husker valget på brukeren (user_metadata.language), så
// det følger med til andre enheter. Uten nett gjelder valget likevel på
// denne enheten.
export async function chooseLang(lang: Lang, signedIn: boolean): Promise<void> {
  setLang(lang)
  if (!signedIn) return
  await supabase.auth.updateUser({ data: { language: lang } })
}

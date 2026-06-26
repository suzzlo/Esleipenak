import { useState, useCallback, type ReactNode } from 'react'
import { LangContext, SetLangContext, type Lang } from './index'

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(
    () => (localStorage.getItem('esleipenak-lang') as Lang | null) ?? 'eu'
  )

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    localStorage.setItem('esleipenak-lang', l)
  }, [])

  return (
    <LangContext.Provider value={lang}>
      <SetLangContext.Provider value={setLang}>
        {children}
      </SetLangContext.Provider>
    </LangContext.Provider>
  )
}

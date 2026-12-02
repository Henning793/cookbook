import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabaseClient'
import { Login } from '../components/Login'
import { useInstallApp } from '../components/InstallApp'
import { LanguageSheet } from '../components/LanguageSheet'
import { ThemeSheet } from '../components/ThemeSheet'
import { LANGS, t } from '../lib/i18n'
import { useLang } from '../lib/useLang'
import { THEMES } from '../lib/theme'
import { useTheme } from '../lib/useTheme'

export function ProfilPage() {
  const navigate = useNavigate()
  const { session, recipes, profiles, availableTags, members, family, familyLoading } = useApp()

  // Raden «Installer appen» vises bare når appen kjører i en nettleser som
  // kan installere den (se lib/installApp.ts), også etter at banneret på
  // forsiden er lukket.
  const { method: installMethod, install, guide: installGuide } = useInstallApp()
  const lang = useLang()
  const [languageOpen, setLanguageOpen] = useState(false)
  const theme = useTheme()
  const [themeOpen, setThemeOpen] = useState(false)

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  if (!session) {
    return (
      <div className="page profil-page">
        <nav className="nav-bar">
          <button type="button" className="nav-link" onClick={() => navigate('/')}>
            <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
            Kokeboka
          </button>
        </nav>

        <Login />
      </div>
    )
  }

  const profile = profiles.find((p) => p.id === session.user.id)
  const name = profile?.display_name ?? session.user.email ?? t('Du')
  const initial = name.charAt(0).toUpperCase()

  // Raden viser navnet på gruppen man er med i, eller «Opprett gruppe» uten
  // gruppe (gruppesiden viser da skjemaet for å opprette en). Mens gruppen
  // lastes står det «Gruppe», så raden ikke blinker «Opprett gruppe».
  const groupRowLabel = family ? family.name : familyLoading ? t('Gruppe') : t('Opprett gruppe')

  const usedTags = new Set(recipes.flatMap((recipe) => recipe.tags))
  const collectionCount = availableTags.filter((tag) => usedTags.has(tag)).length

  return (
    <div className="page profil-page">
      <nav className="nav-bar">
        <button type="button" className="nav-link" onClick={() => navigate('/')}>
          <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
          Kokeboka
        </button>
      </nav>

      <div className="profil-identity">
        <div className="profil-avatar" aria-hidden="true">
          {initial}
        </div>
        <div>
          <p className="profil-name">{name}</p>
          {session.user.email && <p className="profil-email">{session.user.email}</p>}
        </div>
      </div>

      <div className="profil-stats">
        <div className="profil-stat">
          <p className="profil-stat-value">{recipes.length}</p>
          <p className="profil-stat-label">{t('Oppskrifter')}</p>
        </div>
        <div className="profil-stat">
          <p className="profil-stat-value">{collectionCount}</p>
          <p className="profil-stat-label">{t('Samlinger')}</p>
        </div>
        <div className="profil-stat">
          <p className="profil-stat-value">{members.length}</p>
          <p className="profil-stat-label">{t('Medlemmer')}</p>
        </div>
      </div>

      <p className="profil-kicker">{t('Appen')}</p>
      <div className="profil-group">
        <button type="button" className="profil-row profil-row-button" onClick={() => navigate('/tips')}>
          <span>{t('Tips og triks')}</span>
          <span className="profil-row-chevron" aria-hidden="true">
            <ChevronRight size={14} strokeWidth={2.75} />
          </span>
        </button>
        {/* Samlingene som kan deles med andre grupper. Lenken lå før på forsiden. */}
        <button type="button" className="profil-row profil-row-button" onClick={() => navigate('/samlinger')}>
          <span>{t('Samlinger')}</span>
          <span className="profil-row-chevron" aria-hidden="true">
            <ChevronRight size={14} strokeWidth={2.75} />
          </span>
        </button>
        <button type="button" className="profil-row profil-row-button" onClick={() => navigate('/familie')}>
          <span className="profil-row-label">{groupRowLabel}</span>
          <span className="profil-row-chevron" aria-hidden="true">
            <ChevronRight size={14} strokeWidth={2.75} />
          </span>
        </button>
        {/* Språk for knapper og menyer. Viser valgt språk på det språket. */}
        <button type="button" className="profil-row profil-row-button" onClick={() => setLanguageOpen(true)}>
          <span>{t('Språk')}</span>
          <span className="profil-row-value">{LANGS.find((option) => option.lang === lang)?.name}</span>
          <span className="profil-row-chevron" aria-hidden="true">
            <ChevronRight size={14} strokeWidth={2.75} />
          </span>
        </button>
        {/* Farger og skrift. Standard er «Varm og lun». */}
        <button type="button" className="profil-row profil-row-button" onClick={() => setThemeOpen(true)}>
          <span>{t('Utseende')}</span>
          <span className="profil-row-value">{t(THEMES.find((option) => option.theme === theme)?.name ?? '')}</span>
          <span className="profil-row-chevron" aria-hidden="true">
            <ChevronRight size={14} strokeWidth={2.75} />
          </span>
        </button>
        {installMethod !== 'none' && (
          <button type="button" className="profil-row profil-row-button" onClick={install}>
            <span>{t('Installer appen')}</span>
            <span className="profil-row-chevron" aria-hidden="true">
              <ChevronRight size={14} strokeWidth={2.75} />
            </span>
          </button>
        )}
      </div>

      <button type="button" className="profil-logout" onClick={handleLogout}>
        {t('Logg ut')}
      </button>

      {installGuide}
      {languageOpen && <LanguageSheet signedIn onClose={() => setLanguageOpen(false)} />}
      {themeOpen && <ThemeSheet signedIn onClose={() => setThemeOpen(false)} />}
    </div>
  )
}

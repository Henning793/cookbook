import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabaseClient'
import { PasswordField } from './PasswordField'
import { TurnstileWidget } from './TurnstileWidget'
import { t } from '../lib/i18n'

type Mode = 'login' | 'signup' | 'forgot'

// Lenken i e-posten for nytt passord åpner denne siden. Adressen må stå i
// Supabase under Authentication -> URL Configuration -> Redirect URLs (se README).
const RESET_PASSWORD_PATH = '/nytt-passord'

export function Login() {
  const [mode, setMode] = useState<Mode>('login')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  // Øker for å be robotsjekken om et nytt svar (se newCaptcha).
  const [captchaRound, setCaptchaRound] = useState(0)
  const [status, setStatus] = useState<'idle' | 'sending' | 'error' | 'sent'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  function switchMode(next: Mode) {
    setMode(next)
    // Ingenting skal følge med fra det ene skjemaet til det andre - verken
    // det brukeren skrev eller det nettleseren fylte inn fra lagret innlogging.
    setEmail('')
    setPassword('')
    setPasswordConfirm('')
    setDisplayName('')
    setStatus('idle')
    setErrorMessage('')
    setCaptchaToken(null)
  }

  // Et svar fra robotsjekken kan bare brukes én gang. Etter hvert forsøk,
  // også et med feil passord, må sjekken kjøres på nytt; ellers avviser
  // Supabase neste forsøk selv om passordet er riktig.
  function newCaptcha() {
    setCaptchaToken(null)
    setCaptchaRound((round) => round + 1)
  }

  // Sant når Supabase avviste robotsjekken, så meldingen ikke sier feil passord.
  function captchaFailed(error: { code?: string }): boolean {
    return error.code === 'captcha_failed'
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setErrorMessage('')

    // Supabase sin CAPTCHA-beskyttelse gjelder innlogging også, ikke bare
    // registrering - se README. Uten en gyldig captchaToken her avviser
    // Supabase Auth ethvert innloggingsforsøk med en feilmelding fra
    // serveren, uansett om e-post/passord er riktig.
    if (!captchaToken) {
      setStatus('error')
      setErrorMessage(t('Bekreft at du ikke er en robot.'))
      return
    }

    setStatus('sending')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    })

    if (error) {
      newCaptcha()
      setStatus('error')
      setErrorMessage(captchaFailed(error) ? t('Robotsjekken gikk ut. Prøv igjen.') : t('Feil e-post eller passord'))
      return
    }

    setStatus('idle')
  }

  async function handleForgot(e: FormEvent) {
    e.preventDefault()
    setErrorMessage('')

    if (!captchaToken) {
      setStatus('error')
      setErrorMessage(t('Bekreft at du ikke er en robot.'))
      return
    }

    setStatus('sending')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + RESET_PASSWORD_PATH,
      captchaToken,
    })
    newCaptcha()

    if (error) {
      setStatus('error')
      setErrorMessage(t('Kunne ikke sende e-posten. Prøv igjen om litt.'))
      return
    }

    // Supabase svarer likt enten det finnes en konto for e-posten eller ikke,
    // så meldingen kan ikke love at en e-post faktisk er sendt.
    setStatus('sent')
  }

  async function handleSignup(e: FormEvent) {
    e.preventDefault()
    setErrorMessage('')

    if (password !== passwordConfirm) {
      setStatus('error')
      setErrorMessage(t('Passordene er ikke like. Skriv det samme passordet i begge feltene.'))
      return
    }

    if (!captchaToken) {
      setStatus('error')
      setErrorMessage(t('Bekreft at du ikke er en robot.'))
      return
    }

    setStatus('sending')

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { captchaToken },
    })
    newCaptcha()

    if (error) {
      setStatus('error')
      setErrorMessage(error.message)
      return
    }

    if (data.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({ id: data.user.id, display_name: displayName.trim() || email })
      if (profileError) {
        setStatus('error')
        setErrorMessage(
          t('Kontoen ble opprettet, men visningsnavnet kunne ikke lagres: {error}', { error: profileError.message })
        )
        return
      }
    }

    if (!data.session) {
      // E-postbekreftelse er skrudd på i Supabase Auth-innstillingene, i
      // strid med det appen forventer (se README) - brukeren må bekrefte
      // e-posten før de kan logge inn.
      setStatus('idle')
      setErrorMessage(t('Konto opprettet. Sjekk e-posten din for å bekrefte kontoen før du logger inn.'))
      return
    }

    setStatus('idle')
  }

  if (mode === 'forgot') {
    if (status === 'sent') {
      return (
        <div key="forgot-sent" className="login-form">
          <p className="login-message">
            {t('Hvis det finnes en konto for {email}, har vi sendt en e-post med en lenke for å lage nytt passord. Sjekk søppelpost-mappen hvis du ikke finner den.', { email })}
          </p>
          <button type="button" className="nav-link" onClick={() => switchMode('login')}>
            {t('Tilbake til innlogging')}
          </button>
        </div>
      )
    }

    return (
      <form key="forgot" className="login-form" onSubmit={handleForgot}>
        <label htmlFor="forgot-email">{t('Glemt passord')}</label>
        <p className="login-hint">
          {t('Skriv inn e-posten du logger inn med, så sender vi deg en lenke for å lage nytt passord.')}
        </p>
        <input
          id="forgot-email"
          type="email"
          required
          autoComplete="email"
          placeholder={t('din@epost.no')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TurnstileWidget round={captchaRound} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />
        <button type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? t('Sender...') : t('Send lenke')}
        </button>
        {status === 'error' && <p className="error">{errorMessage}</p>}
        <button type="button" className="nav-link" onClick={() => switchMode('login')}>
          {t('Tilbake til innlogging')}
        </button>
      </form>
    )
  }

  if (mode === 'signup') {
    return (
      <form key="signup" className="login-form" onSubmit={handleSignup}>
        <label htmlFor="signup-name">{t('Navn')}</label>
        <input
          id="signup-name"
          type="text"
          required
          placeholder="Kari"
          autoComplete="name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
        <label htmlFor="signup-email">{t('E-post')}</label>
        <input
          id="signup-email"
          type="email"
          required
          autoComplete="email"
          placeholder={t('din@epost.no')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="signup-password">{t('Passord')}</label>
        <PasswordField
          id="signup-password"
          required
          minLength={6}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <label htmlFor="signup-password-confirm">{t('Gjenta passord')}</label>
        <PasswordField
          id="signup-password-confirm"
          required
          minLength={6}
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
        />
        <TurnstileWidget round={captchaRound} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />
        <button type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? t('Oppretter konto...') : t('Opprett konto')}
        </button>
        {status === 'error' && <p className="error">{errorMessage}</p>}
        <button type="button" className="nav-link" onClick={() => switchMode('login')}>
          {t('Har du allerede en konto? Logg inn')}
        </button>
      </form>
    )
  }

  return (
    <form key="login" className="login-form" onSubmit={handleLogin}>
      <label htmlFor="email">{t('Logg inn for å legge til oppskrifter')}</label>
      <input
        id="email"
        type="email"
        required
        autoComplete="username"
        placeholder={t('din@epost.no')}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <label htmlFor="password">{t('Passord')}</label>
      <PasswordField
        id="password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="button" className="forgot-link" onClick={() => switchMode('forgot')}>
        {t('Glemt passord?')}
      </button>
      <TurnstileWidget round={captchaRound} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />
      <button type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? t('Logger inn...') : t('Logg inn')}
      </button>
      {status === 'error' && <p className="error">{errorMessage}</p>}
      <button type="button" className="nav-link" onClick={() => switchMode('signup')}>
        {t('Ny bruker? Opprett konto')}
      </button>
    </form>
  )
}

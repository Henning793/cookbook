import { useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { t } from '../lib/i18n'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

// Passordfelt med et øye helt til høyre som viser/skjuler det som er skrevet.
export function PasswordField(props: Props) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="password-field">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="password-toggle"
        aria-label={visible ? t('Skjul passord') : t('Vis passord')}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}

import { Fragment } from 'react'

/**
 * Tekst der **slik** blir fet. Brukes for oversatte setninger som har et
 * uthevet ord inni seg, så hele setningen kan oversettes i ett stykke.
 */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, index) =>
        index % 2 === 1 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>
      )}
    </>
  )
}

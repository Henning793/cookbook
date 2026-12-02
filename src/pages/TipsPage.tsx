import { N, t } from '../lib/i18n'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Welcome } from '../components/Welcome'

const TIP_GROUPS: { heading: string; tips: [title: string, text: string][] }[] = [
  {
    heading: N('Legg inn'),
    tips: [
      [N('Fra bilde'), N('Ta opptil seks bilder av en oppskrift, så leser appen den for deg.')],
      [N('Fra lenke'), N('Lim inn adressen til en oppskrift på nett, så hentes ingredienser og steg.')],
      [N('Komponenter'), N('Del oppskriften i deler som Marinade og Saus, hver med egne ingredienser.')],
      [N('@-kobling'), N('Skriv @ i et steg for å koble det til en komponent, så viser kokemodus bare de ingrediensene.')],
      [N('Lenke til oppskrift'), N('Skriv @ og navnet på en oppskrift i beskrivelsen, f.eks. @Rødvinssaus, så blir det en lenke dit.')],
      [N('Tid på steg'), N('Appen gjetter tiden fra teksten, og du kan overstyre den i skjemaet.')],
    ],
  },
  {
    heading: N('Lag mat'),
    tips: [
      [N('Porsjoner'), N('Endre antall porsjoner, så regnes alle mengder om, også i kokemodus.')],
      [N('Kokemodus'), N('Ett steg om gangen, med ingrediensene du trenger nå og skjermen på.')],
      [N('Tidtakere'), N('Start en klokke fra steget. Flere kan gå samtidig, og de ligger bak bjella.')],
      [N('Fortsett der du slapp'), N('Forsiden husker hvilket steg du stoppet på.')],
    ],
  },
  {
    heading: N('Planlegg'),
    tips: [
      [N('Ukesmeny'), N('Legg en oppskrift på hver dag, eller skriv fritekst som «Rester».')],
      [
        N('Flere retter på én dag'),
        N('Har dere gjester, kan dagen få flere retter. Dagen åpnes med en fane per rett, og i kokemodus bytter du mellom rettene øverst.'),
      ],
      [
        N('Porsjoner i ukesmenyen'),
        N('Velg hvor mange som spiser på en dag. Det gjelder alle rettene, men trykk på en rett for å gi den et eget antall. Handlelisten regner om mengdene.'),
      ],
      [N('Handleliste'), N('Ingrediensene fra ukas retter slås sammen. Legg til egne varer nederst.')],
      [N('Alltid hjemme'), N('Varer du alltid har, som salt og olje, holdes utenfor handlelisten.')],
      [N('Faste kjøp'), N('Varer du kjøper hver uke legges til når du starter en ny ukesmeny.')],
    ],
  },
  {
    heading: N('Finn frem'),
    tips: [
      [N('Samlinger'), N('Sett en etikett på en oppskrift, så havner den i en samling.')],
      [N('Søk og filter'), N('Søk i alle oppskrifter, og filtrer på etikett eller hvem som la den inn.')],
      [
        N('Teknikker'),
        N('Det du slår opp en sjelden gang, som sous-vide, legger du inn som teknikk i stedet for oppskrift. De ligger bak lenken «Teknikker» på forsiden og dukker opp i søket.'),
      ],
    ],
  },
  {
    heading: N('Del'),
    tips: [
      [N('Gruppe'), N('Inviter med en lenke, og del kokebok, ukesmeny og handleliste.')],
      [N('Del med andre'), N('Del én oppskrift, en samling eller hele kokeboka med en annen gruppe.')],
    ],
  },
  {
    heading: N('Appen'),
    tips: [
      [N('Installer'), N('Legg Kokeboka på hjemskjermen. På iPhone må den ligge der for at klokkene skal varsle.')],
    ],
  },
]

export function TipsPage() {
  const navigate = useNavigate()
  const { family } = useApp()
  const [openTip, setOpenTip] = useState<string | null>(null)
  const [showWelcome, setShowWelcome] = useState(false)

  return (
    <div className="page tips-page">
      <nav className="nav-bar">
        <button type="button" className="nav-link" onClick={() => navigate('/meg')}>
          <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
          {t('Meg')}
        </button>
      </nav>

      <h1 className="oppskrift-title">{t('Tips og triks')}</h1>
      <p className="oppskrift-description">{t('Små ting som gjør Kokeboka enklere å bruke.')}</p>

      {TIP_GROUPS.map((group) => (
        <section key={group.heading}>
          <h2 className="profil-kicker tips-kicker">{t(group.heading)}</h2>
          <div className="profil-group">
            {group.tips.map(([title, text]) => {
              const open = openTip === title
              return (
                <div className="tips-tip" key={title}>
                  <button
                    type="button"
                    className="profil-row profil-row-button tips-row"
                    aria-expanded={open}
                    onClick={() => setOpenTip(open ? null : title)}
                  >
                    <span>{t(title)}</span>
                    <span className={`profil-row-chevron tips-chevron${open ? ' tips-chevron-open' : ''}`} aria-hidden="true">
                      <ChevronRight size={14} strokeWidth={2.75} />
                    </span>
                  </button>
                  {open && <p className="tips-text">{t(text)}</p>}
                </div>
              )
            })}
          </div>
        </section>
      ))}

      <button type="button" className="tips-welcome-link" onClick={() => setShowWelcome(true)}>
        {t('Vis velkomsten på nytt')}
      </button>

      {showWelcome && (
        <Welcome
          groupName={family?.name ?? null}
          onDone={(addRecipe) => {
            setShowWelcome(false)
            if (addRecipe) navigate('/ny')
          }}
        />
      )}
    </div>
  )
}

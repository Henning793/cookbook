import { t, tn } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Pencil, Share2 } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useApp } from '../context/AppContext'
import { RecipeForm, type RecipeFormValues } from '../components/RecipeForm'
import { DelLenkeDialog } from '../components/DelLenkeDialog'
import { createShareLink } from '../lib/shares'
import { canEditRecipe, isSharedIn } from '../lib/recipePermissions'
import { getFamilyName } from '../lib/families'
import { GroupVersionLine } from '../components/GroupVersionLine'
import { keepGroupVersion, resetGroupVersion, saveGroupVersion } from '../lib/recipeVersionStore'
import { originalOf } from '../lib/recipeVersions'
import { RecipeContent } from '../components/RecipeContent'
import { FROM_RECIPE_STATE } from '../lib/kokemodusExit'
import { isFromMenu, parseServingsParam } from '../lib/menuServings'
import { descriptionParts } from '../lib/descriptionLinks'
import type { RecipeKind } from '../types'
import { tagLabel } from '../lib/tags'

export function OppskriftPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { allRecipes, session, reload, availableTags, loading, family, members, myRole } = useApp()

  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [showFamilyShareDialog, setShowFamilyShareDialog] = useState(false)

  const recipe = allRecipes.find((r) => r.id === id)
  const groupVersion = recipe?.groupVersion
  // Kvitteringen etter tilbakestilling, siden arket og linjen da forsvinner.
  const [resetNoticeFor, setResetNoticeFor] = useState<string | null>(null)

  useEffect(() => {
    if (!resetNoticeFor) return
    const timer = window.setTimeout(() => setResetNoticeFor(null), 5000)
    return () => window.clearTimeout(timer)
  }, [resetNoticeFor])
  const isTechnique = recipe?.kind === 'technique'
  // Typen kan byttes i redigeringsskjemaet; null betyr uendret.
  const [editKind, setEditKind] = useState<RecipeKind | null>(null)

  const fromTag = (location.state as { fromTag?: string } | null)?.fromTag
  const fromMenu = isFromMenu(location.state)
  // Åpnet fra en lenke i beskrivelsen til en annen oppskrift.
  const linkedFromState = (location.state as { linkedFrom?: unknown } | null)?.linkedFrom
  const linkedFrom = typeof linkedFromState === 'string' ? linkedFromState : undefined
  const backLabel = linkedFrom ?? (fromMenu ? t('Ukesmeny') : fromTag ? tagLabel(fromTag) : isTechnique ? t('Teknikker') : 'Kokeboka')

  function goBack() {
    // Fra ukesmenyen eller en annen oppskrift ligger forrige side rett under i
    // historikken. Går vi ett steg tilbake i stedet for å legge den på nytt,
    // blir ikke tilbake-sveip en evig runddans.
    if (fromMenu || linkedFrom) {
      navigate(-1)
      return
    }
    navigate(
      fromTag ? `/samling/${encodeURIComponent(fromTag)}` : isTechnique ? '/teknikker' : '/'
    )
  }

  const baseServings = recipe?.servings ?? 1

  // Åpnet fra en dag i ukesmenyen med eget antall (?porsjoner=N) starter
  // velgeren på det antallet. Ellers oppskriftens eget.
  const [searchParams] = useSearchParams()
  const menuServings = parseServingsParam(searchParams.get('porsjoner'))

  // Live porsjonsjustering - ren komponent-state, lagres ikke noe sted og
  // nullstilles automatisk ved sideinnlasting. Resettes også når man
  // navigerer til en annen oppskrift uten at siden remountes.
  const [targetServingsInput, setTargetServingsInput] = useState(String(menuServings ?? baseServings))

  useEffect(() => {
    setTargetServingsInput(String(menuServings ?? recipe?.servings ?? 1))
  }, [recipe?.id, recipe?.servings, menuServings])

  const sharedIn = recipe ? isSharedIn(recipe, session?.user.id ?? '', family?.id ?? null) : false

  const [originFamilyName, setOriginFamilyName] = useState<string | null>(null)

  useEffect(() => {
    if (recipe && sharedIn && recipe.family_id) {
      getFamilyName(recipe.family_id).then(setOriginFamilyName).catch(() => setOriginFamilyName(null))
    } else {
      setOriginFamilyName(null)
    }
  }, [recipe?.id, sharedIn])

  if (!recipe) {
    return (
      <div className="page oppskrift-page">
        <p className="status-message">
          {loading ? t('Laster oppskrift...') : t('Fant ikke oppskriften.')}
        </p>
      </div>
    )
  }

  const description = recipe.description ?? null
  const totalMinutes = recipe.total_minutes ?? null
  const canEdit = canEditRecipe(
    recipe,
    session?.user.id ?? '',
    family?.id ?? null,
    new Set(members.map((m) => m.user_id)),
    myRole
  )

  // En delt oppskrift endres som gruppens egen versjon, aldri hos avsenderen.
  const canEditVersion = sharedIn && family !== null

  const parsedTarget = Number(targetServingsInput.replace(',', '.'))
  const scaleFactor =
    Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget / baseServings : 1

  async function handleUpdate(values: RecipeFormValues) {
    if (canEditVersion) {
      await saveGroupVersion(recipe!.id, family!.id, values)
      reload()
      setEditing(false)
      return
    }
    // kind sendes bare når typen er byttet - se handleSubmit i NyOppskriftPage.
    const row: RecipeFormValues & { kind?: RecipeKind } =
      editKind && editKind !== recipe!.kind ? { ...values, kind: editKind } : values
    const { error } = await supabase.from('recipes').update(row).eq('id', recipe!.id)
    if (error) throw error
    reload()
    setEditing(false)
    setEditKind(null)
  }

  async function handleDelete() {
    const { error } = await supabase.from('recipes').delete().eq('id', recipe!.id)
    if (!error) {
      reload()
      navigate(isTechnique ? '/teknikker' : '/')
    }
  }

  if (editing) {
    const formKind = editKind ?? recipe.kind
    return (
      <div className="page oppskrift-page">
        <nav className="nav-bar">
          <button type="button" className="nav-link" onClick={goBack}>
            <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
          {backLabel}
          </button>
        </nav>
        {confirmingDelete ? (
          <div className="delete-confirm">
            <p>{isTechnique ? t('Er du sikker på at du vil slette denne teknikken?') : t('Er du sikker på at du vil slette denne oppskriften?')}</p>
            <div className="form-actions">
              <button type="button" onClick={() => setConfirmingDelete(false)}>
                {t('Avbryt')}
              </button>
              <button type="button" className="delete-confirm-button" onClick={handleDelete}>
                {isTechnique ? t('Ja, slett teknikken') : t('Ja, slett oppskriften')}
              </button>
            </div>
          </div>
        ) : (
          <RecipeForm
            heading={formKind === 'technique' ? t('Rediger teknikk') : t('Rediger oppskrift')}
            kind={formKind}
            onKindChange={canEditVersion ? undefined : setEditKind}
            note={
              canEditVersion
                ? t('Endringene gjelder bare for {name}. Originalen hos avsenderen blir ikke endret.', { name: family!.name })
                : undefined
            }
            initial={{
              title: recipe.title,
              description: recipe.description ?? null,
              ingredients: recipe.ingredients,
              steps: recipe.steps,
              image_url: recipe.image_url,
              tags: recipe.tags,
              servings: recipe.servings ?? null,
            }}
            availableTags={availableTags}
            submitLabel={t('Lagre endringer')}
            savingLabel={t('Lagrer...')}
            onSubmit={handleUpdate}
            onCancel={() => {
              setEditing(false)
              setEditKind(null)
            }}
            onDelete={canEditVersion ? undefined : () => setConfirmingDelete(true)}
          />
        )}
      </div>
    )
  }

  // Knappene rundt porsjonsfeltet går i hele steg; feltet tar fortsatt desimaler.
  const currentServings = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : baseServings
  function stepServings(delta: number) {
    setTargetServingsInput(String(Math.max(1, Math.round((currentServings + delta) * 10) / 10)))
  }

  return (
    <div className="page oppskrift-page">
      <div className={`oppskrift-hero${recipe.image_url ? '' : ' oppskrift-hero-empty'}`}>
        {recipe.image_url && <img src={recipe.image_url} alt={recipe.title} />}
        <nav className="oppskrift-bar">
          <button type="button" className="pill-button pill-button-back" onClick={goBack}>
            <ChevronLeft size={15} strokeWidth={2.75} aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
          <div className="oppskrift-bar-actions">
            {canEdit && recipe.family_id && family && (
              <button type="button" className="pill-button" onClick={() => setShowFamilyShareDialog(true)}>
                <Share2 size={14} strokeWidth={2.5} aria-hidden="true" />
                {t('Del')}
              </button>
            )}
            {(canEdit || canEditVersion) && (
              <button type="button" className="pill-button" onClick={() => setEditing(true)}>
                <Pencil size={14} strokeWidth={2.5} aria-hidden="true" />
                {t('Endre')}
              </button>
            )}
          </div>
        </nav>
      </div>

      {showFamilyShareDialog && (
        <DelLenkeDialog
          kind="share"
          title={isTechnique ? t('Del teknikken') : t('Del oppskriften')}
          body={isTechnique ? t('Den som åpner lenken og godtar, får se teknikken i sin kokebok.') : t('Den som åpner lenken og godtar, får se oppskriften i sin kokebok.')}
          shareText={isTechnique ? t('Jeg vil dele teknikken «{title}» med deg:', { title: recipe.title }) : t('Jeg vil dele oppskriften «{title}» med deg:', { title: recipe.title })}
          createToken={() => createShareLink('recipe', recipe.id, null)}
          onClose={() => setShowFamilyShareDialog(false)}
        />
      )}

      <div className={`oppskrift-sheet${recipe.image_url ? '' : ' oppskrift-sheet-plain'}`}>
        {(isTechnique || recipe.tags.length > 0 || (sharedIn && originFamilyName)) && (
          <div className="oppskrift-tags">
            {isTechnique && <span className="oppskrift-tag">{t('Teknikk')}</span>}
            {recipe.tags.map((tag) => (
              <span key={tag} className="oppskrift-tag">
                {tagLabel(tag)}
              </span>
            ))}
            {sharedIn && originFamilyName && (
              <span className="oppskrift-tag oppskrift-tag-origin">{t('Fra {name}', { name: originFamilyName })}</span>
            )}
          </div>
        )}

        <h1 className="oppskrift-heading">{recipe.title}</h1>

        {groupVersion && family && (
          <GroupVersionLine
            key={recipe.id}
            original={originalOf(recipe)}
            ownImageUrl={recipe.image_url}
            allRecipes={allRecipes}
            servings={currentServings}
            originName={originFamilyName}
            originalChanged={groupVersion.originalChanged}
            onKeep={async () => {
              await keepGroupVersion(recipe.id, family.id)
              reload()
            }}
            onReset={async () => {
              await resetGroupVersion(recipe.id, family.id)
              setResetNoticeFor(recipe.id)
              reload()
            }}
          />
        )}

        {description && (
          <p className="oppskrift-lede">
            {descriptionParts(description, allRecipes, recipe.id).map((part, i) =>
              part.recipeId ? (
                <Link
                  key={i}
                  className="oppskrift-lede-link"
                  to={`/oppskrift/${part.recipeId}`}
                  state={{ linkedFrom: recipe.title }}
                >
                  {part.text}
                </Link>
              ) : (
                part.text
              )
            )}
          </p>
        )}

        {!isTechnique && (
          <div className="oppskrift-facts">
            {totalMinutes != null && (
              <div className="oppskrift-fact">
                <span className="oppskrift-fact-label">{t('Tid')}</span>
                <span className="oppskrift-fact-value">{t('{n} min', { n: totalMinutes })}</span>
              </div>
            )}
            <div className="oppskrift-fact">
              <label className="oppskrift-fact-label" htmlFor="servings-adjust">
                {t('Porsjoner')}
              </label>
              <span className="servings-stepper">
                <button
                  type="button"
                  aria-label={t('Færre porsjoner')}
                  disabled={!(currentServings > 1)}
                  onClick={() => stepServings(-1)}
                >
                  &minus;
                </button>
                <input
                  id="servings-adjust"
                  type="number"
                  min="1"
                  step="0.1"
                  value={targetServingsInput}
                  onChange={(e) => setTargetServingsInput(e.target.value)}
                />
                <button type="button" aria-label={t('Flere porsjoner')} onClick={() => stepServings(1)}>
                  +
                </button>
              </span>
              {/* Forsvinner når antallet endres her, ellers stemmer den ikke lenger. */}
              {menuServings != null && currentServings === menuServings && (
                <span className="oppskrift-fact-note">
                  {t('Fra ukesmenyen:')} {tn(menuServings, '{n} porsjon', '{n} porsjoner')}
                </span>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          className="cta-button"
          disabled={recipe.steps.length === 0}
          onClick={() =>
            // Valgt antall porsjoner følger med inn i kokemodus, slik at mengdene der er skalert.
            navigate(
              `/oppskrift/${recipe.id}/kok` +
                (Number.isFinite(parsedTarget) && parsedTarget > 0 ? `?porsjoner=${parsedTarget}` : ''),
              { state: FROM_RECIPE_STATE }
            )
          }
        >
          {t('Start kokemodus')}
        </button>

        <RecipeContent recipe={recipe} scaleFactor={scaleFactor} />
      </div>

      {resetNoticeFor === recipe.id && (
        <div className="ukesmeny-notice" role="status">
          <span>{t('Oppskriften er tilbakestilt til originalen.')}</span>
        </div>
      )}
    </div>
  )
}

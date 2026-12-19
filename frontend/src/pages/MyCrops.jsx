import { useEffect, useRef, useState } from 'react'
import { MapPinIcon, PlusIcon, TrashIcon, XIcon, PencilSimpleIcon } from '@phosphor-icons/react'
import { useFarm } from '../context'
import { cropName, dateKey, stageWindow } from '../farm'
import { LocationStep, CropStep } from './Access'
import CropArt from '../components/CropArt'
import { Button, Field } from '../components/Controls'

function Editor({ mode, close, removal }) {
  const { t, farm, updateFarm, lang, saveLocation, addPlanting, changeSowing, removePlanting } =
    useFarm()
  const [place, choose] = useState(farm.place)
  const [sowing, setSowing] = useState(removal?.sowing || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const dialog = useRef(null)
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  // Saves to the server; the dialog stays open if that fails.
  async function save(action) {
    if (busy) {
      return
    }
    setBusy(true)
    const saved = await action()
    setBusy(false)
    if (!saved) {
      return
    }
    updateFarm({ done: [], date: null })
    close()
  }
  return (
    <dialog ref={dialog} className="editor" aria-labelledby="edit-title" onCancel={close}>
      <div className="line">
        <h2 id="edit-title">{t[mode]}</h2>
        <button onClick={close} aria-label={t.close}>
          <XIcon size={22} />
        </button>
      </div>
      {mode === 'changePlace' && (
        <LocationStep place={place} choose={choose} next={() => save(() => saveLocation(place, 'saved'))} />
      )}
      {mode === 'add' && (
        <CropStep
          plantings={farm.plantings}
          change={(plantings) => save(() => addPlanting(plantings.at(-1), 'added'))}
        />
      )}
      {mode === 'editSowing' && (
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!sowing || sowing < '1900-01-01' || sowing > dateKey()) {
              setError('dateErr')
              return
            }
            if (
              sowing !== removal.sowing &&
              farm.plantings.some((p) => p.type === removal.type && p.sowing === sowing)
            ) {
              setError('duplicate')
              return
            }
            if (sowing === removal.sowing) {
              return close()
            }
            save(() => changeSowing(removal, sowing, 'plantingSaved'))
          }}
        >
          <p>{cropName(removal.type, t)}</p>
          <Field
            label={t.sown}
            type="date"
            min="1900-01-01"
            max={dateKey()}
            value={sowing}
            error={t[error]}
            onChange={(event) => {
              setSowing(event.target.value)
              setError('')
            }}
          />
          <div className="actions">
            <Button variant="secondary" onClick={close}>
              {t.cancel}
            </Button>
            <Button type="submit" busy={busy}>
              {t.saveChanges}
            </Button>
          </div>
        </form>
      )}
      {mode === 'remove' && (
        <>
          <p>
            {cropName(removal.type, t)} · {t.sown} {formatDate(removal.sowing, lang)}
          </p>
          <div className="actions">
            <Button variant="secondary" onClick={close}>
              {t.cancel}
            </Button>
            <Button
              variant="danger"
              busy={busy}
              onClick={() => save(() => removePlanting(removal, 'removed'))}
            >
              {t.remove}
            </Button>
          </div>
        </>
      )}
    </dialog>
  )
}

function formatDate(day, lang) {
  return new Date(day + 'T12:00').toLocaleDateString(lang + '-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function LocationControl() {
  const { t, location } = useFarm()
  const [editing, setEditing] = useState(false)
  return (
    <div className="place-control">
      <span>
        <MapPinIcon size={22} />
        {location}
      </span>
      <Button icon={PencilSimpleIcon} variant="secondary" onClick={() => setEditing(true)}>
        {t.changePlace}
      </Button>
      {editing && <Editor mode="changePlace" close={() => setEditing(false)} />}
    </div>
  )
}

export default function MyCrops({ list }) {
  const { t, lang } = useFarm()
  const [editor, setEditor] = useState(null)
  const [sensitiveOnly, setSensitiveOnly] = useState(false)
  const count = list.filter((c) => c.sensitive).length
  const visible = sensitiveOnly ? list.filter((c) => c.sensitive) : list
  return (
    <>
      <section className="panel crop-toolbar">
        <LocationControl />
        <Button icon={PlusIcon} onClick={() => setEditor({ mode: 'add' })}>
          {t.add}
        </Button>
      </section>
      {list.length > 0 && (
        <section className="crop-filters" aria-label={t.filterPlantings}>
          <Button
            variant={sensitiveOnly ? 'secondary' : 'primary'}
            aria-pressed={!sensitiveOnly}
            onClick={() => setSensitiveOnly(false)}
          >
            {t.allPlantings} ({list.length})
          </Button>
          <Button
            variant={sensitiveOnly ? 'primary' : 'secondary'}
            aria-pressed={sensitiveOnly}
            onClick={() => setSensitiveOnly(true)}
          >
            {t.sensitive} ({count})
          </Button>
        </section>
      )}
      <div className="crop-list">
        {!list.length && <p className="panel">{t.chooseCrop}</p>}
        {sensitiveOnly && !visible.length && <p className="panel">{t.noSensitive}</p>}
        {visible.map((c) => {
          const { type, days, sensitive, sowing } = c
          const window = stageWindow(type)
          const [start, end] = window || [0, 0]
          const scale = Math.max((end + 4) * 7, days + 1)
          return (
            <article className="panel crop-record" key={c.id ?? type + sowing}>
              <div className="line">
                <CropArt type={type} />
                <div>
                  <h2 className="wrap-anywhere">{cropName(type, t)}</h2>
                  <p>
                    {t.sown} · {formatDate(sowing, lang)}
                  </p>
                </div>
                <div className="crop-actions">
                  <button
                    type="button"
                    className="crop-edit"
                    aria-label={[t.editSowing, cropName(type, t), sowing].join(' ')}
                    onClick={() => setEditor({ mode: 'editSowing', removal: c })}
                  >
                    <PencilSimpleIcon size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label={[t.remove, cropName(type, t), sowing].join(' ')}
                    onClick={() => setEditor({ mode: 'remove', removal: c })}
                  >
                    <TrashIcon size={22} />
                  </button>
                </div>
              </div>
              <div className="stage-summary">
                <strong>
                  {t.days} · {days}
                </strong>
                <span className={sensitive ? 'sensitive' : ''}>
                  {t[sensitive === null ? 'unknownStage' : sensitive ? 'sensitive' : 'outside']}
                </span>
              </div>
              {window && (
                <>
                  <div className="season" aria-hidden="true">
                    <span
                      style={{
                        left: (start * 700) / scale + '%',
                        width: ((end + 1 - start) * 700) / scale + '%',
                      }}
                    />
                    <i style={{ left: (days * 100) / scale + '%' }} />
                  </div>
                  <small>
                    {t.window} · {start}–{end} {t.weeks}
                  </small>
                </>
              )}
            </article>
          )
        })}
      </div>
      {editor && <Editor {...editor} close={() => setEditor(null)} />}
    </>
  )
}

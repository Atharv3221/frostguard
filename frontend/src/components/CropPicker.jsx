import { useState } from 'react'
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react'
import { useFarm } from '../context'
import { crops, featuredCrops, groups, matchCrop } from '../cropCatalog'
import CropArt from './CropArt'

export default function CropPicker({ value, onChange, onPick }) {
  const { t } = useFarm()
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [custom, setCustom] = useState(false)
  const search = query.trim().normalize('NFC').toLocaleLowerCase()
  const matches = crops.filter((key) =>
    [key, t[key]].some((name) => name.normalize('NFC').toLocaleLowerCase().includes(search)),
  )
  const select = (crop) => {
    onChange(crop)
    setCustom(false)
    setQuery('')
    setExpanded(false)
    onPick()
  }
  if (value && !custom && crops.includes(value)) {
    return (
      <div className="chosen-crop">
        <CropArt type={value} />
        <strong>{t[value]}</strong>
        <button type="button" className="text-link" onClick={() => onChange('')}>
          {t.changeCrop}
        </button>
      </div>
    )
  }
  const choices = (list) => (
    <div className="crop-options">
      {list.map((crop) => (
        <button key={crop} type="button" aria-pressed={value === crop} onClick={() => select(crop)}>
          <CropArt type={crop} />
          <span>{t[crop]}</span>
        </button>
      ))}
    </div>
  )
  return (
    <div className="crop-picker">
      <label className="crop-search">
        <span>{t.searchCrops}</span>
        <div>
          <MagnifyingGlassIcon size={20} aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </label>
      {search ? (
        matches.length ? (
          choices(matches)
        ) : (
          <p>{t.noCropMatch}</p>
        )
      ) : expanded ? (
        Object.entries(groups).map(([group, list]) => (
          <section className="crop-group" key={group}>
            <h3>{t[group]}</h3>
            {choices(list)}
          </section>
        ))
      ) : (
        choices(featuredCrops)
      )}
      {!search && (
        <button className="text-link" type="button" onClick={() => setExpanded(!expanded)}>
          {t[expanded ? 'showCommon' : 'showAllCrops']}
        </button>
      )}
      <button
        className="text-link"
        type="button"
        aria-expanded={custom}
        onClick={() => {
          if (!custom) onChange(search && !matchCrop(query, t) ? query.trim() : '')
          else onChange('')
          setCustom(!custom)
        }}
      >
        <PlusIcon size={20} aria-hidden />
        {t.addMissingCrop}
      </button>
      {custom && (
        <label className="crop-search">
          {t.customCrop}
          <input type="text" maxLength={60} value={value} onChange={(e) => onChange(e.target.value)} />
        </label>
      )}
    </div>
  )
}

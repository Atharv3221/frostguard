import { PlantIcon } from '@phosphor-icons/react'
import winterArt from './WinterCropArt'

const art = {
  potato: (
    <>
      <path fill="#c38a49" d="M10 47C0 33 16 15 28 14c15-2 22 18 11 28C28 51 16 56 10 47Z" />
      <path fill="#edbd77" d="M24 33c5-12 15-12 25-5s14 23-1 26C31 57 17 49 24 33Z" />
      <path
        stroke="#965f2d"
        strokeWidth="3"
        strokeLinecap="round"
        d="m17 32 1-1m5-9 1-1m10 16 1 1m10 8 1-1m-2-11 1 1"
      />
    </>
  ),
  tomato: (
    <>
      <path fill="#cc4031" d="M31 20C5 9-2 47 20 55c8 4 24 4 32-5 16-21-3-40-21-30Z" />
      <ellipse fill="#f55c43" cx="26" cy="37" rx="17" ry="18" />
      <path fill="#34703c" d="m32 19 4-13 4 2-5 11 15-3-12 7 6 7-14-6-9 6 4-8-12-5 14 1-4-8Z" />
      <path stroke="#ffac86" strokeWidth="4" strokeLinecap="round" d="M15 37q0-4 3-6" />
    </>
  ),
  mustard: (
    <>
      <path fill="none" stroke="#47742d" strokeWidth="3" d="M32 59Q40 27 26 13m8 26L16 27m18 8 13-16" />
      <path fill="#679642" d="M34 54q-20 3-23-16 20 2 23 16m1-7q2-16 22-15-5 15-22 15" />
      {[
        [26, 13],
        [14, 26],
        [46, 19],
        [35, 29],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {[0, 90, 180, 270].map((a) => (
            <ellipse key={a} cy="-5" rx="5" ry="6" transform={'rotate(' + a + ')'} fill="#f6c535" />
          ))}
          <circle r="3" fill="#a1600e" />
        </g>
      ))}
    </>
  ),
  chickpea: (
    <>
      <path fill="#678443" d="M6 36C3 18 15 10 34 13q12 2 22-6C51 32 29 41 6 36Z" />
      <path fill="#97b75b" d="M10 33Q19 17 49 15 37 32 10 33" />
      {[
        [22, 38],
        [44, 35],
        [35, 47],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path
            fill="#f3d391"
            stroke="#ba904a"
            strokeWidth="1.5"
            d="M-9-5Q-6-11 3-9L11-12 10-4C19 10-3 17-9 8Q-14 3-9-5"
          />
          <path fill="none" stroke="#bc8740" strokeWidth="2" d="M-2-5q6 1 5 6" />
        </g>
      ))}
    </>
  ),
}
export default function CropArt({ type }) {
  const illustration = Object.hasOwn(art, type)
    ? art[type]
    : Object.hasOwn(winterArt, type)
      ? winterArt[type]
      : null
  if (!illustration) return <PlantIcon className="crop-art text-action" weight="duotone" aria-hidden />
  return (
    <svg viewBox="0 0 64 64" className="crop-art" aria-hidden>
      {illustration}
    </svg>
  )
}

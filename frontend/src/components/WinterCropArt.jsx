function Grain({ color, awns = false, loose = false }) {
  return (
    <>
      <path d="M32 61V7M32 55Q17 55 12 42q14 0 20 13" fill="#6a873d" stroke="#6a873d" strokeWidth="2" />
      {[14, 23, 32, 41].map((y, i) => (
        <g key={y} transform={`translate(32 ${y})`}>
          <ellipse cx={loose ? -11 : -6} cy="-2" rx="3.7" ry="7" transform="rotate(-42)" fill={color} />
          <ellipse cx={loose ? 11 : 6} cy="-2" rx="3.7" ry="7" transform="rotate(42)" fill={color} />
          {awns && <path d="m-5-3-7-13m17 13 7-13" stroke="#b88d36" strokeWidth="1" />}
          {loose && <path d="M0 5 -10-6M0 5 10-6" stroke="#837f42" strokeWidth="1.5" />}
        </g>
      ))}
    </>
  )
}

function Blossom({ color, center, points }) {
  return (
    <>
      <path d="M32 61V21m0 23L16 26m16 14 16-15" fill="none" stroke="#548346" strokeWidth="2.8" />
      <path d="M32 52Q14 55 10 39q17 1 22 13m0-1q7-16 24-13-6 15-24 13" fill="#6f9b51" />
      {points.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx="0"
              cy="-5"
              rx="4.1"
              ry="5.4"
              transform={`rotate(${angle})`}
              fill={color}
            />
          ))}
          <circle r="3.5" fill={center} />
        </g>
      ))}
    </>
  )
}

const illustrations = {
  wheat: <Grain color="#d9a347" />,
  barley: <Grain color="#dbbf72" awns />,
  oats: <Grain color="#c4a671" loose />,
  linseed: (
    <Blossom
      color="#879fdb"
      center="#ffda72"
      points={[
        [16, 23],
        [32, 16],
        [48, 24],
      ]}
    />
  ),
  safflower: (
    <Blossom
      color="#ee8e29"
      center="#bf4b26"
      points={[
        [18, 23],
        [32, 15],
        [46, 23],
      ]}
    />
  ),
  pea: (
    <>
      <path d="M7 40C20 24 38 18 59 20 55 45 32 55 9 49Z" fill="#52873c" />
      <path d="M10 44c14-9 29-16 45-21-8 16-26 24-45 21" fill="#a0c85c" />
      {[
        [20, 42],
        [30, 38],
        [40, 33],
        [49, 28],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4.6" fill="#d0e78a" />
      ))}
      <path d="M54 23q9-8 6-14" fill="none" stroke="#52873c" strokeWidth="2" />
    </>
  ),
  lentil: (
    <>
      <path d="M9 32q22-23 47-17-5 27-32 25Z" fill="#608540" />
      {[
        [19, 43],
        [34, 44],
        [27, 35],
        [45, 35],
        [42, 51],
        [24, 52],
      ].map(([x, y], i) => (
        <ellipse key={x} cx={x} cy={y} rx="7" ry="4.8" fill={i % 2 ? '#d8a65c' : '#ad7744'} />
      ))}
    </>
  ),
  cabbage: (
    <>
      <circle cx="32" cy="35" r="23" fill="#73a559" />
      <path d="M32 56C20 50 17 42 17 27c8-11 22-12 30 0 0 15-4 23-15 29Z" fill="#a7c77b" />
      <path
        d="M32 56Q49 45 55 33M32 56Q15 47 8 31M32 56V21M32 36l-10-8m10 14 11-8"
        stroke="#578748"
        strokeWidth="1.7"
        fill="none"
      />
    </>
  ),
  cauliflower: (
    <>
      <path d="M10 32q26 2 22 26C16 58 11 48 10 32m45 0Q30 32 32 58q22 1 23-26" fill="#709747" />
      {[
        [15, 31],
        [26, 22],
        [38, 22],
        [49, 31],
        [31, 35],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="10" fill="#f2e7bf" stroke="#d8cfa6" />
      ))}
    </>
  ),
  carrot: (
    <>
      <path
        d="m36 25-4-17m5 15 6-17m-5 18 13-11"
        stroke="#588d3e"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M25 24c5-9 22-3 21 7S27 50 14 58c-4 2-6-1-3-5Z" fill="#ea8733" />
      <path d="m26 32 7 4m-15 5 6 3" stroke="#b75226" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  radish: (
    <>
      <path d="M31 24Q17 11 23 7q10-2 11 13 8-19 16-12 1 8-10 17" fill="#609544" />
      <path d="M16 26q18-14 32-1 8 16-10 23l-14 11 2-13q-17-4-10-20" fill="#eeece1" />
      <path d="M16 26q18-14 32-1 4 10-6 15-19 7-27-6Z" fill="#c75175" />
    </>
  ),
  onion: (
    <>
      <path d="M26 24q0-15 7-18-1 12 2 18 5-14 11-13l-7 15" fill="#589053" />
      <path d="M28 19C25 34 9 29 10 45c1 17 43 20 44 0 0-16-17-16-18-26Z" fill="#bb748b" />
      <path d="M30 24Q11 48 25 55m10-31q18 22 6 32" fill="none" stroke="#efadc1" strokeWidth="2" />
    </>
  ),
  garlic: (
    <>
      <path d="m28 27-1-18 11 1-3 18" fill="#9ea880" />
      <path d="M29 21c-6 9-20 8-21 24s45 18 48 2-13-17-21-26Z" fill="#ede1ce" stroke="#c3ae91" />
      <path d="M30 25Q13 46 25 56m9-28q13 15 7 28" stroke="#c3ae91" fill="none" strokeWidth="2" />
    </>
  ),
  spinach: (
    <>
      <path d="M34 58C16 45 12 23 25 7c18 0 29 21 9 51" fill="#4e8b56" />
      <path d="M33 56Q5 50 6 27q22-2 28 28m1-6q1-23 22-28 8 20-22 28" fill="#6ca96c" />
      <path d="M34 58 26 17m8 34L11 33m24 14 17-17" fill="none" stroke="#a6cf90" strokeWidth="2" />
    </>
  ),
}

export default illustrations

import { memo } from 'react'

// Layered ink ridges with stable, repeatable contours.
function ridge(heights: number[], seed: number) {
  let path = 'M0 210'
  for (let x = 0; x < 760; x += 2) {
    const t = (x / 760) * (heights.length - 1)
    const n = Math.floor(t)
    const y = heights[n] + (heights[n + 1] - heights[n]) * (t - n)
    const noise = Math.sin(x * 13.1 + seed) * 1.5 + Math.cos(x * 0.23 + seed) * 2 + Math.sin(x * 0.067) * 3
    path += 'L' + x + ' ' + (y + noise).toFixed(1)
  }
  return path + 'V210Z'
}

export default memo(function Landscape() {
  const layers = [
    [135, 119, 133, 102, 109, 78, 87, 65, 80, 45, 60, 76, 84, 58, 75, 57, 67, 43, 62, 39],
    [150, 149, 125, 138, 116, 120, 102, 108, 96, 87, 97, 91, 72, 85, 94, 90, 76, 86, 63, 54, 71, 40],
    [190, 168, 165, 149, 138, 118, 137, 110, 113, 130, 120, 99, 109, 119, 124, 104, 102, 91, 77, 80],
    [180, 173, 144, 151, 159, 141, 134, 148, 155, 147, 138, 132, 114, 131, 121, 101, 108, 92, 85],
    [210, 197, 192, 186, 170, 175, 169, 157, 167, 154, 144, 130, 123, 121, 114, 122, 113, 105],
  ]
  return (
    <svg className="landscape" viewBox="0 0 760 190" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="mist">
          <stop stopColor="#eef2f7" />
          <stop offset=".32" stopColor="#eef2f7" stopOpacity=".42" />
          <stop offset=".75" stopColor="#eef2f7" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="base" x2="0" y2="1">
          <stop offset=".64" stopColor="#eef2f7" stopOpacity="0" />
          <stop offset="1" stopColor="#eef2f7" />
        </linearGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#48c3c6" />
          <stop offset="1" stopColor="#b7e0e3" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency=".64" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <path
          id="pine"
          d="M0 0 -2 5 -1 5 -4 10 -2 10 -5 16 -2 15 -6 21 0 20 6 21 3 15 5 16 2 10 4 11 1 5 2 6Z"
        />
      </defs>
      <circle cx="426" cy="75" r="48" fill="url(#sun)" />
      {[43, 48, 68, 71, 76, 89].map((y, i) => (
        <ellipse
          key={y}
          cx={i % 2 ? 362 : 470}
          cy={y}
          rx={36 + 11 * (i % 4)}
          ry={i % 2 ? 1 : 2}
          fill="#eef2f7"
          opacity=".84"
        />
      ))}
      {layers.map((l, i) => (
        <g key={i} fill={['#d2dfe9', '#bacede', '#86a7c1', '#547795', '#1e4262'][i]}>
          <path d={ridge(l, i)} />
          {i > 1 &&
            Array.from({ length: 219 }, (_, j) => {
              const x = 170 + j * 2.7,
                t = (x / 760) * (l.length - 1),
                n = Math.floor(t)
              const s = (0.2 + Math.abs(Math.sin(j * 17.764)) ** 4 * 0.7) * (i - 1) * 0.48
              return (
                <use
                  key={j}
                  href="#pine"
                  transform={
                    'translate(' +
                    x +
                    ' ' +
                    (l[n] + (l[n + 1] - l[n]) * (t - n) - s * 16 + 3 * Math.cos(j * 43)) +
                    ') scale(' +
                    s +
                    ')'
                  }
                />
              )
            })}
        </g>
      ))}
      <g transform="translate(562 28)" fill="#193956">
        <path d="M-1 26 0 -13 1 26M-4 20H4L2 15H-2Z" />
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse key={i} cy={i * 2.4} rx={1.5 + i * 0.26} ry="1" />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={'translate(0 ' + (21 + i * 15) + ') scale(' + (1 + i * 0.118) + ' 1)'}>
            <path d="M0 -5Q-13 6 -24 5L-27 3Q-26 8 -16 10V12H-12V19H12V12H16V10Q26 8 27 3L24 5Q13 6 0 -5M-18 15H18V16H-18Z" />
            {[-9, -5, 3, 7].map((x) => (
              <rect key={x} x={x} y={12} width="2" height="3" fill="#819db3" />
            ))}
          </g>
        ))}
        <path d="M-21 97H21V111H-21Z" />
      </g>
      <g filter="url(#grain)" opacity=".17">
        <rect width="760" height="190" />
      </g>
      <rect width="760" height="190" fill="url(#base)" />
      <rect width="760" height="190" fill="url(#mist)" />
      <g fill="none" stroke="#44627c" strokeWidth="1.3">
        {[
          [300, 46],
          [316, 40],
          [345, 51],
          [326, 58],
          [493, 35],
        ].map(([x, y]) => (
          <path key={x} d={'M' + x + ' ' + y + 'q4 -1 6 3 1 -4 6 -5'} />
        ))}
      </g>
    </svg>
  )
})

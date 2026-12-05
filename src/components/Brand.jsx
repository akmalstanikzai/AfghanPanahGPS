import { useId } from 'react'
import logo from '../assets/afghan-panah-brand.png'

export default function Brand({ light = false }) {
  const id = `brand-${useId().replace(/:/g, '')}`
  return (
    <div className="w-full max-w-sm">
      <svg viewBox="0 0 2403 502" className="block h-auto w-full" role="img" aria-label="Afghan Panah GPS">
        <defs>
          <filter id={`${id}-cutout`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 -1 0 1  0 0 -1 0 1  0 0 -1 0 1  0 0 0 1 0" />
          </filter>
          <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="2403" height="502" style={{maskType:'luminance'}}>
            <image href={logo} width="2403" height="502" filter={`url(#${id}-cutout)`} />
          </mask>
          <filter id={`${id}-color`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 1  -1 1 0 0 1  -1 0 1 0 1  0 0 0 1 0" />
          </filter>
        </defs>
        <g mask={`url(#${id}-mask)`}>
          <image href={logo} width="2403" height="502" filter={light ? `url(#${id}-color)` : undefined} />
        </g>
      </svg>
    </div>
  )
}

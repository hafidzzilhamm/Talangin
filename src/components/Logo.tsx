const STRUK =
  'M8 2h48a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-8v13l-5.33-5L37.33 32 32 27l-5.33 5-5.34-5L16 32V19H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z'
const SOBEKAN = 'M16 39l5.33-5L26.67 39 32 34l5.33 5 5.34-5L48 39v24H16z'

/**
 * Huruf T dari struk, ujungnya disobek jadi bagian satu orang. Bentuknya sama dengan di
 * index.html (layar pembuka) dan public/favicon.svg.
 */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-2 0 68 68" aria-hidden="true" className={`logo ${className}`}>
      <path
        className="fill-aksen-teks"
        d={STRUK}
      />
      <path
        className="fill-(--sobekan)"
        transform="translate(2 0) rotate(-5 32 50)"
        d={SOBEKAN}
      />
    </svg>
  )
}

/** Sobekannya kembali menyatu dengan struknya, lalu dicap lunas. Animasinya di index.css. */
export function StrukLunas({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-2 0 68 68" aria-hidden="true" className={`struk-lunas ${className}`}>
      <path className="fill-di-aksen" d={STRUK} />
      <path className="sobekan fill-di-aksen" d={SOBEKAN} />
      <g className="cap">
        <rect x="1" y="25" width="62" height="21" rx="6" className="fill-awas" />
        <text x="32" y="41" textAnchor="middle" className="fill-di-awas font-judul text-[16px]">
          LUNAS
        </text>
      </g>
    </svg>
  )
}

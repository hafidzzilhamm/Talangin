import { SOBEKAN, STRUK } from '../lib/bentukLogo'

/** Huruf T dari struk, ujungnya disobek jadi bagian satu orang. */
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

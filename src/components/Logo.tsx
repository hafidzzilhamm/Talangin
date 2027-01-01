/**
 * Huruf T dari struk, ujungnya disobek jadi bagian satu orang. Bentuknya sama dengan di
 * index.html (layar pembuka) dan public/favicon.svg.
 */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-2 0 68 68" aria-hidden="true" className={`logo ${className}`}>
      <path
        className="fill-aksen-teks"
        d="M8 2h48a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-8v13l-5.33-5L37.33 32 32 27l-5.33 5-5.34-5L16 32V19H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z"
      />
      <path
        className="fill-(--sobekan)"
        transform="translate(2 0) rotate(-5 32 50)"
        d="M16 39l5.33-5L26.67 39 32 34l5.33 5 5.34-5L48 39v24H16z"
      />
    </svg>
  )
}

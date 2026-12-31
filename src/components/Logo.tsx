/**
 * Piring yang dibagi tiga oleh celah berbentuk huruf T. Potongan atas yang beda warna adalah
 * yang nalangin. Gambarnya sama dengan di index.html (layar pembuka) dan public/favicon.svg.
 */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path className="fill-awas" d="M5 19a30 30 0 0 1 54 0z" />
      <path className="fill-aksen" d="M2.4 27H28v34.7A30 30 0 0 1 2.4 27zM36 27h25.6A30 30 0 0 1 36 61.7z" />
    </svg>
  )
}

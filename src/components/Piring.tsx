interface Props {
  nama: string
  terisi?: boolean
  besar?: boolean
}

/** Piring enamel yang mewakili satu orang. Terisi warna aksen saat dipilih. */
export function Piring({ nama, terisi = false, besar = false }: Props) {
  return (
    <span
      aria-hidden="true"
      translate="no"
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border-[2.5px] bg-lapis font-judul ${
        besar ? 'size-14 text-xl' : 'size-12 text-lg'
      } ${terisi ? 'border-aksen-teks text-di-aksen' : 'border-bibir text-redup'}`}
    >
      {/* Warnanya mengembang dari tengah saat orangnya dipilih. */}
      <span className={`absolute -inset-px rounded-full bg-aksen transition-[scale] duration-200 ease-out ${terisi ? 'scale-100' : 'scale-0'}`} />
      <span
        className={`absolute inset-[3px] rounded-full border-[1.5px] ${terisi ? 'border-lapis' : 'border-garis'}`}
      />
      <span className="relative">{Array.from(nama).slice(0, 2).join('')}</span>
    </span>
  )
}

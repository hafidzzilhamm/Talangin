interface Props {
  nama: string
  terisi?: boolean
  besar?: boolean
}

/** Piring tanah liat yang mewakili satu orang. Melesak saat kosong, menggembung warna aksen saat dipilih. */
export function Piring({ nama, terisi = false, besar = false }: Props) {
  return (
    <span
      aria-hidden="true"
      translate="no"
      className={`relative grid shrink-0 place-items-center rounded-full bg-lekuk font-judul font-semibold shadow-cekung ${
        besar ? 'size-14 text-xl' : 'size-12 text-lg'
      } ${terisi ? 'text-di-aksen' : 'text-tinta'}`}
    >
      <span
        className={`absolute inset-0 rounded-full bg-aksen shadow-timbul-aksen transition-[scale] duration-[260ms] ease-[cubic-bezier(0.3,1.7,0.5,1)] ${
          terisi ? 'scale-100' : 'scale-0'
        }`}
      />
      <span className="relative">{Array.from(nama).slice(0, 2).join('')}</span>
    </span>
  )
}

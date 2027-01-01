const UKURAN = {
  kecil: 'size-7 text-xs',
  sedang: 'size-12 text-lg',
  besar: 'size-14 text-xl',
}

interface Props {
  nama: string
  terisi?: boolean
  ukuran?: keyof typeof UKURAN
}

/** Piring tanah liat yang mewakili satu orang. Melesak saat kosong, menggembung warna aksen saat dipilih. */
export function Piring({ nama, terisi = false, ukuran = 'sedang' }: Props) {
  return (
    <span
      aria-hidden="true"
      translate="no"
      className={`relative grid shrink-0 place-items-center rounded-full bg-lekuk font-judul font-semibold shadow-cekung ${
        UKURAN[ukuran]
      } ${terisi ? 'text-di-aksen' : 'text-tinta'}`}
    >
      <span
        className={`absolute inset-0 rounded-full bg-aksen transition-[scale] duration-[260ms] ease-[cubic-bezier(0.3,1.7,0.5,1)] ${
          terisi ? 'scale-100' : 'scale-0'
        } ${ukuran === 'kecil' ? 'shadow-timbul-mini' : 'shadow-timbul-aksen'}`}
      />
      <span className="relative">{Array.from(nama).slice(0, 2).join('')}</span>
    </span>
  )
}

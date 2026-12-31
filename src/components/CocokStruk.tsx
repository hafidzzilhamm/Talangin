import { formatRupiah } from '../lib/format'
import { Pesan } from './Pesan'

/** Beda sekecil ini biasanya dari pembulatan di kasir. */
const BEDA_WAJAR = 100

interface Props {
  totalStruk: number
  total: number
  onAbaikan: () => void
}

export function CocokStruk({ totalStruk, total, onAbaikan }: Props) {
  const beda = total - totalStruk
  const wajar = Math.abs(beda) <= BEDA_WAJAR

  return (
    <div className="mb-4">
      {wajar ? (
        <p className="font-semibold">
          {beda === 0
            ? `Cocok sama total di struk, ${formatRupiah(totalStruk)}.`
            : `Beda ${formatRupiah(Math.abs(beda))} dari total di struk. Biasanya cuma pembulatan kasir.`}
        </p>
      ) : null}
      <Pesan>
        {wajar
          ? null
          : `Total di struk ${formatRupiah(totalStruk)}, di sini ${beda < 0 ? 'kurang' : 'lebih'} ${formatRupiah(Math.abs(beda))}. Cek lagi item, diskon, service, dan pajaknya.`}
      </Pesan>
      {wajar ? null : (
        <button type="button" className="tombol-teks -ml-2 text-sm" onClick={onAbaikan}>
          Abaikan bedanya
        </button>
      )}
    </div>
  )
}

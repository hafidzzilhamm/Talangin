import type { Orang } from '../types'
import { Pesan } from './Pesan'
import { Piring } from './Piring'

interface Props {
  orang: Orang[]
  pembayar: Orang | undefined
  peringatkan: boolean
  onPilih: (id: string) => void
  onRekening: (id: string, rekening: string) => void
}

export function Pembayar({ orang, pembayar, peringatkan, onPilih, onRekening }: Props) {
  return (
    <section id="pembayar" className="kartu" aria-labelledby="judul-pembayar">
      <h2 id="judul-pembayar" className="text-2xl leading-tight">
        Siapa yang bayar duluan?
      </h2>

      {orang.length === 0 ? (
        <p className="mt-1 text-sm text-redup">Pilihannya muncul setelah kamu nambahin orang.</p>
      ) : (
        <div role="radiogroup" aria-labelledby="judul-pembayar" className="-mx-2.5 mt-3 flex flex-wrap gap-y-2">
          {orang.map((o) => (
            <label
              key={o.id}
              className="flex w-19 cursor-pointer flex-col items-center gap-1 rounded-2xl py-1 has-focus-visible:outline-3 has-focus-visible:outline-aksen-teks"
            >
              <input
                type="radio"
                name="pembayar"
                value={o.id}
                checked={o.id === pembayar?.id}
                onChange={() => onPilih(o.id)}
                className="sr-only"
              />
              <Piring nama={o.nama} terisi={o.id === pembayar?.id} ukuran="besar" />
              <span translate="no" className="w-full truncate text-center text-sm font-semibold">
                {o.nama}
              </span>
            </label>
          ))}
        </div>
      )}
      <Pesan>{peringatkan && orang.length > 0 && !pembayar ? 'Pilih satu orang yang bayar duluan.' : null}</Pesan>

      {pembayar ? (
        <div className="mt-4">
          <label htmlFor="rekening" className="font-semibold break-words">
            Rekening atau e-wallet {pembayar.nama} (opsional)
          </label>
          <textarea
            id="rekening"
            name="rekening"
            rows={2}
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            placeholder="Misalnya BCA 1234567890…"
            value={pembayar.rekening}
            onChange={(e) => onRekening(pembayar.id, e.target.value)}
            className="bidang mt-1 block resize-none"
          />
        </div>
      ) : null}
    </section>
  )
}

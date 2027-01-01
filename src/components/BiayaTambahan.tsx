import { cekDiskon, cekPersen } from '../lib/validasi'
import type { Diskon, Tagihan } from '../types'
import { InputAngka, InputPersen } from './InputAngka'
import { Pesan } from './Pesan'

interface Props {
  diskon: Diskon
  service: number
  pajak: number
  subtotal: number
  onUbah: (perubahan: Partial<Pick<Tagihan, 'diskon' | 'service' | 'pajak'>>) => void
}

const JENIS = [
  { id: 'rp', label: 'Rp' },
  { id: 'persen', label: '%' },
] as const

export function BiayaTambahan({ diskon, service, pajak, subtotal, onUbah }: Props) {
  const salahDiskon = cekDiskon(diskon, subtotal)
  const bidangDiskon = {
    id: 'diskon',
    name: 'diskon',
    placeholder: '0',
    'aria-invalid': salahDiskon !== null,
    'aria-describedby': 'salah-diskon',
  }

  return (
    <section className="kartu" aria-labelledby="judul-biaya">
      <h2 id="judul-biaya" className="text-2xl leading-tight">
        Ada diskon, service, atau pajak?
      </h2>
      <p className="mt-1 text-sm text-redup">Kosongin aja kalau nggak ada.</p>

      <div className="mt-4">
        <label htmlFor="diskon" className="font-semibold">
          Diskon
        </label>
        <div className="mt-1 flex gap-2">
          {diskon.jenis === 'rp' ? (
            <InputAngka
              {...bidangDiskon}
              nilai={diskon.nilai === 0 ? null : diskon.nilai}
              onUbah={(nilai) => onUbah({ diskon: { jenis: 'rp', nilai: nilai ?? 0 } })}
            />
          ) : (
            <InputPersen
              {...bidangDiskon}
              nilai={diskon.nilai}
              onUbah={(nilai) => onUbah({ diskon: { jenis: 'persen', nilai } })}
            />
          )}
          <fieldset className="flex shrink-0 rounded-[1.25rem] bg-lekuk p-[0.3125rem] shadow-cekung">
            <legend className="sr-only">Satuan diskon</legend>
            {JENIS.map(({ id, label }) => (
              <label
                key={id}
                className="grid min-w-12 cursor-pointer place-items-center rounded-[0.9375rem] font-bold text-redup hover:text-tinta has-checked:bg-aksen has-checked:text-di-aksen has-checked:shadow-timbul-aksen has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-aksen-teks"
              >
                <input
                  type="radio"
                  name="jenis-diskon"
                  value={id}
                  aria-label={id === 'rp' ? 'Rupiah' : 'Persen'}
                  checked={diskon.jenis === id}
                  onChange={() => onUbah({ diskon: { jenis: id, nilai: 0 } })}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </fieldset>
        </div>
        <Pesan id="salah-diskon">{salahDiskon}</Pesan>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {(
          [
            ['service', 'Service', service],
            ['pajak', 'Pajak', pajak],
          ] as const
        ).map(([id, label, nilai]) => {
          const salah = cekPersen(nilai, label)
          return (
            <div key={id}>
              <label htmlFor={id} className="font-semibold">
                {label} (%)
              </label>
              <InputPersen
                id={id}
                name={id}
                placeholder="0"
                nilai={nilai}
                onUbah={(baru) => onUbah({ [id]: baru })}
                aria-invalid={salah !== null}
                aria-describedby={`salah-${id}`}
                className="mt-1"
              />
              <Pesan id={`salah-${id}`}>{salah}</Pesan>
            </div>
          )
        })}
      </div>
    </section>
  )
}

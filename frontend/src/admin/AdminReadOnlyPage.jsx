import { useEffect, useState } from 'react'
import { Card, DataTable } from '../components'

export default function AdminReadOnlyPage({ config }) {
  const [rows, setRows] = useState([])
  const [context, setContext] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    config.load()
      .then(({ rows: data, context: refs = {} }) => {
        if (!active) return
        setRows(data)
        setContext(refs)
      })
      .catch((loadError) => { if (active) setError(loadError.message || `${config.title} gagal dimuat.`) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [config])

  return (
    <div>
      <p className="text-sm text-blue-300">Data operasional</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">{config.title}</h1>
      <p className="mt-2 text-sm text-slate-400">{config.description}</p>
      <Card className="mt-6 p-4 sm:p-5">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-400">Memuat data...</p>
        ) : error ? (
          <p role="alert" className="rounded-lg bg-red-500/10 p-4 text-sm text-red-300">{error}</p>
        ) : (
          <DataTable
            rows={rows}
            columns={config.columns}
            searchFields={config.searchFields}
            searchPlaceholder={`Cari ${config.title.toLowerCase()}...`}
            filterKey={config.filterKey}
            filterLabel={config.filterLabel}
            filterOptions={config.filterOptions}
            context={context}
            emptyMessage={`Belum ada data ${config.title.toLowerCase()}.`}
          />
        )}
      </Card>
    </div>
  )
}

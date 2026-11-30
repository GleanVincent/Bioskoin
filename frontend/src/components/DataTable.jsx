import { useMemo, useState } from 'react'
import { Input } from './UI'

export default function DataTable({
  columns,
  rows,
  searchFields = [],
  searchPlaceholder = 'Cari data...',
  filterKey,
  filterLabel = 'Status',
  filterOptions = [],
  renderActions,
  emptyMessage = 'Data tidak ditemukan.',
  context,
}) {
  const [query, setQuery] = useState('')
  const [filterValue, setFilterValue] = useState('')

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id-ID')
    return rows.filter((row) => {
      const matchesQuery = !normalizedQuery || searchFields.some((field) =>
        String(typeof field === 'function' ? field(row, context) : row[field] || '')
          .toLocaleLowerCase('id-ID')
          .includes(normalizedQuery),
      )
      const matchesFilter = !filterKey || !filterValue || String(row[filterKey]) === filterValue
      return matchesQuery && matchesFilter
    })
  }, [context, filterKey, filterValue, query, rows, searchFields])

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input
          type="search"
          name="adminSearch"
          aria-label="Cari data"
          placeholder={searchPlaceholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="sm:max-w-sm"
        />
        {filterKey && (
          <label className="flex items-center gap-2 text-sm text-slate-400">
            <span className="shrink-0">{filterLabel}</span>
            <select value={filterValue} onChange={(event) => setFilterValue(event.target.value)} className="h-11 min-w-36 rounded-xl border border-cinema-700 bg-cinema-950/75 px-3 text-slate-100 outline-none focus:border-blue-accent">
              <option value="">Semua</option>
              {filterOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-cinema-700">
        <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
          <thead className="bg-cinema-800 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              {columns.map((column) => <th key={column.key} className="px-4 py-3 font-semibold">{column.label}</th>)}
              {renderActions && <th className="px-4 py-3 text-right font-semibold">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-cinema-700/70">
            {filteredRows.map((row) => (
              <tr key={row.id} className="bg-cinema-900/60 hover:bg-cinema-900">
                {columns.map((column) => (
                  <td key={column.key} className="max-w-72 px-4 py-3 text-slate-300">
                    {column.render ? column.render(row, context) : row[column.key] ?? '—'}
                  </td>
                ))}
                {renderActions && <td className="px-4 py-3"><div className="flex justify-end gap-2">{renderActions(row)}</div></td>}
              </tr>
            ))}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={columns.length + (renderActions ? 1 : 0)} className="px-4 py-12 text-center text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">Menampilkan {filteredRows.length} dari {rows.length} data</p>
    </div>
  )
}

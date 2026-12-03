import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable'
import FormModal from '../components/FormModal'
import { Button, Card, Modal } from '../components/UI'
import { useToast } from '../context/hooks'
import { USE_MOCK } from '../services/api'

export default function AdminResourcePage({ config }) {
  const { notify } = useToast()
  const [rows, setRows] = useState([])
  const [references, setReferences] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [refreshVersion, setRefreshVersion] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([
      config.service.list(),
      config.loadReferences ? config.loadReferences() : Promise.resolve({}),
    ])
      .then(([data, refs]) => {
        if (!active) return
        setRows(data)
        setReferences(refs)
        setLoadError('')
      })
      .catch((error) => {
        if (active) setLoadError(error.message || `Data ${config.title.toLowerCase()} gagal dimuat.`)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [config, refreshVersion])

  const fields = useMemo(() => config.fields(references), [config, references])
  const initialValue = editing
    ? config.toForm(editing)
    : Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? '']))

  const saveItem = async (values) => {
    config.validate?.(values, rows, editing?.id, references)
    const payload = config.fromForm(values)
    if (editing) await config.service.update(editing.id, payload)
    else await config.service.create(payload)

    setModalOpen(false)
    setEditing(null)
    notify(`${config.singular} berhasil ${editing ? 'diperbarui' : 'ditambahkan'}.`, 'success')
    setRefreshVersion((current) => current + 1)
  }

  const confirmDelete = async () => {
    if (!deleting || deleteLoading) return
    setDeleteLoading(true)
    setDeleteError('')
    try {
      await config.beforeDelete?.(deleting)
      await config.service.remove(deleting.id)
      setDeleting(null)
      notify(`${config.singular} berhasil dihapus.`, 'success')
      setRefreshVersion((current) => current + 1)
    } catch (error) {
      setDeleteError(error.message || 'Data gagal dihapus.')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-blue-300">Kelola data</p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">{config.title}</h1>
          <p className="mt-2 text-sm text-slate-400">{config.description}</p>
        </div>
        <Button onClick={() => { setEditing(null); setModalOpen(true) }} disabled={loading}>
          + Tambah {config.singular}
        </Button>
      </div>

      <Card className="p-4 sm:p-5">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-400">Memuat data...</p>
        ) : loadError ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-500/10 p-4 text-sm text-red-300">
            <span>{loadError}</span>
            <Button size="sm" variant="secondary" onClick={() => { setLoading(true); setRefreshVersion((current) => current + 1) }}>Coba lagi</Button>
          </div>
        ) : (
          <DataTable
            columns={config.columns}
            rows={rows}
            searchFields={config.searchFields}
            searchPlaceholder={`Cari ${config.title.toLowerCase()}...`}
            context={references}
            emptyMessage={`Belum ada data ${config.title.toLowerCase()}.`}
            renderActions={(row) => (
              <>
                <Button size="sm" variant="secondary" onClick={() => { setEditing(row); setModalOpen(true) }}>Ubah</Button>
                <Button size="sm" variant="danger" onClick={() => { setDeleteError(''); setDeleting(row) }}>Hapus</Button>
              </>
            )}
          />
        )}
      </Card>

      {modalOpen && (
        <FormModal
          key={editing?.id || 'new'}
          open={modalOpen}
          onClose={() => { setModalOpen(false); setEditing(null) }}
          title={editing ? `Ubah ${config.singular}` : `Tambah ${config.singular}`}
          fields={fields}
          initialValue={initialValue}
          onSubmit={saveItem}
        />
      )}

      <Modal
        open={Boolean(deleting)}
        onClose={() => { if (!deleteLoading) setDeleting(null) }}
        title={`Hapus ${config.singular}?`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={deleteLoading} onClick={() => setDeleting(null)}>Batal</Button>
            <Button variant="danger" disabled={deleteLoading} onClick={confirmDelete}>
              {deleteLoading ? 'Menghapus...' : 'Ya, hapus'}
            </Button>
          </div>
        }
      >
        <p className="text-slate-300">Data <strong>{deleting?.title || deleting?.name || deleting?.code || deleting?.id}</strong> {USE_MOCK ? 'akan dihapus permanen dari data mock lokal.' : 'akan dihapus permanen.'}</p>
        {config.deleteNote && <p className="mt-2 text-xs text-amber-300">{config.deleteNote}</p>}
        {deleteError && <p role="alert" className="mt-3 text-sm text-red-300">{deleteError}</p>}
      </Modal>
    </div>
  )
}

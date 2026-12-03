import { useId, useState } from 'react'
import { Button, Input, Modal, Spinner } from './UI'

const MAX_SOURCE_IMAGE_SIZE = 10 * 1024 * 1024
const MAX_POSTER_SIZE = 150 * 1024
const acceptedImageTypes = ['image/jpeg', 'image/png', 'image/webp']

const encodePoster = async (file) => {
  if (!acceptedImageTypes.includes(file.type)) {
    throw new Error('Pilih gambar JPG, PNG, atau WebP.')
  }
  if (file.size > MAX_SOURCE_IMAGE_SIZE) {
    throw new Error('Ukuran gambar maksimal 10 MB.')
  }

  const imageUrl = URL.createObjectURL(file)
  try {
    const image = new Image()
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = () => reject(new Error('Gambar tidak dapat dibuka. Coba pilih file lain.'))
      image.src = imageUrl
    })

    const scale = Math.min(1, 600 / image.naturalWidth, 900 / image.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Browser tidak dapat memproses gambar ini.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    let posterBlob
    for (const quality of [0.82, 0.7, 0.58, 0.46]) {
      posterBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
      if (posterBlob && posterBlob.size <= MAX_POSTER_SIZE) break
    }
    if (!posterBlob || posterBlob.size > MAX_POSTER_SIZE) {
      throw new Error('Poster terlalu besar setelah dikompres. Coba gambar lain.')
    }

    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result)
        else reject(new Error('Poster gagal disiapkan. Coba pilih gambar lain.'))
      }
      reader.onerror = () => reject(new Error('Poster gagal dibaca. Coba pilih gambar lain.'))
      reader.readAsDataURL(posterBlob)
    })
  } finally {
    URL.revokeObjectURL(imageUrl)
  }
}

export default function FormModal({
  open,
  onClose,
  title,
  fields,
  initialValue,
  onSubmit,
  submitLabel = 'Simpan',
}) {
  const formId = useId()
  const [values, setValues] = useState(() => initialValue)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [loading, setLoading] = useState(false)

  const updateValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setSubmitError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    fields.forEach((field) => {
      const value = values[field.name]
      if (field.type === 'image' && errors[field.name]) {
        nextErrors[field.name] = errors[field.name]
      } else if (field.required && !String(value ?? '').trim()) {
        nextErrors[field.name] = `${field.label} wajib diisi.`
      } else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        nextErrors[field.name] = 'Format email tidak valid.'
      } else if (field.type === 'number' && value !== '' && !Number.isFinite(Number(value))) {
        nextErrors[field.name] = 'Masukkan angka yang valid.'
      } else if (field.type === 'number' && value !== '' && field.min !== undefined && Number(value) < field.min) {
        nextErrors[field.name] = `Nilai minimal ${field.min}.`
      } else if (field.validate) {
        nextErrors[field.name] = field.validate(value, values) || ''
      }
    })
    const validationErrors = Object.fromEntries(Object.entries(nextErrors).filter(([, error]) => error))
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length) return

    setLoading(true)
    setSubmitError('')
    try {
      await onSubmit(values)
    } catch (error) {
      setSubmitError(error.message || 'Data gagal disimpan.')
    } finally {
      setLoading(false)
    }
  }

  const handleImageChange = async (field, event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    setSubmitError('')
    try {
      updateValue(field.name, await encodePoster(file))
    } catch (error) {
      setErrors((current) => ({ ...current, [field.name]: error.message || 'Gambar gagal diproses.' }))
      input.value = ''
    }
  }

  return (
    <Modal open={open} onClose={() => { if (!loading) onClose() }} title={title} footer={
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" disabled={loading} onClick={onClose}>Batal</Button>
        <Button type="submit" form={formId} disabled={loading}>
          {loading ? <Spinner label="Menyimpan..." size="sm" /> : submitLabel}
        </Button>
      </div>
    }>
      <form id={formId} className="max-h-[65vh] space-y-4 overflow-y-auto pr-1" onSubmit={handleSubmit} noValidate>
        {fields.map((field) => {
          const options = typeof field.options === 'function' ? field.options(values) : field.options
          if (field.type === 'image') {
            return (
              <div key={field.name}>
                <label htmlFor={`${formId}-${field.name}`} className="mb-2 block text-sm font-medium text-slate-300">{field.label}</label>
                <input
                  id={`${formId}-${field.name}`}
                  type="file"
                  accept={field.accept || 'image/jpeg,image/png,image/webp'}
                  onChange={(event) => handleImageChange(field, event)}
                  className={`w-full rounded-xl border bg-cinema-950/75 px-3 py-2 text-sm text-slate-100 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-accent file:px-3 file:py-2 file:font-semibold file:text-white hover:file:bg-blue-400 ${errors[field.name] ? 'border-danger-500' : 'border-cinema-700'}`}
                />
                {field.helpText && <p className="mt-1.5 text-xs text-slate-400">{field.helpText}</p>}
                {values[field.name] && (
                  <div className="mt-3 flex items-start gap-3">
                    <img src={values[field.name]} alt="Pratinjau poster film" className="h-36 w-24 rounded-md border border-cinema-700 object-cover" />
                    {field.clearable && (
                      <Button type="button" size="sm" variant="secondary" onClick={() => updateValue(field.name, '')}>
                        Hapus poster
                      </Button>
                    )}
                  </div>
                )}
                {errors[field.name] && <p className="mt-1.5 text-sm text-red-400">{errors[field.name]}</p>}
              </div>
            )
          }

          if (field.type === 'select') {
            return (
              <div key={field.name}>
                <label htmlFor={`${formId}-${field.name}`} className="mb-2 block text-sm font-medium text-slate-300">{field.label}</label>
                <select
                  id={`${formId}-${field.name}`}
                  required={field.required}
                  value={values[field.name] ?? ''}
                  onChange={(event) => updateValue(field.name, event.target.value)}
                  className={`h-11 w-full rounded-xl border bg-cinema-950/75 px-3 text-slate-100 outline-none focus:border-blue-accent ${errors[field.name] ? 'border-danger-500' : 'border-cinema-700'}`}
                >
                  <option value="">{field.placeholder || `Pilih ${field.label.toLowerCase()}`}</option>
                  {(options || []).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                {errors[field.name] && <p className="mt-1.5 text-sm text-red-400">{errors[field.name]}</p>}
              </div>
            )
          }

          if (field.type === 'textarea') {
            return (
              <div key={field.name}>
                <label htmlFor={`${formId}-${field.name}`} className="mb-2 block text-sm font-medium text-slate-300">{field.label}</label>
                <textarea
                  id={`${formId}-${field.name}`}
                  required={field.required}
                  rows={field.rows || 3}
                  value={values[field.name] ?? ''}
                  placeholder={field.placeholder}
                  onChange={(event) => updateValue(field.name, event.target.value)}
                  className={`w-full rounded-xl border bg-cinema-950/75 px-3 py-2 text-slate-100 outline-none focus:border-blue-accent ${errors[field.name] ? 'border-danger-500' : 'border-cinema-700'}`}
                />
                {errors[field.name] && <p className="mt-1.5 text-sm text-red-400">{errors[field.name]}</p>}
              </div>
            )
          }

          return (
            <div key={field.name}>
              <Input
                id={`${formId}-${field.name}`}
                label={field.label}
                name={field.name}
                type={field.type || 'text'}
                required={field.required}
                min={field.min}
                max={field.max}
                step={field.step}
                placeholder={field.placeholder}
                value={values[field.name] ?? ''}
                error={errors[field.name]}
                onChange={(event) => updateValue(field.name, event.target.value)}
              />
              {field.helpText && <p className="mt-1.5 text-xs text-slate-400">{field.helpText}</p>}
            </div>
          )
        })}
        {submitError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{submitError}</p>}
      </form>
    </Modal>
  )
}

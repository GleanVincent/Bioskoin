import Button from './Button'
import Input from './Input'

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Cari judul film...',
  className = '',
}) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit?.(value.trim())
  }

  return (
    <form onSubmit={handleSubmit} className={`flex gap-2 ${className}`}>
      <Input
        aria-label="Cari film"
        name="search"
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0"
      />
      <Button type="submit" className="shrink-0">Cari</Button>
    </form>
  )
}

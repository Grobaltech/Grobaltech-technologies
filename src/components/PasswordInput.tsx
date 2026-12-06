import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type PasswordInputProps = {
  value: string
  onChange: (value: string) => void
  className?: string
  autoComplete?: string
  required?: boolean
  id?: string
  name?: string
  placeholder?: string
  'aria-label'?: string
}

export default function PasswordInput({ value, onChange, className = '', autoComplete = 'current-password', required = false, id, name, placeholder, 'aria-label': ariaLabel }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  return <span className="relative block">
    <input id={id} name={name} required={required} type={visible ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} aria-label={ariaLabel} className={className + ' pr-12'} />
    <button type="button" onClick={() => setVisible(current => !current)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} className="absolute inset-y-0 right-2 my-auto grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
      {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
  </span>
}

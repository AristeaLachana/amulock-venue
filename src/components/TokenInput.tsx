import { useState, type FormEvent } from 'react'
import { extractToken } from '../api/amulock'
import { useI18n } from '../i18n'
import { Button, Input } from './ui'

interface TokenInputProps {
  onSubmit: (token: string) => void
  busy?: boolean
}

/** Manual fallback for scanning: paste or type an Amulock code. */
export function TokenInput({ onSubmit, busy = false }: TokenInputProps) {
  const { t } = useI18n()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const token = extractToken(value)
    if (!token) {
      setError(t('token.invalid'))
      return
    }
    setError(null)
    setValue('')
    onSubmit(token)
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-basic/12 pt-4">
      <label htmlFor="token-input" className="mb-1.5 block text-sm font-semibold text-basic/85">
        {t('token.label')}
      </label>
      <div className="flex gap-2">
        <Input
          id="token-input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="c_XXXXXXXXXXXXXXXXXXXXXX"
          className="font-mono text-xs sm:text-sm"
          autoComplete="off"
          spellCheck={false}
        />
        <Button type="submit" variant="outline" loading={busy} className="shrink-0">
          {t('token.lookUp')}
        </Button>
      </div>
      {error ? <p className="mt-1.5 inline-flex rounded-md bg-error/15 px-2 py-0.5 text-xs font-bold text-basic">{error}</p> : null}
    </form>
  )
}

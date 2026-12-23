"use client"

import { Suspense, FormEvent, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { LibrianMark } from '@/components/LibrianBrand'

function ResetPasswordContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { confirmPasswordReset } = useAuth()
  const token = (searchParams.get('token') || '').trim()

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!token) {
      setError('Link de redefinição inválido ou incompleto.')
      return
    }
    if (password.length < 8) {
      setError('A senha deve ter no mínimo 8 caracteres.')
      return
    }
    if (password !== confirm) {
      setError('As senhas não conferem.')
      return
    }

    setSubmitting(true)
    try {
      await confirmPasswordReset(token, password)
      router.push('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível redefinir a senha.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-panel animate-slide-up">
        <div className="auth-brand">
          <div className="auth-brand-mark">
            <LibrianMark variant="on-brass" className="w-10 h-10" />
          </div>
          <h1 className="auth-brand-title">Nova senha</h1>
          <p className="auth-brand-subtitle">Defina uma nova senha para sua conta Librian</p>
        </div>

        {!token ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-[var(--danger)]">Token de redefinição ausente.</p>
            <Link href="/login" className="btn-primary">
              Voltar para o login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="field-label" htmlFor="new-password">Nova senha</label>
              <input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                required
                minLength={8}
                maxLength={72}
                className="field-input"
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="confirm-password">Confirmar senha</label>
              <input
                id="confirm-password"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repita a nova senha"
                required
                minLength={8}
                maxLength={72}
                className="field-input"
                autoComplete="new-password"
              />
            </div>
            {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Salvando...' : 'Redefinir senha e entrar'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="auth-shell">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  )
}

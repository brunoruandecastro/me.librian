"use client"

import Layout from "@/components/Layout"
import ProtectedRoute from "@/components/ProtectedRoute"
import Link from "next/link"
import { FormEvent, useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import {
  ProfileIcon,
  BrandIcon,
  ReadIcon,
  ReadingIcon,
  RatingIcon,
  DateIcon,
  SettingsIcon,
  ShelfIcon,
} from "@/lib/icons"
import { buildApiUrl } from "@/config/apis"
import { bookService, UserStats } from "@/services/bookService"

const generateAvatarUrl = (name: string, email: string) => {
  const seed = name || email || 'user'
  return buildApiUrl.dicebear.initials(seed)
}

type TabId = 'overview' | 'edit' | 'security'

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const { user: authUser, loading: authLoading, token, updateProfile, changePassword } = useAuth()
  const [userStats, setUserStats] = useState<UserStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [imageError, setImageError] = useState(false)

  // Edit profile form state
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [bio, setBio] = useState('')
  const [picture, setPicture] = useState('')
  const [publicShelf, setPublicShelf] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  // Security form state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (!authUser) return
    setName(authUser.name || '')
    setHandle(authUser.handle || '')
    setBio(authUser.bio || '')
    setPicture(authUser.picture || '')
    setPublicShelf(Boolean(authUser.publicShelf))
    setImageError(false)
  }, [authUser])

  useEffect(() => {
    const fetchUserStats = async () => {
      if (!authUser || !token) return
      try {
        setStatsLoading(true)
        setUserStats(await bookService.getUserStats())
      } catch {
        setUserStats(null)
      } finally {
        setStatsLoading(false)
      }
    }
    fetchUserStats()
  }, [authUser, token])

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setProfileMsg(null)
    setSavingProfile(true)
    try {
      await updateProfile({
        name,
        handle: handle.trim() || undefined,
        bio: bio.trim() || undefined,
        picture: picture.trim() || undefined,
        publicShelf,
      })
      setProfileMsg({ type: 'success', text: 'Perfil atualizado com sucesso.' })
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível salvar o perfil.',
      })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: 'A nova senha deve ter no mínimo 8 caracteres.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'As senhas não conferem.' })
      return
    }
    setSavingPassword(true)
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMsg({ type: 'success', text: 'Senha alterada com sucesso.' })
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Não foi possível alterar a senha.',
      })
    } finally {
      setSavingPassword(false)
    }
  }

  const publicUrl = authUser?.handle && typeof window !== 'undefined'
    ? `${window.location.origin}/u/${authUser.handle}`
    : authUser?.handle
      ? `/u/${authUser.handle}`
      : ''

  const handleCopyPublicUrl = async () => {
    if (!publicUrl || typeof navigator === 'undefined') return
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const stats = userStats || {
    totalBooks: 0,
    readBooks: 0,
    readingBooks: 0,
    ownedBooks: 0,
    wishlistBooks: 0,
    donatingBooks: 0,
    sellingBooks: 0,
    averageRating: null,
    pagesRead: 0,
    joinDate: '',
  }

  const avatarSrc = authUser?.picture || (authUser ? generateAvatarUrl(authUser.name, authUser.email) : '')

  return (
    <ProtectedRoute>
      <Layout>
        {authLoading || statsLoading || !authUser ? (
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
            </div>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto px-4">
            <div className="relative mb-8">
              <div className="h-44 bg-gradient-to-br from-accent via-accent-dark to-accent rounded-3xl" />
              <div className="relative -mt-20 px-6 md:px-8 pb-4">
                <div className="bg-card border-ultra-subtle rounded-3xl p-6 md:p-8 shadow-xl">
                  <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
                    <div className="w-24 h-24 rounded-3xl overflow-hidden border-4 border-surface shadow-lg bg-surface-secondary flex items-center justify-center shrink-0">
                      {!imageError && avatarSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarSrc}
                          alt={authUser.name || 'Avatar'}
                          className="w-full h-full object-cover"
                          onError={() => setImageError(true)}
                        />
                      ) : (
                        <ProfileIcon className="w-12 h-12 text-accent" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-3 mb-1">
                        <h1 className="text-3xl font-serif font-bold text-text-primary">{authUser.name}</h1>
                        {authUser.handle && (
                          <span className="text-sm text-[var(--accent-light)] font-medium">
                            @{authUser.handle}
                          </span>
                        )}
                      </div>
                      <p className="text-text-secondary mb-2">{authUser.email}</p>
                      {authUser.bio && (
                        <p className="text-sm text-text-secondary mb-3 max-w-2xl">{authUser.bio}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
                        {stats.joinDate && (
                          <div className="flex items-center gap-2">
                            <DateIcon className="w-4 h-4" />
                            <span>Membro desde {new Date(stats.joinDate).toLocaleDateString('pt-BR')}</span>
                          </div>
                        )}
                        <span className="px-2.5 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium">
                          {authUser.emailVerified ? 'Email confirmado' : 'Email pendente'}
                        </span>
                        {authUser.publicShelf && authUser.handle && (
                          <Link
                            href={`/u/${authUser.handle}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-muted)] text-[var(--accent-light)] text-xs font-semibold hover:bg-[var(--accent)]/25"
                          >
                            <ShelfIcon className="w-3.5 h-3.5" />
                            Ver estante pública
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap border-b border-border-subtle mb-8">
              {[
                { id: 'overview' as const, label: 'Visão Geral', icon: ProfileIcon },
                { id: 'edit' as const, label: 'Editar Perfil e Estante Pública', icon: SettingsIcon },
                { id: 'security' as const, label: 'Segurança', icon: BrandIcon },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 px-5 py-4 border-b-2 transition-all duration-200 font-semibold text-sm ${
                      activeTab === tab.id
                        ? 'border-accent text-accent'
                        : 'border-transparent text-text-secondary hover:text-accent'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {activeTab === 'overview' && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {[
                  { label: 'Total de Livros', value: stats.totalBooks, icon: BrandIcon },
                  { label: 'Livros Lidos', value: stats.readBooks, icon: ReadIcon },
                  { label: 'Lendo Agora', value: stats.readingBooks, icon: ReadingIcon },
                  {
                    label: 'Avaliação Média',
                    value: stats.averageRating != null ? `${stats.averageRating}/5` : '—',
                    icon: RatingIcon,
                  },
                ].map((stat) => {
                  const Icon = stat.icon
                  return (
                    <div key={stat.label} className="bg-card border-ultra-subtle rounded-2xl p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-accent/10">
                          <Icon className="w-6 h-6 text-accent" />
                        </div>
                        <div>
                          <p className="text-sm text-text-secondary font-medium">{stat.label}</p>
                          <p className="text-2xl font-serif font-bold text-text-primary">{stat.value}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div className="bg-card border-ultra-subtle rounded-2xl p-6 col-span-2 lg:col-span-4">
                  <p className="text-sm text-text-secondary mb-1">Páginas lidas</p>
                  <p className="text-2xl font-serif font-bold text-text-primary">
                    {stats.pagesRead.toLocaleString()}
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'edit' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-card border-ultra-subtle rounded-3xl p-6 md:p-8 space-y-6 max-w-2xl mb-12"
              >
                <div>
                  <h2 className="text-2xl font-serif font-bold text-text-primary mb-1">Editar Perfil</h2>
                  <p className="text-sm text-text-secondary">
                    Personalize como você aparece na plataforma e controle a visibilidade pública da sua estante.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="profile-name">Nome</label>
                    <input
                      id="profile-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      maxLength={120}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="profile-handle">Handle público (@)</label>
                    <input
                      id="profile-handle"
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="ex: bruno-castro"
                      maxLength={40}
                      disabled={Boolean(authUser.handleChangeAvailableAt)}
                      className="field-input disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    {authUser.handleChangeAvailableAt ? (
                      <div className="mt-1.5 space-y-1.5 text-xs text-[var(--warning)]">
                        <p>
                          Você alterou seu handle recentemente. Nova troca disponível a partir de{' '}
                          <strong>
                            {new Date(authUser.handleChangeAvailableAt).toLocaleDateString('pt-BR')}
                          </strong>
                          .
                        </p>
                        {authUser.previousHandle && (
                          <button
                            type="button"
                            disabled={savingProfile}
                            onClick={async () => {
                              setProfileMsg(null)
                              setSavingProfile(true)
                              try {
                                await updateProfile({
                                  name: name || authUser.name,
                                  handle: authUser.previousHandle || undefined,
                                  bio: bio.trim() || undefined,
                                  picture: picture.trim() || undefined,
                                  publicShelf,
                                })
                                setProfileMsg({
                                  type: 'success',
                                  text: `Handle restaurado para @${authUser.previousHandle}.`,
                                })
                              } catch (err) {
                                setProfileMsg({
                                  type: 'error',
                                  text: err instanceof Error ? err.message : 'Não foi possível restaurar o handle.',
                                })
                              } finally {
                                setSavingProfile(false)
                              }
                            }}
                            className="underline underline-offset-2 text-[var(--accent-light)] hover:text-[var(--accent)]"
                          >
                            Voltar para @{authUser.previousHandle} (reservado por 14 dias)
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-text-muted">
                        3 a 40 caracteres. Após alterar, nova troca só após 14 dias (seu handle anterior fica reservado nesse período).
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="profile-picture">URL da foto de perfil</label>
                  <input
                    id="profile-picture"
                    type="url"
                    value={picture}
                    onChange={(e) => setPicture(e.target.value)}
                    placeholder="https://..."
                    maxLength={1024}
                    className="field-input"
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="profile-bio">Bio</label>
                  <textarea
                    id="profile-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Conte um pouco sobre o que você gosta de ler..."
                    rows={3}
                    maxLength={500}
                    className="field-input"
                  />
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)]/40 p-4 space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={publicShelf}
                      onChange={(e) => setPublicShelf(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[var(--accent)]"
                    />
                    <div>
                      <span className="font-semibold text-text-primary block">
                        Tornar minha estante pública
                      </span>
                      <span className="text-xs text-text-secondary">
                        Qualquer pessoa com o link poderá ver seus livros e prateleiras públicas (suas notas pessoais e email permanecem privados).
                      </span>
                    </div>
                  </label>

                  {authUser.publicShelf && authUser.handle && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <code className="text-xs text-[var(--accent-light)] bg-[var(--surface-input)] px-2.5 py-1.5 rounded-lg break-all flex-1">
                        {publicUrl}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyPublicUrl}
                        className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-[var(--accent)]"
                      >
                        {copiedLink ? 'Copiado!' : 'Copiar link'}
                      </button>
                    </div>
                  )}
                </div>

                {profileMsg && (
                  <p
                    className={`text-sm ${
                      profileMsg.type === 'success' ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {profileMsg.text}
                  </p>
                )}

                <button type="submit" disabled={savingProfile} className="btn-primary max-w-xs">
                  {savingProfile ? 'Salvando...' : 'Salvar alterações'}
                </button>
              </form>
            )}

            {activeTab === 'security' && (
              <form
                onSubmit={handleChangePassword}
                className="bg-card border-ultra-subtle rounded-3xl p-6 md:p-8 space-y-5 max-w-xl mb-12"
              >
                <div>
                  <h2 className="text-2xl font-serif font-bold text-text-primary mb-1">Alterar senha</h2>
                  <p className="text-sm text-text-secondary">
                    Use uma senha forte de pelo menos 8 caracteres para acessar sua conta.
                  </p>
                </div>

                {authUser.hasPassword && (
                  <div>
                    <label className="field-label" htmlFor="current-password">Senha atual</label>
                    <input
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="field-input"
                      autoComplete="current-password"
                    />
                  </div>
                )}

                <div>
                  <label className="field-label" htmlFor="new-password">Nova senha</label>
                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    maxLength={72}
                    placeholder="Mínimo 8 caracteres"
                    className="field-input"
                    autoComplete="new-password"
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="confirm-new-password">Confirmar nova senha</label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    maxLength={72}
                    className="field-input"
                    autoComplete="new-password"
                  />
                </div>

                {passwordMsg && (
                  <p
                    className={`text-sm ${
                      passwordMsg.type === 'success' ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                    }`}
                  >
                    {passwordMsg.text}
                  </p>
                )}

                <button type="submit" disabled={savingPassword} className="btn-primary max-w-xs">
                  {savingPassword ? 'Atualizando...' : 'Atualizar senha'}
                </button>
              </form>
            )}
          </div>
        )}
      </Layout>
    </ProtectedRoute>
  )
}

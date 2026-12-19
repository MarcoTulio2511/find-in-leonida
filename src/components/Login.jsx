import { useState } from 'react'
import { supabase } from '../lib/store.js'
import Logo from './Logo.jsx'

export default function Login() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [message, setMessage] = useState('')

  async function submit(e) {
    e.preventDefault()
    setStatus('sending')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        // Sem cadastro público: só entra quem já existe no Supabase.
        shouldCreateUser: false,
        emailRedirectTo: location.origin + location.pathname,
      },
    })
    if (error) {
      setStatus('error')
      setMessage(
        /signups not allowed|not found|otp_disabled/i.test(error.message)
          ? 'Esse e-mail não tem acesso.'
          : error.message,
      )
    } else {
      setStatus('sent')
    }
  }

  return (
    <div className="login">
      <div className="login__card">
        <Logo size="lg" />
        <p className="login__tagline">Seu progresso, sem spoilers</p>
        {status === 'sent' ? (
          <p className="login__sent">
            Link enviado para <strong>{email}</strong>. Abra o e-mail neste aparelho para entrar.
          </p>
        ) : (
          <form onSubmit={submit} className="login__form">
            <label className="field">
              <span className="sr-only">E-mail</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3z M3 6l9 7 9-7" /></svg>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="E-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button className="btn btn--primary btn--block" disabled={status === 'sending'}>
              {status === 'sending' ? 'Enviando…' : 'Enviar link de acesso'}
            </button>
            {status === 'error' && <p className="error">{message}</p>}
          </form>
        )}
      </div>
    </div>
  )
}

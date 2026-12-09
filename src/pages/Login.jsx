import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error } = await signIn(email, password)
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gold-100 via-gold-50 to-gold-200 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gold-800 tracking-tight">
            THY GRACE
          </h1>
          <p className="text-gold-700 font-semibold text-sm tracking-[0.3em] mt-1">
            GOLD BUYING AGENT
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gold-200 p-8">
          <h2 className="text-xl font-semibold text-gold-900 mb-6 text-center">
            Sign in to your account
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gold-800 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gold-300 focus:border-gold-500 focus:ring-2 focus:ring-gold-200 outline-none transition"
                placeholder="manager@thygrace.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gold-800 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gold-300 focus:border-gold-500 focus:ring-2 focus:ring-gold-200 outline-none transition"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gold-600 hover:bg-gold-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gold-700 mt-6">
          © {new Date().getFullYear()} Thy Grace Gold Buying Agent Ent.
        </p>
      </div>
    </div>
  )
}
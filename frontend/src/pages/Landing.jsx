import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Music2, Users, Radio, Sparkles } from 'lucide-react'
import client from '../api/client'

export default function Landing() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState(null) // 'success' | 'error' | null

  const handleSignup = async (e) => {
    e.preventDefault()
    try {
      await client.post('/api/v1/signups', { signup: { email } })
      setStatus('success')
      setEmail('')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="min-h-screen gradient-bg flex flex-col">
      {/* Header */}
      <header className="px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Music2 size={24} className="text-violet-400" />
          <span className="font-bold text-xl gradient-text">Resonate</span>
        </div>
        <div className="flex gap-3">
          <Link to="/login" className="text-sm text-slate-400 hover:text-white transition-colors px-4 py-2">
            Log in
          </Link>
          <Link
            to="/signup"
            className="text-sm bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Sign up
          </Link>
        </div>
      </header>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
        <div className="glass inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm text-violet-300 mb-8">
          <Sparkles size={14} />
          Music discovery powered by real taste
        </div>

        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
          Find your
          <br />
          <span className="gradient-text">music people</span>
        </h1>

        <p className="text-slate-400 text-lg md:text-xl max-w-xl mb-12 leading-relaxed">
          Connect with others who share your exact taste. Discover music through the people who get it.
          Your next favorite artist is already in someone's playlist.
        </p>

        {/* Waitlist form */}
        <form onSubmit={handleSignup} className="w-full max-w-md glass p-6 mb-12">
          <p className="text-sm text-slate-400 mb-4">Join the waitlist — launching soon</p>
          <div className="flex gap-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-violet-500 transition-colors"
            />
            <button
              type="submit"
              className="bg-violet-600 hover:bg-violet-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              Join
            </button>
          </div>
          {status === 'success' && (
            <p className="text-green-400 text-sm mt-3">You're on the list!</p>
          )}
          {status === 'error' && (
            <p className="text-red-400 text-sm mt-3">Something went wrong. Try again.</p>
          )}
        </form>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl w-full">
          {[
            { icon: Users, title: 'Music Matching', desc: 'Get matched with people who share your exact sonic fingerprint.' },
            { icon: Sparkles, title: 'Compatibility Score', desc: 'See exactly how aligned your taste is — down to genre and mood.' },
            { icon: Radio, title: 'Friend Discovery', desc: 'Unlock music your friends love that you\'ve never heard.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass p-6 text-left">
              <Icon size={24} className="text-violet-400 mb-3" />
              <h3 className="font-semibold text-white mb-2">{title}</h3>
              <p className="text-slate-400 text-sm">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

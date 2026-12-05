import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function checkBackend() {
      try {
        const response = await fetch('/api/health')

        if (!response.ok) {
          throw new Error('Backend request failed')
        }

        const data = await response.text()
        setMessage(data)
      } catch {
        setError('Unable to connect to the backend')
      } finally {
        setLoading(false)
      }
    }

    checkBackend()
  }, [])

  return (
    <main>
      <h1>Apollo Mission Notes</h1>
      <p>Explore and annotate Apollo 11 recordings.</p>

      <h2>Backend status</h2>

      {loading && <p>Connecting to backend...</p>}
      {error && <p>{error}</p>}
      {message && <p>{message}</p>}
    </main>
  )
}

export default App
import { useState } from 'react'

export default function Auth({ users, onLogin, onRegister }) {
  const [register, setRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  function submit(event) {
    event.preventDefault()
    const address = email.trim().toLowerCase()
    const existingUser = users.find(user => user.email === address)

    if (register) {
      if (existingUser) {
        setMessage('That email is already registered.')
        return
      }
      const account = { email: address, password: password, role: 'customer' }
      onRegister(account)
      onLogin(account)
      return
    }

    if (existingUser && existingUser.password === password) {
      onLogin(existingUser)
    } else {
      setMessage('Check your email and password.')
    }
  }

  return <main className="login">
    <h1>{register ? 'Create an account' : 'Log in'}</h1>
    <p>Local demo. Use made-up details. Refreshing resets the app.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button>{register ? 'Register' : 'Log in'}</button>
    </form>
    <button onClick={() => { setRegister(!register); setMessage('') }}>
      {register ? 'Back to login' : 'Create a customer account'}
    </button>
    {message && <p role="alert">{message}</p>}
    <p>Try customer@example.test or admin@example.test with password <b>demo123</b>.</p>
  </main>
}

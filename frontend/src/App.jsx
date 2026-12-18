import { useState } from 'react'
import './App.css'

function App() {
  const [page, setPage] = useState('home')
  const [role, setRole] = useState('Donor')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loggedIn, setLoggedIn] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()

    if (!email || !password || (page === 'register' && !name)) {
      alert('Please complete all required fields.')
      return
    }

    setLoggedIn(true)
    setPage('dashboard')
    setPassword('')
  }

  function logout() {
    setLoggedIn(false)
    setPage('home')
    setName('')
    setEmail('')
  }

  if (page === 'dashboard' && loggedIn) {
    return (
      <main className="dashboard">
        <nav className="navbar">
          <h2>HopeConnect <span>♥</span></h2>
          <button onClick={logout}>Logout</button>
        </nav>

        <section className="welcome">
          <p className="tagline">HOPE STARTS WITH YOU</p>
          <h1>Welcome, {name || role}!</h1>
          <p>You are exploring HopeConnect as a {role}.</p>

          <div className="dashboard-card">
            <h2>Your {role} Dashboard</h2>
            <p>
              Your account interface is ready.
              Donation and matching features will be added next.
            </p>
          </div>
        </section>
      </main>
    )
  }

  if (page === 'register' || page === 'login') {
    return (
      <main className="auth-page">
        <button className="back-button" onClick={() => setPage('home')}>
          ← Back to Home
        </button>

        <section className="auth-card">
          <h1>{page === 'register' ? 'Join HopeConnect' : 'Welcome Back!'}</h1>
          <p>
            {page === 'register'
              ? 'Create an account and become part of the change.'
              : 'Login to continue your journey of kindness.'}
          </p>

          {page === 'register' && (
            <>
              <h3>I want to join as a</h3>
              <div className="role-options">
                {['Donor', 'NGO', 'Volunteer'].map(item => (
                  <button
                    key={item}
                    className={role === item ? 'role active' : 'role'}
                    onClick={() => setRole(item)}
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </>
          )}

          <form onSubmit={handleSubmit}>
            {page === 'register' && (
              <label>
                Full Name / Organisation Name
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </label>
            )}

            <label>
              Email Address
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter a demo password"
                required
              />
            </label>

            <button className="submit-button" type="submit">
              {page === 'register' ? 'Create Account' : 'Login'}
            </button>
          </form>

          <p className="switch-page">
            {page === 'register'
              ? 'Already have an account?'
              : "Don't have an account?"}
            <button
              className="text-button"
              onClick={() => setPage(page === 'register' ? 'login' : 'register')}
            >
              {page === 'register' ? 'Login' : 'Register'}
            </button>
          </p>
        </section>
      </main>
    )
  }

  return (
    <>
      <nav className="navbar">
        <h2>HopeConnect <span>♥</span></h2>
        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#donations">Donations</a>
          <button onClick={() => setPage('login')}>Login</button>
        </div>
      </nav>

      <section className="hero" id="home">
        <p className="tagline">TOGETHER, WE CAN MAKE A DIFFERENCE</p>
        <h1>Small Acts of Kindness.<br />
          <span>Big Changes in Lives.</span>
        </h1>
        <p>
          Connect your donations with people and communities
          who need them. Every contribution creates hope.
        </p>
        <div className="actions">
          <button onClick={() => { setRole('Donor'); setPage('register') }}>
            Donate Now
          </button>
          <button className="outline" onClick={() => { setRole('NGO'); setPage('register') }}>
            Join as NGO
          </button>
        </div>
      </section>

      <section className="categories" id="donations">
        <h2>How Can You Help?</h2>
        <p>Choose what you would like to contribute.</p>
        <div className="cards">
          <article>🍱<h3>Food</h3><p>Share meals and essential groceries.</p></article>
          <article>👕<h3>Clothing</h3><p>Give clothes a second life.</p></article>
          <article>🧣<h3>Blankets</h3><p>Help someone stay warm.</p></article>
          <article>📚<h3>Education</h3><p>Donate books and school supplies.</p></article>
        </div>
      </section>

      <section className="about" id="about">
        <h2>One Platform. Many Helping Hands.</h2>
        <p>
          HopeConnect brings donors, NGOs and volunteers together
          to make donations easier, more transparent and meaningful.
        </p>
        <button onClick={() => setPage('register')}>Join HopeConnect</button>
      </section>

      <footer>
        <h3>HopeConnect ♥</h3>
        Connecting kindness with those who need it.
        <p>© 2026 HopeConnect. Made with purpose.</p>
      </footer>
    </>
  )
}

export default App

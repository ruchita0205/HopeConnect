
import { useEffect, useState } from "react";
import "./App.css";

// Your GitHub Codespaces backend URL
const API_BASE_URL =
  "https://cuddly-enigma-x5xqp5gwwqqp2vj4q-8000.app.github.dev";

// Convert backend response fields to the format used by our React UI
function formatDonation(item) {
  return {
    ...item,
    acceptedBy: item.accepted_by || "",
    volunteer: item.volunteer || "",
  };
}

function App() {
  const [page, setPage] = useState("home");
  const [role, setRole] = useState("Donor");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    category: "Food",
    quantity: "",
    location: "",
    description: "",
  });

  // Fetch donations from FastAPI backend
  async function fetchDonations() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/donations`);

      if (!response.ok) {
        throw new Error("Unable to fetch donations from backend.");
      }

      const data = await response.json();

      setDonations(
        (data.donations || []).map(formatDonation)
      );
    } catch (err) {
      setError(
        "Could not connect to HopeConnect backend. Please check that your backend server is running."
      );
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  // Load donations when application starts
  useEffect(() => {
    fetchDonations();
  }, []);

  function handleAuth(e) {
    e.preventDefault();
    setPassword("");
    setPage("dashboard");
  }

  // Create donation through backend
  async function addDonation(e) {
    e.preventDefault();

    setSubmitting(true);
    setError("");

    const newDonation = {
      ...form,
      donor: name || email,
    };

    try {
      const response = await fetch(`${API_BASE_URL}/donations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newDonation),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not create donation.");
      }

      setDonations((previous) => [
        ...previous,
        formatDonation(data.donation),
      ]);

      setForm({
        title: "",
        category: "Food",
        quantity: "",
        location: "",
        description: "",
      });

      alert("Your donation has been listed successfully!");

      setPage("dashboard");
    } catch (err) {
      setError(err.message);
      alert(err.message);
      console.error("Donation error:", err);
    } finally {
      setSubmitting(false);
    }
  }

  // Update donation status through backend
  async function updateStatus(id, status, person = "") {
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/donations/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status,
            updated_by: person || name || email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not update donation status."
        );
      }

      const updatedDonation = formatDonation(data.donation);

      setDonations((previous) =>
        previous.map((item) =>
          item.id === id ? updatedDonation : item
        )
      );
    } catch (err) {
      setError(err.message);
      alert(err.message);
      console.error("Status update error:", err);
    }
  }

  function logout() {
    setPage("home");
    setName("");
    setEmail("");
    setPassword("");
    setRole("Donor");
  }

  // Dashboard calculations
  const myDonations = donations.filter(
    (item) => item.donor === (name || email)
  );

  const availableCount = myDonations.filter(
    (item) => item.status === "Available"
  ).length;

  const acceptedCount = myDonations.filter(
    (item) =>
      item.status === "Accepted" ||
      item.status === "Picked Up"
  ).length;

  const deliveredCount = myDonations.filter(
    (item) => item.status === "Delivered"
  ).length;

  const ngoAvailable = donations.filter(
    (item) => item.status === "Available"
  );

  const ngoAccepted = donations.filter(
    (item) => item.status === "Accepted"
  );

  const ngoDelivered = donations.filter(
    (item) => item.status === "Delivered"
  );

  const volunteerTasks = donations.filter(
    (item) =>
      item.status === "Accepted" ||
      (item.status === "Picked Up" &&
        item.volunteer === (name || email))
  );

  const myVolunteerTasks = donations.filter(
    (item) => item.volunteer === (name || email)
  );

  // Registration and Login
  if (page === "register" || page === "login") {
    return (
      <main className="auth-page">
        <button
          className="back-button"
          onClick={() => setPage("home")}
        >
          ← Back to Home
        </button>

        <section className="auth-card">
          <h1>
            {page === "register"
              ? "Join HopeConnect"
              : "Welcome Back!"}
          </h1>

          <p>
            Be part of a community that makes a difference.
          </p>

          {page === "register" && (
            <>
              <h3>Choose your role</h3>

              <div className="role-options">
                {["Donor", "NGO", "Volunteer"].map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={
                      role === item ? "role active" : "role"
                    }
                    onClick={() => setRole(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </>
          )}

          <form onSubmit={handleAuth}>
            {page === "register" && (
              <label>
                Name / Organisation
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                />
              </label>
            )}

            <label>
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
              />
            </label>

            <label>
              Password
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Demo password only"
              />
            </label>

            <button className="submit-button">
              {page === "register"
                ? "Create Account"
                : "Login"}
            </button>
          </form>

          <p className="switch-page">
            {page === "register"
              ? "Already registered?"
              : "New here?"}

            <button
              className="text-button"
              onClick={() =>
                setPage(
                  page === "register" ? "login" : "register"
                )
              }
            >
              {page === "register" ? "Login" : "Register"}
            </button>
          </p>
        </section>
      </main>
    );
  }

  // Add Donation Page
  if (page === "addDonation") {
    return (
      <main className="auth-page">
        <button
          className="back-button"
          onClick={() => setPage("dashboard")}
        >
          ← Dashboard
        </button>

        <section className="auth-card">
          <h1>Add a Donation</h1>
          <p>Tell NGOs what you have available.</p>

          {error && <p className="error-message">{error}</p>}

          <form onSubmit={addDonation}>
            <label>
              Donation Title
              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Example: Winter blankets"
              />
            </label>

            <label>
              Category
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
              >
                <option>Food</option>
                <option>Clothing</option>
                <option>Blankets</option>
                <option>Education</option>
                <option>Hygiene</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Quantity
              <input
                required
                value={form.quantity}
                onChange={(e) =>
                  setForm({ ...form, quantity: e.target.value })
                }
                placeholder="Example: 20 blankets"
              />
            </label>

            <label>
              Pickup Location
              <input
                required
                value={form.location}
                onChange={(e) =>
                  setForm({ ...form, location: e.target.value })
                }
                placeholder="Enter area or city"
              />
            </label>

            <label>
              Description
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Add useful details"
                rows="3"
              />
            </label>

            <button
              className="submit-button"
              disabled={submitting}
            >
              {submitting
                ? "Submitting..."
                : "Submit Donation"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  // Dashboards
  if (page === "dashboard") {
    return (
      <main className="dashboard">
        <nav className="navbar">
          <h2>HopeConnect ♥</h2>

          <button onClick={logout}>Logout</button>
        </nav>

        <section className="welcome">
          <p className="tagline">HOPE STARTS WITH YOU</p>

          <h1>Welcome, {name || email}!</h1>
          <p>Your role: {role}</p>

          {error && (
            <p className="error-message">{error}</p>
          )}

          <button
            onClick={fetchDonations}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh Donations"}
          </button>

          {loading && (
            <p>Loading donations from HopeConnect server...</p>
          )}

          {!loading && donations.length === 0 && (
            <p>No donations found in the backend yet.</p>
          )}

          {/* DONOR DASHBOARD */}
          {role === "Donor" && (
            <>
              <div className="dashboard-stats">
                <StatCard
                  title="Total Donations"
                  value={myDonations.length}
                />

                <StatCard
                  title="Available"
                  value={availableCount}
                />

                <StatCard
                  title="Accepted / In Progress"
                  value={acceptedCount}
                />

                <StatCard
                  title="Delivered"
                  value={deliveredCount}
                />
              </div>

              <button onClick={() => setPage("addDonation")}>
                + Add New Donation
              </button>

              <h2 className="section-heading">
                My Donations
              </h2>

              <DonationList
                items={myDonations}
                role={role}
                updateStatus={updateStatus}
              />
            </>
          )}

          {/* NGO DASHBOARD */}
          {role === "NGO" && (
            <>
              <div className="dashboard-stats">
                <StatCard
                  title="Available"
                  value={ngoAvailable.length}
                />

                <StatCard
                  title="Accepted"
                  value={ngoAccepted.length}
                />

                <StatCard
                  title="Delivered"
                  value={ngoDelivered.length}
                />

                <StatCard
                  title="Total Listed"
                  value={donations.length}
                />
              </div>

              <h2 className="section-heading">
                All Donations
              </h2>

              <DonationList
                items={donations}
                role={role}
                person={name || email}
                updateStatus={updateStatus}
              />
            </>
          )}

          {/* VOLUNTEER DASHBOARD */}
          {role === "Volunteer" && (
            <>
              <div className="dashboard-stats">
                <StatCard
                  title="Delivery Opportunities"
                  value={volunteerTasks.length}
                />

                <StatCard
                  title="My Pickups"
                  value={myVolunteerTasks.filter(
                    (item) => item.status !== "Delivered"
                  ).length}
                />

                <StatCard
                  title="Delivered by Me"
                  value={myVolunteerTasks.filter(
                    (item) => item.status === "Delivered"
                  ).length}
                />
              </div>

              <h2 className="section-heading">
                Delivery Opportunities
              </h2>

              <DonationList
                items={volunteerTasks}
                role={role}
                person={name || email}
                updateStatus={updateStatus}
              />

              <h2 className="section-heading">
                My Delivery Tasks
              </h2>

              <DonationList
                items={myVolunteerTasks}
                role="MyVolunteerTasks"
                person={name || email}
                updateStatus={updateStatus}
              />
            </>
          )}
        </section>
      </main>
    );
  }

  // Homepage
  return (
    <>
      <nav className="navbar">
        <h2>
          HopeConnect <span>♥</span>
        </h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#donations">Donations</a>

          <button onClick={() => setPage("login")}>
            Login
          </button>
        </div>
      </nav>

      <section className="hero" id="home">
        <p className="tagline">
          TOGETHER, WE CAN MAKE A DIFFERENCE
        </p>

        <h1>
          Small Acts of Kindness.
          <br />
          <span>Big Changes in Lives.</span>
        </h1>

        <p>
          Connect your donations with communities who need them.
        </p>

        <div className="actions">
          <button
            onClick={() => {
              setRole("Donor");
              setPage("register");
            }}
          >
            Donate Now
          </button>

          <button
            className="outline"
            onClick={() => {
              setRole("NGO");
              setPage("register");
            }}
          >
            Join as NGO
          </button>
        </div>

        <button
          className="volunteer-button"
          onClick={() => {
            setRole("Volunteer");
            setPage("register");
          }}
        >
          Join as Volunteer
        </button>
      </section>

      <section className="categories" id="donations">
        <h2>How Can You Help?</h2>

        <div className="cards">
          <article>🍱<h3>Food</h3></article>
          <article>👕<h3>Clothing</h3></article>
          <article>🧣<h3>Blankets</h3></article>
          <article>📚<h3>Education</h3></article>
        </div>
      </section>

      <section className="about" id="about">
        <h2>One Platform. Many Helping Hands.</h2>
        <p>
          HopeConnect connects donors, NGOs and volunteers.
        </p>

        <button onClick={() => setPage("register")}>
          Join HopeConnect
        </button>
      </section>

      <footer>
        <h3>HopeConnect ♥</h3>
        Connecting kindness with those who need them.
      </footer>
    </>
  );
}

// Dashboard statistics card
function StatCard({ title, value }) {
  return (
    <div className="stat-card">
      <h3>{value}</h3>
      <p>{title}</p>
    </div>
  );
}

// Donation cards and workflow
function DonationList({ items, role, person, updateStatus }) {
  if (items.length === 0) {
    return (
      <p className="empty-state">
        No donations available yet.
      </p>
    );
  }

  return (
    <div className="donation-list">
      {items.map((item) => (
        <article className="donation-card" key={item.id}>
          <h3>{item.title}</h3>

          <p><strong>Category:</strong> {item.category}</p>
          <p><strong>Quantity:</strong> {item.quantity}</p>
          <p><strong>Location:</strong> {item.location}</p>
          <p><strong>Donor:</strong> {item.donor}</p>
          <p>{item.description}</p>

          <p>
            <strong>Status:</strong>{" "}
            <span
              className={`status-badge ${item.status.toLowerCase().replace(" ", "-")}`}
            >
              {item.status}
            </span>
          </p>

          {item.acceptedBy && (
            <p>
              <strong>Accepted by:</strong> {item.acceptedBy}
            </p>
          )}

          {item.volunteer && (
            <p>
              <strong>Volunteer:</strong> {item.volunteer}
            </p>
          )}

          {role === "NGO" && item.status === "Available" && (
            <button
              onClick={() =>
                updateStatus(item.id, "Accepted", person)
              }
            >
              Accept Donation
            </button>
          )}

          {role === "Volunteer" && item.status === "Accepted" && (
            <button
              onClick={() =>
                updateStatus(item.id, "Picked Up", person)
              }
            >
              Accept Pickup Task
            </button>
          )}

          {(role === "Volunteer" ||
            role === "MyVolunteerTasks") &&
            item.status === "Picked Up" &&
            item.volunteer === person && (
              <button
                onClick={() =>
                  updateStatus(item.id, "Delivered", person)
                }
              >
                Mark as Delivered
              </button>
            )}
        </article>
      ))}
    </div>
  );
}

export default App;

import React, { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:5000/api";

const DOMAIN_SKILLS = {
  "web development": ["frontend", "backend", "database", "presentation"],
  ai: ["ml", "data", "backend", "presentation"],
  "ai/ml": ["ml", "data", "backend", "presentation"],
  "data science": ["data", "ml", "backend", "presentation"],
  "cyber security": ["security", "backend", "presentation"],
  "app development": ["android", "backend", "database", "presentation"],
  general: ["frontend", "backend", "database", "presentation"],
};

const initialHackathonForm = {
  id: "",
  name: "",
  description: "",
  maxStudents: "",
  teamSize: "",
  domain: "web development",
  startDate: "",
  endDate: "",
};

function getToken() {
  return localStorage.getItem("token") || "";
}

function getRole() {
  return localStorage.getItem("role") || "student";
}

function getAuthHeaders(includeJson = false) {
  const headers = {};
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  if (getToken()) {
    headers.Authorization = `Bearer ${getToken()}`;
  }
  return headers;
}

function safeDecodeToken(token) {
  if (!token) return null;
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch (error) {
    return null;
  }
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
}

function normalizeSkillList(skills) {
  if (Array.isArray(skills)) {
    return skills;
  }
  if (typeof skills === "string") {
    return skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
  }
  return [];
}

async function readJson(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

function mapHackathon(hackathon) {
  return {
    ...hackathon,
    subject: hackathon.name,
    participantNumber: hackathon.max_students,
    teamLimit: hackathon.team_size,
    expectedTeams: Math.ceil((hackathon.max_students || 0) / Math.max(hackathon.team_size || 1, 1)),
    domain: hackathon.domain || hackathon.theme || "general",
    startDate: hackathon.start_date || hackathon.hackathon_day || "",
    endDate: hackathon.end_date || hackathon.hackathon_day || "",
  };
}

export default function App() {
  const [route, setRoute] = useState("landing");
  const [role, setRole] = useState(getRole());

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    setRole("student");
    setRoute("landing");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white text-gray-800">
      <Navbar role={role} route={route} onNavigate={setRoute} onLogout={handleLogout} />

      <main className="container mx-auto px-4 py-10">
        {route === "landing" && (
          <Landing onGetStarted={() => setRoute("register")} onLearnMore={() => setRoute("about")} />
        )}
        {route === "about" && <About onGetStarted={() => setRoute("register")} />}
        {route === "login" && (
          <LoginPage
            onLogin={(selectedRole) => {
              setRole(selectedRole);
              setRoute("dashboard");
            }}
            onSwitchToRegister={() => setRoute("register")}
          />
        )}
        {route === "register" && (
          <RegisterPage
            onSwitchToLogin={() => setRoute("login")}
          />
        )}
        {route === "dashboard" && <Dashboard initialRole={role} />}
      </main>

      <footer className="border-t mt-12 py-6">
        <div className="container mx-auto text-center text-sm text-gray-500">
          © {new Date().getFullYear()} Smart Team Builder
        </div>
      </footer>
    </div>
  );
}

function Navbar({ role, route, onNavigate, onLogout }) {
  const isLoggedIn = Boolean(getToken());

  return (
    <header className="shadow-sm bg-white">
      <div className="container mx-auto flex items-center justify-between py-4 px-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">
            ST
          </div>
          <div>
            <h1 className="font-semibold">Smart Team Builder</h1>
            <p className="text-xs text-gray-500">Skill-balanced teams for campus hackathons</p>
          </div>
        </div>

        <nav className="flex items-center gap-4">
          <button className="text-sm hover:underline" onClick={() => onNavigate("landing")}>
            Home
          </button>
          <button className="text-sm hover:underline" onClick={() => onNavigate("about")}>
            Learn More
          </button>
          {isLoggedIn ? (
            <>
              <button className="text-sm hover:underline" onClick={() => onNavigate("dashboard")}>
                {route === "dashboard" ? `${role} dashboard` : "Dashboard"}
              </button>
              <button className="text-sm hover:underline" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button className="text-sm hover:underline" onClick={() => onNavigate("login")}>
                Login
              </button>
              <button className="text-sm hover:underline" onClick={() => onNavigate("register")}>
                Register
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function Landing({ onGetStarted, onLearnMore }) {
  return (
    <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
      <div>
        <h2 className="text-3xl font-extrabold mb-3">Build balanced hackathon teams instantly</h2>
        <p className="text-gray-600 mb-6">
          Register students, capture their skills, and generate diverse teams that stay within the event team-size limit.
        </p>

        <ul className="space-y-2 mb-6">
          <li className="flex items-start gap-3">
            <div className="w-8 h-8 bg-indigo-50 rounded-full flex items-center justify-center font-semibold text-indigo-600">
              S
            </div>
            <div>
              <div className="font-medium">Skill-based generation</div>
              <div className="text-sm text-gray-500">Matcher-driven teams use domain roles instead of sequential grouping.</div>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-8 h-8 bg-indigo-50 rounded-full flex items-center justify-center font-semibold text-indigo-600">
              L
            </div>
            <div>
              <div className="font-medium">Locked confirmed teams</div>
              <div className="text-sm text-gray-500">Once everyone accepts, the team is confirmed and excluded from future runs.</div>
            </div>
          </li>
        </ul>

        <div className="flex gap-3">
          <button onClick={onGetStarted} className="px-5 py-3 rounded-lg bg-indigo-600 text-white font-semibold shadow">
            Get Started
          </button>
          <button onClick={onLearnMore} className="px-5 py-3 rounded-lg border">
            Learn More
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-br from-white to-indigo-50 rounded-2xl p-6 shadow-lg">
        <h3 className="font-semibold mb-4">What changed</h3>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="bg-white rounded-lg p-4 border">Hackathon cards show domain, start date, and end date.</div>
          <div className="bg-white rounded-lg p-4 border">Students can view teammate skills, year, and department.</div>
          <div className="bg-white rounded-lg p-4 border">Admins can review both pending and active hackathons.</div>
        </div>
      </div>
    </section>
  );
}

function About({ onGetStarted }) {
  return (
    <section className="max-w-3xl mx-auto bg-white rounded-2xl shadow p-8 space-y-4">
      <h2 className="text-3xl font-bold">How SmartTeam works</h2>
      <p className="text-gray-600">
        Organizers create hackathons, admins approve them, students register with domain-relevant skills, and the backend matcher builds teams with balanced role coverage.
      </p>
      <p className="text-gray-600">
        Team invitations stay pending until every member accepts. After the last acceptance, the team becomes confirmed and moves into the locked collection so later generations do not reshuffle it.
      </p>
      <button onClick={onGetStarted} className="px-5 py-3 rounded-lg bg-indigo-600 text-white font-semibold shadow">
        Start Now
      </button>
    </section>
  );
}

function RegisterPage({ onSwitchToLogin }) {
  const [role, setRole] = useState("student");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    year: "",
    department: "",
  });
  const [error, setError] = useState("");

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function register() {
    setError("");
    try {
      const data = await readJson(
        await fetch(`${API_BASE}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            password: form.password,
            role,
            year: role === "student" ? form.year : "",
            department: role === "student" ? form.department : "",
          }),
        })
      );
      alert(data.message);
      onSwitchToLogin();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="max-w-xl mx-auto bg-white p-6 rounded shadow">
      <h2 className="text-xl font-bold mb-4">Register</h2>

      <input
        placeholder="Name"
        className="border p-2 w-full mb-2"
        value={form.name}
        onChange={(event) => updateField("name", event.target.value)}
      />
      <input
        placeholder="Email"
        className="border p-2 w-full mb-2"
        value={form.email}
        onChange={(event) => updateField("email", event.target.value)}
      />
      <input
        placeholder="Password"
        type="password"
        className="border p-2 w-full mb-2"
        value={form.password}
        onChange={(event) => updateField("password", event.target.value)}
      />

      <select className="border p-2 w-full mb-2" value={role} onChange={(event) => setRole(event.target.value)}>
        <option value="student">Student</option>
        <option value="organizer">Organizer</option>
      </select>

      {role === "student" && (
        <>
          <input
            placeholder="Year"
            className="border p-2 w-full mb-2"
            value={form.year}
            onChange={(event) => updateField("year", event.target.value)}
          />
          <input
            placeholder="Department"
            className="border p-2 w-full mb-4"
            value={form.department}
            onChange={(event) => updateField("department", event.target.value)}
          />
        </>
      )}

      {error && <div className="mb-4 text-sm text-red-600">{error}</div>}

      <div className="flex gap-3">
        <button onClick={register} className="bg-indigo-600 text-white px-4 py-2 rounded">
          Register
        </button>
        <button onClick={onSwitchToLogin} className="bg-gray-200 px-4 py-2 rounded">
          Go to Login
        </button>
      </div>
    </div>
  );
}

function LoginPage({ onLogin, onSwitchToRegister }) {
  const [loginType, setLoginType] = useState("student");
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState("");

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function login() {
    setError("");
    try {
      const data = await readJson(
        await fetch(`${API_BASE}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email, password: form.password }),
        })
      );

      if (data.role !== loginType) {
        throw new Error(`This account is registered as ${data.role}. Please choose the correct login type.`);
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("userId", data.user_id);
      onLogin(data.role);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="max-w-xl mx-auto bg-white p-6 rounded shadow">
      <h2 className="text-xl font-bold mb-4">Login</h2>

      <input
        placeholder="Email"
        className="border p-2 w-full mb-2"
        value={form.email}
        onChange={(event) => updateField("email", event.target.value)}
      />
      <input
        placeholder="Password"
        type="password"
        className="border p-2 w-full mb-2"
        value={form.password}
        onChange={(event) => updateField("password", event.target.value)}
      />

      <select className="border p-2 w-full mb-4" value={loginType} onChange={(event) => setLoginType(event.target.value)}>
        <option value="student">Student</option>
        <option value="organizer">Organizer</option>
      </select>

      {error && <div className="mb-4 text-sm text-red-600">{error}</div>}

      <div className="flex gap-3">
        <button onClick={login} className="bg-indigo-600 text-white px-4 py-2 rounded">
          Login
        </button>
        <button onClick={onSwitchToRegister} className="bg-gray-200 px-4 py-2 rounded">
          Go to Register
        </button>
      </div>
    </div>
  );
}

function Dashboard({ initialRole }) {
  const [tab, setTab] = useState(initialRole || getRole());
  const role = getRole();

  useEffect(() => {
    setTab(role);
  }, [role]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <aside className="bg-white p-4 rounded shadow">
        <div className="font-semibold mb-3">Dashboard</div>

        {role === "student" && (
          <button onClick={() => setTab("student")} className="block w-full text-left p-2 hover:bg-gray-100 rounded">
            Participant Panel
          </button>
        )}
        {role === "organizer" && (
          <button onClick={() => setTab("organizer")} className="block w-full text-left p-2 hover:bg-gray-100 rounded">
            Organizer Panel
          </button>
        )}
        {role === "admin" && (
          <button onClick={() => setTab("admin")} className="block w-full text-left p-2 hover:bg-gray-100 rounded">
            Admin Panel
          </button>
        )}
      </aside>

      <section className={role === "student" ? "lg:col-span-2" : "lg:col-span-3"}>
        {tab === "student" && <ParticipantPanel />}
        {tab === "organizer" && <OrganizerPanel />}
        {tab === "admin" && <AdminPanel />}
      </section>

      {role === "student" && <MyTeamPanel />}
    </div>
  );
}

function ParticipantPanel() {
  const [hackathons, setHackathons] = useState([]);
  const [registered, setRegistered] = useState([]);
  const [skillSelections, setSkillSelections] = useState({});
  const [profile, setProfile] = useState({ name: "", year: "", department: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [hackathonData, registrationData, profileData] = await Promise.all([
        readJson(await fetch(`${API_BASE}/hackathons/active`)),
        readJson(await fetch(`${API_BASE}/hackathons/my-registrations`, { headers: getAuthHeaders() })),
        readJson(await fetch(`${API_BASE}/auth/profile`, { headers: getAuthHeaders() })),
      ]);

      const mappedHackathons = (hackathonData.hackathons || []).map(mapHackathon);
      setHackathons(mappedHackathons);
      setRegistered(registrationData.hackathons || []);
      setProfile({
        name: profileData.profile?.name || "",
        year: profileData.profile?.year || "",
        department: profileData.profile?.department || "",
      });

      const defaults = {};
      mappedHackathons.forEach((hackathon) => {
        const options = DOMAIN_SKILLS[hackathon.domain] || DOMAIN_SKILLS.general;
        defaults[hackathon._id] = options[0] || "";
      });
      setSkillSelections((current) => ({ ...defaults, ...current }));
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  function getSkillOptions(domain) {
    return DOMAIN_SKILLS[domain] || DOMAIN_SKILLS.general;
  }

  async function registerForHackathon(hackathonId) {
    setMessage("");
    try {
      const chosenSkill = skillSelections[hackathonId];
      const data = await readJson(
        await fetch(`${API_BASE}/hackathons/register/${hackathonId}`, {
          method: "POST",
          headers: getAuthHeaders(true),
          body: JSON.stringify({ skills: chosenSkill ? [chosenSkill] : [] }),
        })
      );
      setMessage(data.message);
      await loadData();
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function saveProfile() {
    setMessage("");
    try {
      const data = await readJson(
        await fetch(`${API_BASE}/auth/profile`, {
          method: "PUT",
          headers: getAuthHeaders(true),
          body: JSON.stringify(profile),
        })
      );
      setMessage(data.message);
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  return (
    <div className="space-y-6">
      {message && <div className="bg-indigo-50 text-indigo-700 px-4 py-3 rounded">{message}</div>}

      <div>
        <h3 className="font-semibold text-xl mb-4">Available Hackathons</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hackathons.map((hackathon) => (
            <HackathonCard
              key={hackathon._id}
              hackathon={hackathon}
              isRegistered={registered.includes(hackathon._id)}
              selectedSkill={skillSelections[hackathon._id] || ""}
              skillOptions={getSkillOptions(hackathon.domain)}
              onSkillChange={(value) =>
                setSkillSelections((current) => ({ ...current, [hackathon._id]: value }))
              }
              onJoin={() => registerForHackathon(hackathon._id)}
            />
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="font-semibold text-xl mb-3">Student Profile</h3>
        <input
          placeholder="Name"
          className="border p-2 w-full mb-2"
          value={profile.name}
          onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
        />
        <input
          placeholder="Year"
          className="border p-2 w-full mb-2"
          value={profile.year}
          onChange={(event) => setProfile((current) => ({ ...current, year: event.target.value }))}
        />
        <input
          placeholder="Department"
          className="border p-2 w-full mb-4"
          value={profile.department}
          onChange={(event) => setProfile((current) => ({ ...current, department: event.target.value }))}
        />

        <button className="px-4 py-2 rounded bg-indigo-600 text-white" onClick={saveProfile}>
          Save Profile
        </button>
      </div>
    </div>
  );
}

function OrganizerPanel() {
  const [hackathons, setHackathons] = useState([]);
  const [students, setStudents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState(initialHackathonForm);

  useEffect(() => {
    loadHackathons();
  }, []);

  async function loadHackathons() {
    try {
      const data = await readJson(await fetch(`${API_BASE}/hackathons/mine`, { headers: getAuthHeaders() }));
      setHackathons((data.hackathons || []).map(mapHackathon));
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submitHackathon() {
    setMessage("");
      const payload = {
        name: form.name,
        description: form.description,
        max_students: parseInt(form.maxStudents, 10),
        team_size: parseInt(form.teamSize, 10),
        theme: form.domain,
        domain: form.domain,
        registration_start: form.startDate,
        registration_end: form.endDate,
        start_date: form.startDate,
        end_date: form.endDate,
        hackathon_day: form.startDate,
    };

    try {
      const endpoint = form.id ? `${API_BASE}/hackathons/update/${form.id}` : `${API_BASE}/hackathons/create`;
      const method = form.id ? "PUT" : "POST";

      const data = await readJson(
        await fetch(endpoint, {
          method,
          headers: getAuthHeaders(true),
          body: JSON.stringify(payload),
        })
      );

      setMessage(data.message);
      setForm(initialHackathonForm);
      await loadHackathons();
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function loadStudents(hackathonId) {
    try {
      const data = await readJson(
        await fetch(`${API_BASE}/hackathons/registrations/${hackathonId}`, {
          headers: getAuthHeaders(),
        })
      );
      setStudents(data.students || []);
      setSelectedHackathon(hackathonId);
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function loadTeams(hackathonId) {
    try {
      const data = await readJson(await fetch(`${API_BASE}/hackathons/teams/${hackathonId}`));
      setTeams(data.teams || []);
      setSelectedHackathon(hackathonId);
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function manageHackathon(hackathonId) {
    await Promise.all([loadStudents(hackathonId), loadTeams(hackathonId)]);
  }

  function editHackathon(hackathon) {
    setForm({
      id: hackathon._id,
      name: hackathon.subject,
      description: hackathon.description || "",
      maxStudents: String(hackathon.participantNumber || ""),
      teamSize: String(hackathon.teamLimit || ""),
      domain: hackathon.domain || "general",
      startDate: hackathon.startDate || "",
      endDate: hackathon.endDate || "",
    });
  }

  async function generateTeams(hackathonId) {
    setMessage("");
    try {
      const data = await readJson(
        await fetch(`${API_BASE}/hackathons/generate-teams/${hackathonId}`, {
          method: "POST",
          headers: getAuthHeaders(),
        })
      );
      setMessage(`Teams created: ${data.teams_created}`);
      await loadTeams(hackathonId);
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  return (
    <div className="space-y-6">
      {message && <div className="bg-indigo-50 text-indigo-700 px-4 py-3 rounded">{message}</div>}

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="font-semibold text-xl mb-3">{form.id ? "Edit Hackathon" : "Create Hackathon"}</h3>

        <input
          placeholder="Hackathon Name"
          className="border p-2 w-full mb-2"
          value={form.name}
          onChange={(event) => updateForm("name", event.target.value)}
        />
        <textarea
          placeholder="Description"
          className="border p-2 w-full mb-2"
          value={form.description}
          onChange={(event) => updateForm("description", event.target.value)}
        />
        <select className="border p-2 w-full mb-2" value={form.domain} onChange={(event) => updateForm("domain", event.target.value)}>
          <option value="web development">Web Development</option>
          <option value="ai">AI</option>
          <option value="data science">Data Science</option>
          <option value="cyber security">Cyber Security</option>
          <option value="app development">App Development</option>
          <option value="general">General</option>
        </select>
        <input
          type="number"
          placeholder="Participants"
          className="border p-2 w-full mb-2"
          value={form.maxStudents}
          onChange={(event) => updateForm("maxStudents", event.target.value)}
        />
        <input
          type="number"
          placeholder="Team size"
          className="border p-2 w-full mb-2"
          value={form.teamSize}
          onChange={(event) => updateForm("teamSize", event.target.value)}
        />
        <input type="date" className="border p-2 w-full mb-2" value={form.startDate} onChange={(event) => updateForm("startDate", event.target.value)} />
        <input type="date" className="border p-2 w-full mb-4" value={form.endDate} onChange={(event) => updateForm("endDate", event.target.value)} />

        <div className="flex gap-3">
          <button onClick={submitHackathon} className="bg-indigo-600 text-white px-4 py-2 rounded">
            {form.id ? "Update Hackathon" : "Create Hackathon"}
          </button>
          {form.id && (
            <button onClick={() => setForm(initialHackathonForm)} className="bg-gray-200 px-4 py-2 rounded">
              Cancel Edit
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-xl mb-4">Your Hackathons</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hackathons.map((hackathon) => (
            <div key={hackathon._id}>
              <HackathonCard hackathon={hackathon} isOrganizer onManage={() => manageHackathon(hackathon._id)} onEdit={() => editHackathon(hackathon)} />
              <button className="mt-2 w-full bg-indigo-600 text-white px-3 py-2 rounded" onClick={() => generateTeams(hackathon._id)}>
                Generate Teams
              </button>
            </div>
          ))}
        </div>
      </div>

      {selectedHackathon && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="font-semibold text-xl mb-4">Registered Students</h3>
            {students.length === 0 ? (
              <p className="text-gray-500">No students registered yet.</p>
            ) : (
              students.map((student) => (
                <div key={student.student_id} className="border p-3 rounded mb-2">
                  <div className="font-medium">{student.name}</div>
                  <div className="text-sm text-gray-500">
                    Skills: {normalizeSkillList(student.skills).join(", ") || "-"}
                  </div>
                  <div className="text-sm text-gray-500">Year: {student.year || "-"}</div>
                  <div className="text-sm text-gray-500">Department: {student.department || "-"}</div>
                </div>
              ))
            )}
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="font-semibold text-xl mb-4">Generated Teams</h3>
            {teams.length === 0 ? (
              <p className="text-gray-500">No teams generated yet.</p>
            ) : (
              teams.map((team) => (
                <div key={team._id} className="border p-3 rounded mb-2">
                  <div>Members: {(team.member_names || []).join(", ")}</div>
                  <div>Compatibility: {team.compatibility}%</div>
                  <div>Status: {team.status}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HackathonCard({
  hackathon,
  isOrganizer = false,
  isAdmin = false,
  isRegistered = false,
  skillOptions = [],
  selectedSkill = "",
  onSkillChange,
  onJoin,
  onManage,
  onEdit,
}) {
  return (
    <div className="bg-white p-6 rounded-lg shadow border hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <h4 className="font-semibold text-lg text-gray-800">{hackathon.subject}</h4>
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            hackathon.status === "approved"
              ? "bg-green-100 text-green-800"
              : hackathon.status === "pending"
              ? "bg-yellow-100 text-yellow-800"
              : "bg-gray-100 text-gray-800"
          }`}
        >
          {hackathon.status}
        </span>
      </div>

      <p className="text-gray-600 text-sm mb-4">{hackathon.description}</p>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="text-center">
          <div className="text-xl font-bold text-indigo-600">{hackathon.participantNumber}</div>
          <div className="text-xs text-gray-500">Participants</div>
        </div>
        <div className="text-center">
          <div className="text-xl font-bold text-indigo-600">{hackathon.teamLimit}</div>
          <div className="text-xs text-gray-500">Per Team</div>
        </div>
        <div className="text-center">
          <div className="text-xl font-bold text-indigo-600">{hackathon.expectedTeams}</div>
          <div className="text-xs text-gray-500">Expected Teams</div>
        </div>
      </div>

      <div className="text-xs text-gray-500 space-y-1 mb-4">
        <div>Domain: {hackathon.domain}</div>
        <div>Start Date: {formatDate(hackathon.startDate)}</div>
        <div>End Date: {formatDate(hackathon.endDate)}</div>
        {hackathon.organizer_name && <div>Organizer: {hackathon.organizer_name}</div>}
      </div>

      {isOrganizer ? (
        <div className="flex gap-2">
          <button className="flex-1 px-3 py-2 bg-indigo-600 text-white text-sm rounded" onClick={onManage}>
            Manage
          </button>
          <button className="px-3 py-2 border text-sm rounded" onClick={onEdit}>
            Edit
          </button>
        </div>
      ) : isAdmin ? null : (
        <>
          {!isRegistered && skillOptions.length > 0 && (
            <select className="border p-2 w-full mb-3 rounded" value={selectedSkill} onChange={(event) => onSkillChange?.(event.target.value)}>
              {skillOptions.map((skill) => (
                <option key={skill} value={skill}>
                  {skill}
                </option>
              ))}
            </select>
          )}
          {isRegistered ? (
            <button className="w-full px-3 py-2 bg-gray-300 text-sm rounded" disabled>
              Registered
            </button>
          ) : (
            <button onClick={onJoin} className="w-full px-3 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 transition-colors">
              Join Hackathon
            </button>
          )}
        </>
      )}
    </div>
  );
}

function AdminPanel() {
  const [pendingHackathons, setPendingHackathons] = useState([]);
  const [activeHackathons, setActiveHackathons] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadHackathons();
  }, []);

  async function loadHackathons() {
    try {
      const [pendingData, activeData] = await Promise.all([
        readJson(await fetch(`${API_BASE}/hackathons/pending`, { headers: getAuthHeaders() })),
        readJson(await fetch(`${API_BASE}/hackathons/active/admin`, { headers: getAuthHeaders() })),
      ]);

      setPendingHackathons((pendingData.hackathons || []).map(mapHackathon));
      setActiveHackathons((activeData.hackathons || []).map(mapHackathon));
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function approve(hackathonId) {
    setMessage("");
    try {
      await readJson(
        await fetch(`${API_BASE}/hackathons/approve/${hackathonId}`, {
          method: "POST",
          headers: getAuthHeaders(),
        })
      );
      await loadHackathons();
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Admin Dashboard</h2>
      {message && <div className="bg-indigo-50 text-indigo-700 px-4 py-3 rounded">{message}</div>}

      <section>
        <h3 className="font-semibold text-xl mb-4">Pending Hackathons</h3>
        {pendingHackathons.length === 0 ? (
          <div className="text-gray-500">No hackathons waiting for approval</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingHackathons.map((hackathon) => (
              <div key={hackathon._id} className="bg-white p-6 rounded-lg shadow border">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-lg">{hackathon.subject}</h3>
                  <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded">Pending</span>
                </div>
                <p className="text-gray-600 text-sm mb-4">{hackathon.description}</p>
                <div className="text-sm text-gray-500 mb-2">
                  Organizer: <b>{hackathon.organizer_name}</b>
                </div>
                <div className="text-sm text-gray-500 mb-2">Domain: {hackathon.domain}</div>
                <div className="text-sm text-gray-500 mb-4">
                  Dates: {formatDate(hackathon.startDate)} to {formatDate(hackathon.endDate)}
                </div>
                <button onClick={() => approve(hackathon._id)} className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700">
                  Approve Hackathon
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="font-semibold text-xl mb-4">Active Hackathons</h3>
        {activeHackathons.length === 0 ? (
          <div className="text-gray-500">No active hackathons</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeHackathons.map((hackathon) => (
              <HackathonCard key={hackathon._id} hackathon={hackathon} isAdmin />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function MyTeamPanel() {
  const [teams, setTeams] = useState([]);
  const [message, setMessage] = useState("");
  const userId = useMemo(() => safeDecodeToken(getToken())?.id || "", []);

  useEffect(() => {
    fetchMyTeam();
  }, []);

  async function fetchMyTeam() {
    if (!getToken()) {
      return;
    }

    try {
      const data = await readJson(await fetch(`${API_BASE}/hackathons/my-team`, { headers: getAuthHeaders() }));
      setTeams(data.teams || (data.team ? [data.team] : []));
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function acceptTeam(teamId) {
    setMessage("");
    try {
      const data = await readJson(
        await fetch(`${API_BASE}/hackathons/team/accept/${teamId}`, {
          method: "POST",
          headers: getAuthHeaders(),
        })
      );
      setMessage(data.message);
      await fetchMyTeam();
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  async function rejectTeam(teamId) {
    setMessage("");
    try {
      const data = await readJson(
        await fetch(`${API_BASE}/hackathons/team/reject/${teamId}`, {
          method: "POST",
          headers: getAuthHeaders(),
        })
      );
      setMessage(data.message);
      await fetchMyTeam();
    } catch (requestError) {
      setMessage(requestError.message);
    }
  }

  if (teams.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow h-fit">
        <h3 className="font-semibold text-xl mb-4">My Teams</h3>
        <div className="text-gray-500">No team assigned yet.</div>
        {message && <div className="mt-4 text-sm text-red-600">{message}</div>}
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow h-fit">
      <h3 className="font-semibold text-xl mb-4">My Teams</h3>
      {message && <div className="mb-4 text-sm text-indigo-600">{message}</div>}

      <div className="space-y-4">
        {teams.map((team) => {
          const alreadyAccepted = (team.accepted || []).includes(userId);

          return (
            <div key={team._id} className="border rounded p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="font-semibold">{team.hackathon_name || "Hackathon Team"}</div>
                <div className="text-xs px-2 py-1 rounded bg-gray-100">{team.status}</div>
              </div>

              <div className="text-sm text-gray-600 mb-1">Domain: {team.hackathon_domain || "-"}</div>
              <div className="mb-1">Compatibility: {team.compatibility}%</div>
              <div className="mb-4 text-sm text-gray-600">
                Accepted members: {(team.accepted || []).length} / {(team.members || []).length}
              </div>

              <div className="space-y-3">
                {(team.member_details || []).map((member) => (
                  <div key={`${team._id}-${member.id}`} className="border rounded p-3">
                    <div className="font-medium">{member.name}</div>
                    <div className="text-sm text-gray-500">
                      Skills: {normalizeSkillList(member.skills).join(", ") || "-"}
                    </div>
                    <div className="text-sm text-gray-500">Year: {member.year || "-"}</div>
                    <div className="text-sm text-gray-500">Department: {member.department || "-"}</div>
                  </div>
                ))}
              </div>

              {!alreadyAccepted && team.status === "pending" && (
                <div className="flex gap-3 mt-4">
                  <button className="bg-green-600 text-white px-4 py-2 rounded" onClick={() => acceptTeam(team._id)}>
                    Accept
                  </button>
                  <button className="bg-red-600 text-white px-4 py-2 rounded" onClick={() => rejectTeam(team._id)}>
                    Reject
                  </button>
                </div>
              )}

              {alreadyAccepted && <div className="mt-4 text-green-600 font-medium">You have accepted this team invitation.</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

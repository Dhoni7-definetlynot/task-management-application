import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API_BASE_URL = "http://localhost:5000/api";
function formatDate(dateValue) {
  if (!dateValue) return "";

  const date = new Date(dateValue);
  return date.toLocaleDateString("en-CA");
}

function App() {
  const [screen, setScreen] = useState("login");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("taskoraToken") || "");
  const [tasks, setTasks] = useState([]);
  const [message, setMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingTaskId, setEditingTaskId] = useState(null);

  const [authData, setAuthData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [taskData, setTaskData] = useState({
    title: "",
    description: "",
    status: "Pending",
    priority: "Medium",
    due_date: "",
  });

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    const savedUser = localStorage.getItem("taskoraUser");

    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      setScreen("dashboard");
      fetchTasks(token);
    }
  }, []);

  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 3000);
  };

  const handleAuthChange = (event) => {
    const { name, value } = event.target;

    setAuthData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleTaskChange = (event) => {
    const { name, value } = event.target;

    setTaskData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    try {
      const response = await axios.post(`${API_BASE_URL}/auth/register`, authData);
      showMessage(response.data.message || "Registered successfully.");
      setScreen("login");
      setAuthData({ name: "", email: "", password: "" });
    } catch (error) {
      showMessage(error.response?.data?.message || "Registration failed.");
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        email: authData.email,
        password: authData.password,
      });

      localStorage.setItem("taskoraToken", response.data.token);
      localStorage.setItem("taskoraUser", JSON.stringify(response.data.user));

      setToken(response.data.token);
      setUser(response.data.user);
      setScreen("dashboard");
      setAuthData({ name: "", email: "", password: "" });

      fetchTasks(response.data.token);
      showMessage("Login successful.");
    } catch (error) {
      showMessage(error.response?.data?.message || "Login failed.");
    }
  };

  const fetchTasks = async (currentToken = token) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/tasks`, {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });

      setTasks(response.data);
    } catch (error) {
      showMessage(error.response?.data?.message || "Failed to fetch tasks.");
    }
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();

    try {
      if (editingTaskId) {
        await axios.put(`${API_BASE_URL}/tasks/${editingTaskId}`, taskData, {
          headers: authHeaders,
        });

        showMessage("Task updated successfully.");
      } else {
        await axios.post(`${API_BASE_URL}/tasks`, taskData, {
          headers: authHeaders,
        });

        showMessage("Task created successfully.");
      }

      setTaskData({
        title: "",
        description: "",
        status: "Pending",
        priority: "Medium",
        due_date: "",
      });

      setEditingTaskId(null);
      fetchTasks();
    } catch (error) {
      showMessage(error.response?.data?.message || "Task action failed.");
    }
  };

  const handleEditTask = (task) => {
    setEditingTaskId(task.id);

    setTaskData({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "Pending",
      priority: task.priority || "Medium",
      due_date: task.due_date ? formatDate(task.due_date) : "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteTask = async (id) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this task?");

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API_BASE_URL}/tasks/${id}`, {
        headers: authHeaders,
      });

      showMessage("Task deleted successfully.");
      fetchTasks();
    } catch (error) {
      showMessage(error.response?.data?.message || "Delete failed.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("taskoraToken");
    localStorage.removeItem("taskoraUser");
    setToken("");
    setUser(null);
    setTasks([]);
    setScreen("login");
    showMessage("Logged out successfully.");
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.description || "").toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || task.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tasks, searchTerm, statusFilter]);

  const completedCount = tasks.filter((task) => task.status === "Completed").length;
  const pendingCount = tasks.filter((task) => task.status === "Pending").length;
  const progressCount = tasks.filter((task) => task.status === "In Progress").length;

  if (screen === "login" || screen === "register") {
    return (
      <div className="auth-page">
        <div className="orb orb-one"></div>
        <div className="orb orb-two"></div>

        <div className="auth-card">
          <div className="brand-badge">TITAN TASKS</div>

          <h1>{screen === "login" ? "Welcome Back" : "Create Account"}</h1>

          <p className="auth-subtitle">
            Secure fantasy task management dashboard for focused productivity.
          </p>

          <form onSubmit={screen === "login" ? handleLogin : handleRegister}>
            {screen === "register" && (
              <input
                type="text"
                name="name"
                placeholder="Enter your name"
                value={authData.name}
                onChange={handleAuthChange}
                required
              />
            )}

            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={authData.email}
              onChange={handleAuthChange}
              required
            />

            <input
              type="password"
              name="password"
              placeholder="Enter password"
              value={authData.password}
              onChange={handleAuthChange}
              required
            />

            <button type="submit">
              {screen === "login" ? "Login Securely" : "Register Now"}
            </button>
          </form>

          <p className="switch-text">
            {screen === "login" ? "New user?" : "Already have an account?"}
            <button
              onClick={() => setScreen(screen === "login" ? "register" : "login")}
            >
              {screen === "login" ? "Create account" : "Login"}
            </button>
          </p>

          {message && <p className="message">{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <aside className="sidebar">
        <div>
          <h2>TITAN</h2>
          <p>Secure Task Manager</p>
        </div>

        <div className="user-mini-card">
          <div className="avatar">{user?.name?.charAt(0) || "U"}</div>
          <div>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="kicker">Fantasy Productivity Dashboard</p>
            <h1>Manage your tasks like a pro</h1>
          </div>

          <button className="refresh-button" onClick={() => fetchTasks()}>
            Refresh
          </button>
        </header>

        {message && <p className="dashboard-message">{message}</p>}

        <section className="stats-grid">
          <div className="stat-card">
            <span>Total Tasks</span>
            <strong>{tasks.length}</strong>
          </div>
          <div className="stat-card">
            <span>Pending</span>
            <strong>{pendingCount}</strong>
          </div>
          <div className="stat-card">
            <span>In Progress</span>
            <strong>{progressCount}</strong>
          </div>
          <div className="stat-card">
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>
        </section>

        <section className="task-form-card">
          <h2>{editingTaskId ? "Edit Task" : "Create New Task"}</h2>

          <form onSubmit={handleTaskSubmit}>
            <input
              type="text"
              name="title"
              placeholder="Task title"
              value={taskData.title}
              onChange={handleTaskChange}
              required
            />

            <textarea
              name="description"
              placeholder="Task description"
              value={taskData.description}
              onChange={handleTaskChange}
            ></textarea>

            <div className="form-row">
              <select
                name="status"
                value={taskData.status}
                onChange={handleTaskChange}
              >
                <option>Pending</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>

              <select
                name="priority"
                value={taskData.priority}
                onChange={handleTaskChange}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>

              <input
                type="date"
                name="due_date"
                value={taskData.due_date}
                onChange={handleTaskChange}
              />
            </div>

            <button type="submit">
              {editingTaskId ? "Update Task" : "Add Task"}
            </button>

            {editingTaskId && (
              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setEditingTaskId(null);
                  setTaskData({
                    title: "",
                    description: "",
                    status: "Pending",
                    priority: "Medium",
                    due_date: "",
                  });
                }}
              >
                Cancel Edit
              </button>
            )}
          </form>
        </section>

        <section className="controls">
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>Pending</option>
            <option>In Progress</option>
            <option>Completed</option>
          </select>
        </section>

        <section className="task-grid">
          {filteredTasks.length === 0 ? (
            <div className="empty-card">
              <h3>No tasks found</h3>
              <p>Create a new task or change your filters.</p>
            </div>
          ) : (
            filteredTasks.map((task) => (
              <article className="task-card" key={task.id}>
                <div className="task-top">
                  <span className={`priority ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>

                  <span className={`status ${task.status.replace(" ", "-").toLowerCase()}`}>
                    {task.status}
                  </span>
                </div>

                <h3>{task.title}</h3>
                <p>{task.description}</p>

                <div className="task-date">
                  Due: {task.due_date ? formatDate(task.due_date) : "No due date"}
                </div>

                <div className="task-actions">
                  <button onClick={() => handleEditTask(task)}>Edit</button>
                  <button className="delete" onClick={() => handleDeleteTask(task.id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
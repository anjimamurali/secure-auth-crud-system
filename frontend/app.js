const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

const state = {
  token: localStorage.getItem("accessToken"),
  user: JSON.parse(localStorage.getItem("user") || "null"),
};

const message = document.querySelector("#message");
const currentUser = document.querySelector("#current-user");
const taskList = document.querySelector("#tasks");
const adminStats = document.querySelector("#admin-stats");

function showMessage(text, type = "success") {
  message.textContent = text;
  message.className = `message ${type}`;
  message.hidden = false;
  setTimeout(() => {
    message.hidden = true;
  }, 4500);
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data.detail || data.message || "Request failed";
    throw new Error(Array.isArray(detail) ? detail[0]?.msg || "Validation failed" : detail);
  }
  return data;
}

function persistSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem("accessToken", token);
  localStorage.setItem("user", JSON.stringify(user));
  renderSession();
}

function clearSession() {
  state.token = null;
  state.user = null;
  localStorage.removeItem("accessToken");
  localStorage.removeItem("user");
  renderSession();
  taskList.innerHTML = "";
  adminStats.hidden = true;
}

function renderSession() {
  if (!state.user) {
    currentUser.textContent = "Log in to view your dashboard.";
    return;
  }
  currentUser.textContent = `${state.user.full_name} (${state.user.role})`;
}

async function loadTasks() {
  if (!state.token) {
    showMessage("Please log in first.", "error");
    return;
  }

  const tasks = await request("/tasks");
  taskList.innerHTML = "";

  if (!tasks.length) {
    taskList.innerHTML = '<p class="muted">No tasks yet. Create your first one above.</p>';
  }

  tasks.forEach((task) => {
    const item = document.createElement("article");
    item.className = `task ${task.is_completed ? "completed" : ""}`;
    item.innerHTML = `
      <input type="checkbox" ${task.is_completed ? "checked" : ""} aria-label="Mark task complete" />
      <div>
        <h3>${escapeHtml(task.title)}</h3>
        <p>${escapeHtml(task.description || "No description")}</p>
      </div>
      <div class="task-actions">
        <button class="secondary" data-action="toggle">Update</button>
        <button class="danger" data-action="delete">Delete</button>
      </div>
    `;

    item.querySelector('[data-action="toggle"]').addEventListener("click", async () => {
      const checked = item.querySelector("input").checked;
      await request(`/tasks/${task.id}`, {
        method: "PUT",
        body: JSON.stringify({ is_completed: checked }),
      });
      showMessage("Task updated.");
      loadTasks();
    });

    item.querySelector('[data-action="delete"]').addEventListener("click", async () => {
      await request(`/tasks/${task.id}`, { method: "DELETE" });
      showMessage("Task deleted.");
      loadTasks();
    });

    taskList.appendChild(item);
  });

  if (state.user?.role === "admin") {
    await loadAdminStats();
  }
}

async function loadAdminStats() {
  const stats = await request("/admin/stats");
  adminStats.hidden = false;
  adminStats.innerHTML = `
    <div class="stat"><strong>${stats.users}</strong> users</div>
    <div class="stat"><strong>${stats.tasks}</strong> tasks</div>
    <div class="stat"><strong>${stats.completed_tasks}</strong> completed</div>
  `;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
    return entities[char];
  });
}

document.querySelector("#register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await request("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        full_name: document.querySelector("#register-name").value,
        email: document.querySelector("#register-email").value,
        password: document.querySelector("#register-password").value,
      }),
    });
    event.target.reset();
    showMessage("Account created. You can log in now.");
  } catch (error) {
    showMessage(error.message, "error");
  }
});

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.querySelector("#login-email").value,
        password: document.querySelector("#login-password").value,
      }),
    });
    persistSession(data.access_token, data.user);
    showMessage("Logged in successfully.");
    loadTasks();
  } catch (error) {
    showMessage(error.message, "error");
  }
});

document.querySelector("#task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await request("/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: document.querySelector("#task-title").value,
        description: document.querySelector("#task-description").value,
      }),
    });
    event.target.reset();
    showMessage("Task created.");
    loadTasks();
  } catch (error) {
    showMessage(error.message, "error");
  }
});

document.querySelector("#logout-button").addEventListener("click", () => {
  clearSession();
  showMessage("Logged out.");
});

document.querySelector("#refresh-button").addEventListener("click", () => {
  loadTasks().catch((error) => showMessage(error.message, "error"));
});

document.querySelectorAll(".toggle-password").forEach((button) => {
  button.addEventListener("click", () => {
    const targetId = button.getAttribute("data-target");
    const passwordField = document.getElementById(targetId);
    if (passwordField.type === "password") {
      passwordField.type = "text";
      button.textContent = "🙈"; // Change icon to indicate visibility
    } else {
      passwordField.type = "password";
      button.textContent = "👁️"; // Change icon back to hidden
    }
  });
});

renderSession();
if (state.token) {
  loadTasks().catch(() => clearSession());
}

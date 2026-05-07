const API_BASE = "/api";

const state = {
  token: localStorage.getItem("ttmToken"),
  user: null,
  projects: [],
  selectedProject: null,
  selectedRole: null,
  tasks: [],
  dashboard: null
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const els = {
  toast: $("#toast"),
  authView: $("#authView"),
  appView: $("#appView"),
  loginTab: $("#loginTab"),
  registerTab: $("#registerTab"),
  loginForm: $("#loginForm"),
  registerForm: $("#registerForm"),
  logoutBtn: $("#logoutBtn"),
  currentUser: $("#currentUser"),
  projectForm: $("#projectForm"),
  projectList: $("#projectList"),
  metricProjects: $("#metricProjects"),
  metricTasks: $("#metricTasks"),
  metricProgress: $("#metricProgress"),
  metricOverdue: $("#metricOverdue"),
  emptyState: $("#emptyState"),
  workspace: $("#workspace"),
  projectRole: $("#projectRole"),
  projectName: $("#projectName"),
  projectDescription: $("#projectDescription"),
  projectSettingsForm: $("#projectSettingsForm"),
  memberForm: $("#memberForm"),
  memberList: $("#memberList"),
  taskForm: $("#taskForm"),
  taskTable: $("#taskTable"),
  statusSummary: $("#statusSummary")
};

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    els.toast.hidden = true;
  }, 3200);
}

async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) {
      logout(false);
    }
    throw new Error(data.message || "Request failed");
  }

  return data;
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function setAuthMode(mode) {
  const isLogin = mode === "login";
  els.loginForm.hidden = !isLogin;
  els.registerForm.hidden = isLogin;
  els.loginTab.classList.toggle("active", isLogin);
  els.registerTab.classList.toggle("active", !isLogin);
}

function setSession({ token, user }) {
  state.token = token;
  state.user = user;
  localStorage.setItem("ttmToken", token);
}

function logout(showMessage = true) {
  state.token = null;
  state.user = null;
  state.projects = [];
  state.selectedProject = null;
  state.selectedRole = null;
  state.tasks = [];
  localStorage.removeItem("ttmToken");
  els.authView.hidden = false;
  els.appView.hidden = true;
  if (showMessage) {
    showToast("Logged out");
  }
}

async function loadApp() {
  try {
    const me = await api("/auth/me");
    state.user = me.user;
    els.currentUser.textContent = `${state.user.name} (${state.user.email})`;
    els.authView.hidden = true;
    els.appView.hidden = false;

    await Promise.all([loadProjects(), loadDashboard()]);

    if (state.projects.length && !state.selectedProject) {
      await selectProject(state.projects[0].project._id);
    } else {
      renderProjectList();
      renderWorkspace();
    }
  } catch (err) {
    showToast(err.message);
    logout(false);
  }
}

async function loadDashboard() {
  state.dashboard = await api("/dashboard");
  renderDashboard();
}

async function loadProjects() {
  const data = await api("/projects");
  state.projects = data.projects || [];
  renderProjectList();
}

async function selectProject(projectId) {
  const [projectData, taskData] = await Promise.all([
    api(`/projects/${projectId}`),
    api(`/projects/${projectId}/tasks`)
  ]);

  state.selectedProject = projectData.project;
  state.selectedRole = projectData.role;
  state.tasks = taskData.tasks || [];

  renderProjectList();
  renderWorkspace();
}

function renderDashboard() {
  const dashboard = state.dashboard || {};
  const byStatus = dashboard.byStatus || {};

  els.metricProjects.textContent = dashboard.totalProjects || 0;
  els.metricTasks.textContent = dashboard.totalTasks || 0;
  els.metricProgress.textContent = byStatus["In Progress"] || 0;
  els.metricOverdue.textContent = (dashboard.overdueTasks || []).length;
}

function renderProjectList() {
  if (!state.projects.length) {
    els.projectList.innerHTML = `<p class="muted">No projects yet.</p>`;
    return;
  }

  els.projectList.innerHTML = state.projects
    .map(({ project, role }) => {
      const active = state.selectedProject && state.selectedProject._id === project._id;
      return `
        <button class="project-item ${active ? "active" : ""}" type="button" data-project-id="${project._id}">
          <strong>${escapeHtml(project.name)}</strong>
          <span>${project.members.length} member${project.members.length === 1 ? "" : "s"} - ${escapeHtml(role)}</span>
        </button>
      `;
    })
    .join("");
}

function renderWorkspace() {
  const project = state.selectedProject;

  els.emptyState.hidden = Boolean(project);
  els.workspace.hidden = !project;

  if (!project) {
    return;
  }

  const isAdmin = state.selectedRole === "admin";

  els.projectRole.textContent = state.selectedRole;
  els.projectName.textContent = project.name;
  els.projectDescription.textContent = project.description || "";

  els.projectSettingsForm.elements.name.value = project.name;
  els.projectSettingsForm.elements.description.value = project.description || "";

  $$(".admin-only").forEach((node) => {
    node.hidden = !isAdmin;
  });

  renderMembers(isAdmin);
  renderTaskForm();
  renderTasks(isAdmin);
}

function renderMembers(isAdmin) {
  const project = state.selectedProject;

  els.memberList.innerHTML = project.members
    .map((member) => {
      const user = member.user;
      const isCurrentUser = user._id === state.user._id;
      const removable = isAdmin && !isCurrentUser;

      return `
        <div class="member-row">
          <div>
            <strong>${escapeHtml(user.name)}</strong>
            <small>${escapeHtml(user.email)}</small>
          </div>
          <span class="role-pill">${escapeHtml(member.role)}</span>
          ${removable ? `<button class="danger-btn" type="button" data-remove-member="${user._id}">Remove</button>` : ""}
        </div>
      `;
    })
    .join("");
}

function renderTaskForm() {
  const assigneeSelect = els.taskForm.elements.assignedTo;
  assigneeSelect.innerHTML = state.selectedProject.members
    .map((member) => {
      const user = member.user;
      return `<option value="${user._id}">${escapeHtml(user.name)} (${escapeHtml(user.email)})</option>`;
    })
    .join("");
}

function getStatusCounts() {
  return state.tasks.reduce(
    (counts, task) => {
      counts[task.status] = (counts[task.status] || 0) + 1;
      return counts;
    },
    { "To Do": 0, "In Progress": 0, Done: 0 }
  );
}

function formatDate(value) {
  if (!value) {
    return "No date";
  }

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

function isOverdue(task) {
  if (!task.dueDate || task.status === "Done") {
    return false;
  }

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return new Date(task.dueDate) < endOfToday;
}

function renderTasks(isAdmin) {
  const counts = getStatusCounts();
  els.statusSummary.innerHTML = ["To Do", "In Progress", "Done"]
    .map((status) => `<span class="status-chip">${status}: ${counts[status] || 0}</span>`)
    .join("");

  if (!state.tasks.length) {
    els.taskTable.innerHTML = `
      <tr>
        <td colspan="6" class="muted">No tasks.</td>
      </tr>
    `;
    return;
  }

  els.taskTable.innerHTML = state.tasks
    .map((task) => {
      const assignedToCurrentUser = task.assignedTo && task.assignedTo._id === state.user._id;
      const canUpdateStatus = isAdmin || assignedToCurrentUser;
      const dueClass = isOverdue(task) ? "overdue" : "";

      return `
        <tr>
          <td>
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ""}
          </td>
          <td>${escapeHtml(task.assignedTo ? task.assignedTo.name : "Unassigned")}</td>
          <td class="${dueClass}">${formatDate(task.dueDate)}</td>
          <td><span class="priority-pill priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span></td>
          <td>
            <select data-task-status="${task._id}" ${canUpdateStatus ? "" : "disabled"}>
              ${["To Do", "In Progress", "Done"]
                .map((status) => `<option value="${status}" ${task.status === status ? "selected" : ""}>${status}</option>`)
                .join("")}
            </select>
          </td>
          <td>
            ${isAdmin ? `<button class="danger-btn" type="button" data-delete-task="${task._id}">Delete</button>` : ""}
          </td>
        </tr>
      `;
    })
    .join("");
}

async function refreshCurrentProject() {
  if (!state.selectedProject) {
    return;
  }

  await Promise.all([selectProject(state.selectedProject._id), loadDashboard(), loadProjects()]);
}

function bindEvents() {
  els.loginTab.addEventListener("click", () => setAuthMode("login"));
  els.registerTab.addEventListener("click", () => setAuthMode("register"));
  els.logoutBtn.addEventListener("click", () => logout());

  els.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: formData(els.loginForm)
      });
      setSession(data);
      await loadApp();
    } catch (err) {
      showToast(err.message);
    }
  });

  els.registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const data = await api("/auth/register", {
        method: "POST",
        body: formData(els.registerForm)
      });
      setSession(data);
      await loadApp();
    } catch (err) {
      showToast(err.message);
    }
  });

  els.projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const data = await api("/projects", {
        method: "POST",
        body: formData(els.projectForm)
      });
      els.projectForm.reset();
      await loadProjects();
      await loadDashboard();
      await selectProject(data.project._id);
      showToast("Project created");
    } catch (err) {
      showToast(err.message);
    }
  });

  els.projectList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-project-id]");
    if (!button) {
      return;
    }

    try {
      await selectProject(button.dataset.projectId);
    } catch (err) {
      showToast(err.message);
    }
  });

  els.projectSettingsForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.selectedProject) {
      return;
    }

    try {
      await api(`/projects/${state.selectedProject._id}`, {
        method: "PATCH",
        body: formData(els.projectSettingsForm)
      });
      await refreshCurrentProject();
      showToast("Project saved");
    } catch (err) {
      showToast(err.message);
    }
  });

  els.memberForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.selectedProject) {
      return;
    }

    try {
      await api(`/projects/${state.selectedProject._id}/members`, {
        method: "POST",
        body: formData(els.memberForm)
      });
      els.memberForm.reset();
      await refreshCurrentProject();
      showToast("Member added");
    } catch (err) {
      showToast(err.message);
    }
  });

  els.memberList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-remove-member]");
    if (!button || !state.selectedProject) {
      return;
    }

    try {
      await api(`/projects/${state.selectedProject._id}/members/${button.dataset.removeMember}`, {
        method: "DELETE"
      });
      await refreshCurrentProject();
      showToast("Member removed");
    } catch (err) {
      showToast(err.message);
    }
  });

  els.taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.selectedProject) {
      return;
    }

    const payload = formData(els.taskForm);

    try {
      await api(`/projects/${state.selectedProject._id}/tasks`, {
        method: "POST",
        body: payload
      });
      els.taskForm.reset();
      renderTaskForm();
      await refreshCurrentProject();
      showToast("Task added");
    } catch (err) {
      showToast(err.message);
    }
  });

  els.taskTable.addEventListener("change", async (event) => {
    const select = event.target.closest("[data-task-status]");
    if (!select) {
      return;
    }

    try {
      await api(`/tasks/${select.dataset.taskStatus}`, {
        method: "PATCH",
        body: { status: select.value }
      });
      await refreshCurrentProject();
      showToast("Task updated");
    } catch (err) {
      showToast(err.message);
      await refreshCurrentProject();
    }
  });

  els.taskTable.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete-task]");
    if (!button) {
      return;
    }

    try {
      await api(`/tasks/${button.dataset.deleteTask}`, {
        method: "DELETE"
      });
      await refreshCurrentProject();
      showToast("Task deleted");
    } catch (err) {
      showToast(err.message);
    }
  });
}

bindEvents();

if (state.token) {
  loadApp();
} else {
  setAuthMode("login");
}

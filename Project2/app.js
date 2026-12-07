const STORAGE_KEY = "taskflow_tasks_v1";

// Application State
let tasks = loadTasks();
let currentFilter = "all"; // "all" | "active" | "done"

// DOM References
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const taskCounter = document.getElementById("task-counter");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompletedBtn = document.getElementById("clear-completed");

// Load tasks safely from localStorage
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Corrupted localStorage data reset:", error);
    return [];
  }
}

// Save current tasks array to localStorage
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Failed to save tasks to localStorage:", error);
  }
}

// Return tasks matching the active filter
function getFilteredTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.done);
  }
  if (currentFilter === "done") {
    return tasks.filter((task) => task.done);
  }
  return tasks;
}

// Rebuild the UI strictly from the state array
function render() {
  taskList.innerHTML = "";
  const visibleTasks = getFilteredTasks();

  if (visibleTasks.length === 0) {
    const emptyMsg = document.createElement("li");
    emptyMsg.className = "empty-state";
    emptyMsg.textContent =
      tasks.length === 0
        ? "No tasks yet. Add one above to get started!"
        : "No tasks match the selected filter.";
    taskList.appendChild(emptyMsg);
  } else {
    visibleTasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task-item${task.done ? " completed" : ""}`;
      li.dataset.id = String(task.id);

      const leftGroup = document.createElement("div");
      leftGroup.className = "task-left";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "task-checkbox";
      checkbox.checked = task.done;
      checkbox.dataset.action = "toggle";
      checkbox.setAttribute("aria-label", `Mark "${task.text}" as completed`);

      const span = document.createElement("span");
      span.className = "task-text";
      span.textContent = task.text; // Safe against XSS injection

      leftGroup.append(checkbox, span);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.textContent = "Delete";
      deleteBtn.dataset.action = "delete";

      li.append(leftGroup, deleteBtn);
      taskList.appendChild(li);
    });
  }

  // Update remaining task counter
  const remainingCount = tasks.filter((task) => !task.done).length;
  taskCounter.textContent = `${remainingCount} ${remainingCount === 1 ? "task" : "tasks"} left`;

  // Update active filter button highlight
  filterButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === currentFilter);
  });
}

// Add new task on form submit (supports both button click and Enter key)
taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const cleanText = taskInput.value.trim();
  if (!cleanText) return;

  const newTask = {
    id: Date.now() + Math.random(),
    text: cleanText,
    done: false,
  };

  tasks.push(newTask);
  taskInput.value = "";
  saveTasks();
  render();
});

// Event delegation for toggling completion and deleting tasks
taskList.addEventListener("click", (event) => {
  const action = event.target.dataset.action;
  if (!action) return;

  const parentItem = event.target.closest(".task-item");
  if (!parentItem) return;

  const taskId = Number(parentItem.dataset.id);

  if (action === "toggle") {
    tasks = tasks.map((task) =>
      task.id === taskId ? { ...task, done: !task.done } : task
    );
  } else if (action === "delete") {
    tasks = tasks.filter((task) => task.id !== taskId);
  }

  saveTasks();
  render();
});

// Filter buttons
filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    render();
  });
});

// Clear all completed tasks
clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.done);
  saveTasks();
  render();
});

// Initial render on page load
render();
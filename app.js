const STORAGE_KEY = "today-todo-items";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const count = document.querySelector("#task-count");
const emptyState = document.querySelector("#empty-state");
const statusMessage = document.querySelector("#status-message");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll(".filter-button");

let tasks = loadTasks();
let activeFilter = "all";

function setStatus(message) {
  statusMessage.textContent = message;
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new TypeError("待办数据不是列表");

    return parsed.filter(
      (task) =>
        task &&
        typeof task.id === "string" &&
        typeof task.text === "string" &&
        typeof task.completed === "boolean",
    );
  } catch {
    setStatus("无法读取已保存的待办，请检查浏览器存储设置。");
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    setStatus("保存失败：浏览器存储可能已满或不可用。");
    return false;
  }
}

function visibleTasks() {
  if (activeFilter === "active") return tasks.filter((task) => !task.completed);
  if (activeFilter === "completed") return tasks.filter((task) => task.completed);
  return tasks;
}

function render() {
  const completedCount = tasks.filter((task) => task.completed).length;
  clearCompletedButton.disabled = completedCount === 0;
  count.textContent = tasks.length === 0
    ? "还没有待办"
    : `共 ${tasks.length} 项 · 已完成 ${completedCount} 项`;

  list.replaceChildren();
  for (const task of visibleTasks()) {
    const item = document.createElement("li");
    item.className = `todo-item${task.completed ? " is-completed" : ""}`;

    const completeButton = document.createElement("button");
    completeButton.type = "button";
    completeButton.className = "complete-button";
    completeButton.setAttribute("aria-pressed", String(task.completed));
    completeButton.setAttribute(
      "aria-label",
      task.completed ? `标记「${task.text}」为未完成` : `完成「${task.text}」`,
    );
    const checkmark = document.createElement("span");
    checkmark.setAttribute("aria-hidden", "true");
    checkmark.textContent = task.completed ? "✓" : "";
    completeButton.append(checkmark);
    completeButton.addEventListener("click", () => {
      tasks = tasks.map((current) =>
        current.id === task.id ? { ...current, completed: !current.completed } : current,
      );
      const saved = saveTasks();
      render();
      if (saved) {
        setStatus(task.completed ? "已标记为未完成。" : "做得好，已完成一项待办。");
      }
    });

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = task.text;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.setAttribute("aria-label", `删除「${task.text}」`);
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", () => {
      tasks = tasks.filter((current) => current.id !== task.id);
      const saved = saveTasks();
      render();
      if (saved) setStatus("已删除一项待办。");
    });

    item.append(completeButton, text, deleteButton);
    list.append(item);
  }

  const isEmpty = visibleTasks().length === 0;
  emptyState.hidden = !isEmpty;
  if (isEmpty && tasks.length > 0) {
    emptyState.querySelector(".empty-title").textContent =
      activeFilter === "active" ? "所有待办都完成了" : "还没有已完成的待办";
    emptyState.querySelector(".empty-hint").textContent =
      activeFilter === "active" ? "太棒了，今天的清单已清空。" : "完成一项待办后，它会出现在这里。";
  } else {
    emptyState.querySelector(".empty-title").textContent = "清单整洁，思路清晰";
    emptyState.querySelector(".empty-hint").textContent = "添加一项待办，开始安排今天吧。";
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    setStatus("请先输入待办内容。");
    input.focus();
    return;
  }

  const id = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  tasks = [{ id, text, completed: false }, ...tasks];
  const saved = saveTasks();
  activeFilter = "all";
  updateFilters();
  render();
  input.value = "";
  input.focus();
  if (saved) setStatus("已添加待办。");
});

function updateFilters() {
  for (const button of filterButtons) {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
}

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    updateFilters();
    render();
  });
}

clearCompletedButton.addEventListener("click", () => {
  const completedCount = tasks.filter((task) => task.completed).length;
  if (completedCount === 0) return;

  tasks = tasks.filter((task) => !task.completed);
  const saved = saveTasks();
  render();
  if (saved) setStatus(`已清除 ${completedCount} 项已完成待办。`);
});

render();

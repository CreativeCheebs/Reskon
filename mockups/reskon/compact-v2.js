const tasks = [
  { title: "Plan the next firmware release", status: "todo", tags: ["Firmware", "Planning"], priority: "High", level: 3, age: "1d", logged: "0h", estimate: "3h", progress: 0, note: "Due Fri" },
  { title: "Check power draw in sleep mode", status: "todo", tags: ["Hardware", "Bench test"], priority: "Normal", level: 4, age: "3h", logged: "30m", estimate: "2h", progress: 25, note: "1h 30m left" },
  { title: "Write the setup guide", status: "todo", tags: ["Docs"], priority: "Normal", level: 2, age: "2d", logged: "0h", estimate: "1h", progress: 0, note: "Due Mon" },
  { title: "Book the annual health check", status: "todo", tags: ["Personal", "Health"], priority: "Low", level: 1, age: "4d", logged: "0h", estimate: "30m", progress: 0, note: "No due date" },
  { title: "Review gateway retry handling", status: "doing", tags: ["Firmware", "Review"], priority: "High", level: 3, age: "2d", logged: "2h 30m", estimate: "4h", progress: 62.5, note: "1h 30m left", subtasks: "2 / 3" },
  { title: "Test offline sync on the phone", status: "doing", tags: ["Android", "Testing"], priority: "High", level: 4, age: "1d", logged: "1h 15m", estimate: "2h", progress: 62.5, note: "Overdue 1d", attention: true },
  { title: "Replace the workshop power supply", status: "doing", tags: ["Hardware"], priority: "Normal", level: 2, age: "6d", logged: "45m", estimate: "1h 30m", progress: 50, note: "Stalled · 6d in status", stalled: true },
  { title: "Read the new radio module notes", status: "doing", tags: ["Learning", "Radio"], priority: "Low", level: 2, age: "5h", logged: "20m", estimate: "1h", progress: 33.3, note: "40m left" },
  { title: "Back up the release signing key", status: "done", tags: ["Admin"], priority: "Normal", level: 1, age: "1d", logged: "20m", estimate: "30m", progress: 100, note: "Done · 10m under" },
  { title: "Fix the sensor calibration offset", status: "done", tags: ["Firmware", "Sensors"], priority: "High", level: 3, age: "2d", logged: "1h 40m", estimate: "2h", progress: 100, note: "Done · 20m under" },
];
const columns = [
  { id: "todo", name: "To do", limit: "4 / 6 limit" },
  { id: "doing", name: "In progress", limit: "4 / 4 limit" },
  { id: "done", name: "Done", limit: "Last 7 days" },
];
const board = document.getElementById("board-view");
const rows = document.getElementById("task-rows");
const feedback = document.getElementById("feedback");
let feedbackTimer;

function tags(task) {
  return `<span class="tag-line">${task.tags.map(tag => `<span class="tag-word">${tag}</span>`).join("")}</span>`;
}
function priority(task) {
  return `<span class="priority ${task.priority.toLowerCase()}">${task.priority === "High" ? "↑" : task.priority === "Low" ? "↓" : "="} ${task.priority}</span>`;
}
function level(task) {
  return `<span class="level" aria-label="Level ${task.level} of 5"><span class="level-bars" aria-hidden="true">${"▂▄▆▇█".slice(0, task.level)}</span> L${task.level}</span>`;
}
function progress(task) {
  return `<div class="progress-line"><div class="track" role="meter" aria-label="Time logged against estimate" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${task.progress}" aria-valuetext="${task.logged} of ${task.estimate}"><span style="width:${task.progress}%"></span></div><span>${task.logged} <span class="muted">/ ${task.estimate}</span></span></div>`;
}
function card(task, index) {
  return `<article class="task-card ${task.status === "done" ? "done" : ""} ${task.attention ? "attention" : ""} ${task.stalled ? "stalled" : ""}">
    <div class="task-heading"><span class="type-mark" aria-hidden="true">${task.status === "done" ? "✓" : ""}</span><button class="task-title" data-task="${index}">${task.title}</button><button class="icon-button task-more" aria-label="Open ${task.title}" data-task="${index}">···</button></div>
    ${tags(task)}
    <div class="metadata">${priority(task)}${level(task)}<span aria-label="${task.age} in this status">◷ ${task.age}</span></div>
    ${progress(task)}
    <div class="task-note"><span class="${task.attention ? "warning" : task.stalled ? "danger" : ""}">${task.note}</span>${task.subtasks ? `<span>${task.subtasks} subtasks</span>` : ""}</div>
  </article>`;
}
function render() {
  const search = document.getElementById("search").value.trim().toLowerCase();
  const visible = tasks.map((task, index) => ({ task, index })).filter(({ task }) => [task.title, ...task.tags].join(" ").toLowerCase().includes(search));
  board.innerHTML = columns.map(column => {
    const matching = visible.filter(({ task }) => task.status === column.id);
    return `<section class="column"><header class="column-header"><h2><span class="status-mark ${column.id}" aria-hidden="true"></span>${column.name}<span class="plain-count">${matching.length}</span></h2><span class="limit ${column.id === "doing" ? "at-limit" : ""}">${column.limit}</span><button class="icon-button" data-open="task" aria-label="Add task to ${column.name}">+</button></header><div class="column-cards">${matching.map(({ task, index }) => card(task, index)).join("") || '<p class="muted">No matching tasks</p>'}</div><p class="column-end">${column.id === "done" ? "Completed this week" : ""}</p></section>`;
  }).join("");
  rows.innerHTML = columns.map(column => {
    const matching = visible.filter(({ task }) => task.status === column.id);
    if (!matching.length) return "";
    return `<tr class="group-row"><th colspan="6" scope="rowgroup"><span class="status-mark ${column.id}" aria-hidden="true"></span>${column.name}<span class="plain-count">${matching.length}</span></th></tr>${matching.map(({ task, index }) => `<tr class="${column.id === "done" ? "done" : ""}"><td><button class="task-title" data-task="${index}">${task.title}</button></td><td>${tags(task)}</td><td>${priority(task)}</td><td>${level(task)}</td><td>${progress(task)}</td><td class="muted">${task.stalled ? '<span class="priority high">Stalled · </span>' : ""}${task.age}</td></tr>`).join("")}`;
  }).join("");
  document.getElementById("task-count").textContent = `${visible.length} tasks`;
}
function showView(view) {
  for (const name of ["board", "list", "elements"]) document.getElementById(`${name}-view`).hidden = name !== view;
  document.querySelectorAll(".tabs [data-view]").forEach(button => {
    button.classList.toggle("selected", button.dataset.view === view);
    button.setAttribute("aria-pressed", String(button.dataset.view === view));
  });
  document.querySelectorAll(".sidebar [data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view));
}
function openTask(index, status = "todo") {
  const task = tasks[index];
  const heading = document.getElementById("task-heading");
  heading.textContent = task ? task.title : "New task";
  const form = document.querySelector("#task-dialog form");
  form.reset();
  document.getElementById("new-task-title").hidden = !!task;
  document.querySelector(".task-progress").hidden = !task;
  document.querySelector(".subtasks").hidden = !task?.subtasks;
  document.getElementById("task-description").value = index === 4
    ? "Check reconnect delays and make sure queued messages survive a dropped connection." : "";
  document.getElementById("task-due").value = index === 4 ? "2026-11-28" : "";
  document.getElementById("task-status").value = columns.find(column => column.id === (task?.status ?? status)).name;
  const levelSelect = document.getElementById("task-level");
  levelSelect.replaceChildren(...[1, 2, 3, 4, 5].map(value => new Option(`Level ${value} of 5`, String(value))));
  levelSelect.value = String(task?.level ?? 1);
  const tagField = document.getElementById("task-tags").parentElement;
  tagField.querySelectorAll(".tag-entry").forEach(tag => tag.remove());
  (task?.tags ?? []).forEach(tag => addTag(tagField, tag));
  if (!task) document.getElementById("task-estimate").value = "";
  if (task) {
    document.getElementById("task-status").value = columns.find(column => column.id === task.status).name;
    document.getElementById("task-priority").value = task.priority === "High" ? "↑ High" : task.priority;
    document.getElementById("task-estimate").value = task.estimate;
    document.querySelector(".task-progress .section-heading > span").textContent = `${task.logged} / ${task.estimate}`;
    const meter = document.querySelector(".task-progress .track");
    meter.setAttribute("aria-valuemax", "100");
    meter.setAttribute("aria-valuenow", String(task.progress));
    meter.setAttribute("aria-valuetext", `${task.logged} of ${task.estimate}`);
    meter.firstElementChild.style.width = `${task.progress}%`;
  }
  document.getElementById("task-dialog").showModal();
}
function addTag(field, text) {
  const item = document.createElement("span");
  item.className = "tag-entry";
  item.append(document.createTextNode(text + " "));
  const remove = document.createElement("button");
  remove.type = "button";
  remove.dataset.removeTag = "";
  remove.setAttribute("aria-label", `Remove ${text}`);
  remove.textContent = "×";
  item.append(remove);
  field.insertBefore(item, field.querySelector("input"));
}
document.addEventListener("click", event => {
  const view = event.target.closest("[data-view]");
  if (view) showView(view.dataset.view);
  const task = event.target.closest("[data-task]");
  if (task) openTask(Number(task.dataset.task));
  const open = event.target.closest("[data-open]");
  if (open?.dataset.open === "task") {
    const column = open.closest(".column");
    const columnIndex = column ? [...board.children].indexOf(column) : 0;
    openTask(undefined, columns[columnIndex]?.id ?? "todo");
  }
  if (open?.dataset.open === "session") document.getElementById("session-dialog").showModal();
  const remove = event.target.closest("[data-remove-tag]");
  if (remove) remove.closest(".tag-entry").remove();
});
document.querySelectorAll(".tag-field input").forEach(input => {
  input.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const text = input.value.trim();
    if (text) addTag(input.parentElement, text);
    input.value = "";
  });
});
document.getElementById("search").addEventListener("input", render);
document.getElementById("surface").addEventListener("change", event => document.documentElement.dataset.surface = event.target.value);
document.getElementById("theme").addEventListener("change", event => document.documentElement.dataset.theme = event.target.value);
document.querySelectorAll("dialog").forEach(dialog => dialog.addEventListener("close", () => {
  if (dialog.returnValue !== "save") return;
  feedback.textContent = "Preview only — no task or session was saved.";
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { feedback.textContent = ""; }, 3500);
}));
render();

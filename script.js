const STORAGE_KEY = "expense-splitter-state-v1";

const defaultState = {
  userName: "",
  theme: "dark",
  currentView: "dashboard",
  searchTerm: "",
  friends: [],
  groups: [],
  expenses: [],
  activities: [],
  modal: null,
};

let state = loadState();

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return { ...defaultState };
    }
    const parsed = JSON.parse(stored);
    return { ...defaultState, ...parsed };
  } catch (error) {
    console.warn("Unable to load app state", error);
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function init() {
  bindEvents();
  applyTheme();
  if (state.userName) {
    showApp();
    showView(state.currentView || "dashboard");
  } else {
    showLanding();
  }
  render();
}

function bindEvents() {
  document.getElementById("enterBtn").addEventListener("click", () => {
    if (state.userName) {
      showApp();
      showView(state.currentView || "dashboard");
    } else {
      showApp();
      showView("login");
    }
  });

  document.getElementById("loginForm").addEventListener("submit", handleLoginSubmit);
  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("mobileNavToggle").addEventListener("click", toggleSidebar);
  document.getElementById("sidebarBackdrop").addEventListener("click", closeSidebar);
  window.addEventListener("resize", handleViewportChange);
  document.getElementById("globalSearch").addEventListener("input", (event) => {
    state.searchTerm = event.target.value.trim();
    saveState();
    renderCurrentView();
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.addEventListener("click", () => {
      showView(button.dataset.view);
      closeSidebar();
    });
  });

  document.getElementById("addFriendBtn").addEventListener("click", () => openFriendModal());
  document.getElementById("addGroupBtn").addEventListener("click", () => openGroupModal());
  document.getElementById("addExpenseBtn").addEventListener("click", () => openExpenseModal());
  document.getElementById("sortFriendsBtn").addEventListener("click", sortFriends);

  document.getElementById("clearFiltersBtn").addEventListener("click", resetFilters);
  document.getElementById("filterDate").addEventListener("change", renderExpenses);
  document.getElementById("filterFriend").addEventListener("change", renderExpenses);
  document.getElementById("filterGroup").addEventListener("change", renderExpenses);
  document.getElementById("filterCategory").addEventListener("change", renderExpenses);

  document.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === "add-friend") openFriendModal();
    if (action === "create-group") openGroupModal();
    if (action === "add-expense") openExpenseModal();
  });

  document.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action-item]");
    if (!actionButton) return;
    const action = actionButton.dataset.actionItem;
    const id = actionButton.dataset.id;

    if (action === "view-friend") openFriendDetail(id);
    if (action === "edit-friend") openFriendModal(id);
    if (action === "delete-friend") deleteFriend(id);

    if (action === "open-group") openGroupDetail(id);
    if (action === "edit-group") openGroupModal(id);
    if (action === "delete-group") deleteGroup(id);

    if (action === "edit-expense") openExpenseModal(id);
    if (action === "delete-expense") deleteExpense(id);
  });

  document.getElementById("modalLayer").addEventListener("click", (event) => {
    if (event.target.id === "modalLayer") closeModal();
  });
  document.getElementById("modalClose").addEventListener("click", closeModal);

  document.getElementById("modalLayer").addEventListener("submit", (event) => {
    if (event.target.id === "friendForm") handleFriendSubmit(event);
    if (event.target.id === "groupForm") handleGroupSubmit(event);
    if (event.target.id === "expenseForm") handleExpenseSubmit(event);
  });

  document.getElementById("modalLayer").addEventListener("change", (event) => {
    const form = event.target.closest("#expenseForm");
    if (form && (event.target.name === "splitType" || event.target.name === "participants")) {
      renderSplitInputs(form);
    }
  });

  document.getElementById("modalLayer").addEventListener("input", (event) => {
    const form = event.target.closest("#expenseForm");
    if (form && event.target.name === "amount") {
      renderSplitInputs(form);
    }
  });
}

function render() {
  renderHeader();
  renderDashboard();
  renderFriends();
  renderGroups();
  renderExpenses();
  renderActivity();
  renderSearchBox();
}

function renderHeader() {
  document.getElementById("userNamePill").textContent = state.userName || "Guest";
  document.getElementById("dashboardGreeting").textContent = state.userName ? `Welcome back, ${state.userName}` : "Welcome back";
  document.getElementById("dashboardSummary").textContent = state.userName
    ? "Monitor expenses, balances, and recent activity in one premium workspace."
    : "Create your account to start managing shared expenses.";
  document.getElementById("overallBalanceText").textContent = getOverallBalanceText();
  document.getElementById("pageTitle").textContent = getPageTitle();
  document.getElementById("pageSubtitle").textContent = getPageSubtitle();
}

function renderCurrentView() {
  if (!state.userName) {
    showView("login");
    return;
  }
  const view = state.currentView || "dashboard";
  showView(view);
  if (view === "dashboard") renderDashboard();
  if (view === "friends") renderFriends();
  if (view === "groups") renderGroups();
  if (view === "expenses") renderExpenses();
  if (view === "activity") renderActivity();
}

function showLanding() {
  document.getElementById("landingView").classList.remove("hidden");
  document.getElementById("appShell").classList.add("hidden");
}

function showApp() {
  document.getElementById("landingView").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
}

function showView(viewName) {
  state.currentView = viewName;
  saveState();
  closeSidebar();
  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });

  document.querySelectorAll(".view").forEach((view) => {
    view.classList.toggle("active", view.id === `${viewName}View`);
    view.classList.toggle("hidden", view.id !== `${viewName}View`);
  });

  renderHeader();
  if (viewName === "dashboard") renderDashboard();
  if (viewName === "friends") renderFriends();
  if (viewName === "groups") renderGroups();
  if (viewName === "expenses") renderExpenses();
  if (viewName === "activity") renderActivity();
}

function renderSearchBox() {
  document.getElementById("globalSearch").value = state.searchTerm;
}

function renderDashboard() {
  const summary = getDashboardSummary();
  document.getElementById("summaryCards").innerHTML = [
    { label: "Total Expenses", value: formatCurrency(summary.totalExpenses) },
    { label: "Total Paid", value: formatCurrency(summary.totalPaid) },
    { label: "Total Owed", value: formatCurrency(summary.totalOwed) },
    { label: "Friends Count", value: state.friends.length },
    { label: "Groups Count", value: state.groups.length },
  ].map((card) => `
    <div class="summary-card">
      <h4>${card.label}</h4>
      <div class="value">${card.value}</div>
    </div>
  `).join("");

  const recent = state.activities.slice(0, 5);
  document.getElementById("recentActivity").innerHTML = recent.length
    ? recent.map((activity) => `
      <div class="activity-item">
        <div>
          <strong>${escapeHtml(activity.text)}</strong>
          <small>${formatDate(activity.time)}</small>
        </div>
        <span>↗</span>
      </div>
    `).join("")
    : '<div class="empty-state">No activity yet. Add your first expense to start the timeline.</div>';
}

function renderFriends() {
  const friends = getFilteredFriends();
  const list = document.getElementById("friendsList");

  if (!friends.length) {
    list.innerHTML = '<div class="empty-state">No friends yet. Add your first one and start splitting.</div>';
    return;
  }

  list.innerHTML = friends.map((friend) => {
    const balance = getFriendBalance(friend.id);
    return `
      <div class="info-card">
        <div class="title-row">
          <div class="avatar">${escapeHtml(friend.name.charAt(0).toUpperCase())}</div>
          <div>
            <strong>${escapeHtml(friend.name)}</strong>
            <div class="meta">${friend.phone ? escapeHtml(friend.phone) : "No phone added"} • ${friend.email ? escapeHtml(friend.email) : "No email added"}</div>
            <div class="meta">${getBalanceLabel(balance)}</div>
          </div>
        </div>
        <div class="card-actions">
          <button data-action-item="view-friend" data-id="${friend.id}">View</button>
          <button data-action-item="edit-friend" data-id="${friend.id}">Edit</button>
          <button data-action-item="delete-friend" data-id="${friend.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderGroups() {
  const groups = getFilteredGroups();
  const list = document.getElementById("groupsList");

  if (!groups.length) {
    list.innerHTML = '<div class="empty-state">No groups yet. Create a circle for shared trips or dinners.</div>';
    return;
  }

  list.innerHTML = groups.map((group) => {
    const memberNames = group.members.map((id) => getPersonName(id)).join(", ");
    const totalExpenses = state.expenses.filter((expense) => expense.groupId === group.id).reduce((sum, expense) => sum + expense.amount, 0);
    return `
      <div class="info-card">
        <div>
          <strong>${escapeHtml(group.name)}</strong>
          <div class="meta">${escapeHtml(group.description || "No description")}</div>
          <div class="meta">Members: ${escapeHtml(memberNames || "No members")}</div>
          <div class="meta">Total Expenses: ${formatCurrency(totalExpenses)}</div>
        </div>
        <div class="card-actions">
          <button data-action-item="open-group" data-id="${group.id}">Open</button>
          <button data-action-item="edit-group" data-id="${group.id}">Edit</button>
          <button data-action-item="delete-group" data-id="${group.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderExpenses() {
  const expenses = getFilteredExpenses();
  const list = document.getElementById("expensesList");

  populateExpenseFilters();

  if (!expenses.length) {
    list.innerHTML = '<div class="empty-state">No expenses yet. Add your first shared bill to begin tracking.</div>';
    return;
  }

  list.innerHTML = expenses.map((expense) => {
    const participants = expense.participants || [];
    const participantSummary = participants.map((id) => getPersonName(id)).join(", ");
    const paidByName = getPersonName(expense.paidBy);
    const groupName = expense.groupId ? getGroupName(expense.groupId) : "No group";
    return `
      <div class="info-card">
        <div>
          <strong>${escapeHtml(expense.title)}</strong>
          <div class="meta">${formatCurrency(expense.amount)} • ${escapeHtml(expense.category)} • Paid by ${escapeHtml(paidByName)}</div>
          <div class="meta">Split: ${escapeHtml(participantSummary || "No participants")} • ${escapeHtml(groupName)}</div>
          <div class="meta">${escapeHtml(expense.notes || "No notes")}</div>
          <div class="meta">${formatDate(expense.date)}</div>
        </div>
        <div class="card-actions">
          <button data-action-item="edit-expense" data-id="${expense.id}">Edit</button>
          <button data-action-item="delete-expense" data-id="${expense.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderActivity() {
  const target = state.currentView === "activity" ? document.getElementById("activityList") : document.getElementById("recentActivity");
  const items = state.activities.slice(0, state.currentView === "activity" ? state.activities.length : 5);
  target.innerHTML = items.length
    ? items.map((activity) => `
      <div class="activity-item">
        <div>
          <strong>${escapeHtml(activity.text)}</strong>
          <small>${formatDate(activity.time)}</small>
        </div>
        <span>•</span>
      </div>
    `).join("")
    : '<div class="empty-state">No activity captured yet.</div>';
}

function handleLoginSubmit(event) {
  event.preventDefault();
  const name = document.getElementById("nameInput").value.trim();
  if (!name) return;
  state.userName = name;
  addActivity(`Welcome, ${name}`);
  saveState();
  showApp();
  showView("dashboard");
  render();
}

function openFriendModal(friendId = null) {
  const friend = state.friends.find((item) => item.id === friendId) || null;
  const title = friend ? "Edit Friend" : "Add Friend";
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML = `
    <form id="friendForm" class="modal-body" data-friend-id="${friend?.id || ""}">
      <div class="form-grid">
        <label class="full">
          <span>Name</span>
          <input name="name" value="${escapeAttr(friend?.name || "")}" required />
        </label>
        <label>
          <span>Phone</span>
          <input name="phone" value="${escapeAttr(friend?.phone || "")}" />
        </label>
        <label>
          <span>Email</span>
          <input name="email" type="email" value="${escapeAttr(friend?.email || "")}" />
        </label>
        <label>
          <span>Avatar</span>
          <input name="avatar" type="text" placeholder="Optional initial or emoji" value="${escapeAttr(friend?.avatar || "")}" />
        </label>
      </div>
      <div class="modal-actions">
        <button type="button" class="ghost-btn" data-close-modal>Cancel</button>
        <button type="submit" class="primary-btn">Save</button>
      </div>
    </form>
  `;
  document.getElementById("modalLayer").classList.remove("hidden");
}

function handleFriendSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const name = form.name.value.trim();
  if (!name) return;

  const friendId = form.dataset.friendId || null;
  const payload = {
    id: friendId || generateId("friend"),
    name,
    phone: form.phone.value.trim(),
    email: form.email.value.trim(),
    avatar: form.avatar.value.trim() || name.charAt(0).toUpperCase(),
  };

  if (friendId) {
    state.friends = state.friends.map((friend) => (friend.id === friendId ? payload : friend));
    addActivity(`Updated friend ${name}`);
  } else {
    state.friends.push(payload);
    addActivity(`Friend added: ${name}`);
  }

  saveState();
  closeModal();
  renderCurrentView();
}

function openGroupModal(groupId = null) {
  const group = state.groups.find((item) => item.id === groupId) || null;
  const groupMembers = group?.members || [];
  const friendOptions = state.friends.map((friend) => `
      <label>
        <input type="checkbox" name="members" value="${friend.id}" ${groupMembers.includes(friend.id) ? "checked" : ""} />
        ${escapeHtml(friend.name)}
      </label>
    `).join("");

  document.getElementById("modalTitle").textContent = group ? "Edit Group" : "Create Group";
  document.getElementById("modalBody").innerHTML = `
    <form id="groupForm" class="modal-body" data-group-id="${group?.id || ""}">
      <div class="form-grid">
        <label class="full">
          <span>Group Name</span>
          <input name="name" value="${escapeAttr(group?.name || "")}" required />
        </label>
        <label class="full">
          <span>Description</span>
          <textarea name="description" rows="3">${escapeHtml(group?.description || "")}</textarea>
        </label>
        <label class="full">
          <span>Members</span>
          <div class="checkbox-list">${friendOptions || '<div class="empty-state">Add friends first to build a group.</div>'}</div>
        </label>
      </div>
      <div class="modal-actions">
        <button type="button" class="ghost-btn" data-close-modal>Cancel</button>
        <button type="submit" class="primary-btn">Save</button>
      </div>
    </form>
  `;
  document.getElementById("modalLayer").classList.remove("hidden");
}

function handleGroupSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const name = form.name.value.trim();
  if (!name) return;

  const members = Array.from(form.querySelectorAll("input[name='members']:checked")).map((input) => input.value);
  const groupId = form.dataset.groupId || null;
  const payload = {
    id: groupId || generateId("group"),
    name,
    description: form.description.value.trim(),
    members,
  };

  if (groupId) {
    state.groups = state.groups.map((group) => (group.id === groupId ? payload : group));
    addActivity(`Updated group ${name}`);
  } else {
    state.groups.push(payload);
    addActivity(`Group created: ${name}`);
  }

  saveState();
  closeModal();
  renderCurrentView();
}

function openExpenseModal(expenseId = null) {
  const expense = state.expenses.find((item) => item.id === expenseId) || null;
  const friendOptions = state.friends.map((friend) => `
      <label>
        <input type="checkbox" name="participants" value="${friend.id}" ${expense?.participants?.includes(friend.id) ? "checked" : ""} />
        ${escapeHtml(friend.name)}
      </label>
    `).join("");

  const groupOptions = state.groups.map((group) => `<option value="${group.id}" ${expense?.groupId === group.id ? "selected" : ""}>${escapeHtml(group.name)}</option>`).join("");
  const paidByOptions = [
    `<option value="you" ${expense?.paidBy === "you" ? "selected" : ""}>You</option>`,
    ...state.friends.map((friend) => `<option value="${friend.id}" ${expense?.paidBy === friend.id ? "selected" : ""}>${escapeHtml(friend.name)}</option>`),
  ].join("");

  document.getElementById("modalTitle").textContent = expense ? "Edit Expense" : "Add Expense";
  document.getElementById("modalBody").innerHTML = `
    <form id="expenseForm" class="modal-body" data-expense-id="${expense?.id || ""}">
      <div class="form-grid">
        <label>
          <span>Title</span>
          <input name="title" value="${escapeAttr(expense?.title || "")}" required />
        </label>
        <label>
          <span>Amount</span>
          <input name="amount" type="number" inputmode="decimal" autocomplete="off" min="1" step="0.01" value="${expense?.amount || ""}" required />
        </label>
        <label>
          <span>Category</span>
          <select name="category">
            <option value="Food" ${expense?.category === "Food" ? "selected" : ""}>🍕 Food</option>
            <option value="Fuel" ${expense?.category === "Fuel" ? "selected" : ""}>⛽ Fuel</option>
            <option value="Hotel" ${expense?.category === "Hotel" ? "selected" : ""}>🏨 Hotel</option>
            <option value="Movie" ${expense?.category === "Movie" ? "selected" : ""}>🎬 Movie</option>
            <option value="Shopping" ${expense?.category === "Shopping" ? "selected" : ""}>🛒 Shopping</option>
            <option value="Travel" ${expense?.category === "Travel" ? "selected" : ""}>✈ Travel</option>
            <option value="Other" ${expense?.category === "Other" ? "selected" : ""}>📦 Other</option>
          </select>
        </label>
        <label>
          <span>Paid By</span>
          <select name="paidBy">${paidByOptions}</select>
        </label>
        <label>
          <span>Date</span>
          <input name="date" type="date" value="${expense?.date || new Date().toISOString().slice(0, 10)}" required />
        </label>
        <label>
          <span>Group</span>
          <select name="groupId">
            <option value="">No Group</option>
            ${groupOptions}
          </select>
        </label>
        <label class="full">
          <span>Split Between</span>
          <div class="checkbox-list">
            <label><input type="checkbox" name="participants" value="you" ${expense?.participants?.includes("you") ? "checked" : ""} /> You</label>
            ${friendOptions || '<div class="empty-state">Add friends first to split an expense.</div>'}
          </div>
        </label>
        <label class="full">
          <span>Split Method</span>
          <div class="split-option-row">
            <label><input type="radio" name="splitType" value="equal" ${expense?.splitType === "equal" || !expense ? "checked" : ""} /> Equal</label>
            <label><input type="radio" name="splitType" value="percentage" ${expense?.splitType === "percentage" ? "checked" : ""} /> Percentage</label>
            <label><input type="radio" name="splitType" value="exact" ${expense?.splitType === "exact" ? "checked" : ""} /> Exact Amount</label>
            <label><input type="radio" name="splitType" value="custom" ${expense?.splitType === "custom" ? "checked" : ""} /> Custom Entry</label>
          </div>
        </label>
        <div id="splitInputs" class="full"></div>
        <label class="full">
          <span>Notes</span>
          <textarea name="notes" rows="3">${escapeHtml(expense?.notes || "")}</textarea>
        </label>
      </div>
      <div class="modal-actions">
        <button type="button" class="ghost-btn" data-close-modal>Cancel</button>
        <button type="submit" class="primary-btn">Save</button>
      </div>
    </form>
  `;
  renderSplitInputs(document.getElementById("expenseForm"));
  document.getElementById("modalLayer").classList.remove("hidden");
}

function renderSplitInputs(form) {
  const container = form.querySelector("#splitInputs");
  const participants = Array.from(form.querySelectorAll("input[name='participants']:checked")).map((input) => input.value);
  const splitType = form.querySelector("input[name='splitType']:checked")?.value || "equal";
  const amount = Number(form.amount.value || 0);
  const expenseId = form.dataset.expenseId;
  const expense = state.expenses.find((item) => item.id === expenseId) || null;

  if (!participants.length) {
    container.innerHTML = '<div class="empty-state">Select at least one participant to split the expense.</div>';
    return;
  }

  if (splitType === "equal") {
    const share = amount / participants.length;
    container.innerHTML = participants.map((id) => `
      <div class="split-row">
        <span>${escapeHtml(getPersonName(id))}</span>
        <strong>${formatCurrency(share)}</strong>
      </div>
    `).join("");
    return;
  }

  if (splitType === "custom") {
    container.innerHTML = `
      <div class="split-note">
        <strong>Custom entry is locked</strong>
        <span>Manual split amounts are disabled in this view.</span>
      </div>
    `;
    return;
  }

  if (splitType === "percentage") {
    const existingValues = expense?.splitValues || {};
    container.innerHTML = participants.map((id) => `
      <label>
        <span>${escapeHtml(getPersonName(id))}</span>
        <input type="number" min="0" max="100" step="1" name="splitPercentage_${id}" value="${existingValues[id] || ""}" />
      </label>
    `).join("");
    return;
  }

  const existingValues = expense?.splitValues || {};
  container.innerHTML = participants.map((id) => `
    <label>
      <span>${escapeHtml(getPersonName(id))}</span>
      <input type="number" min="0" step="0.01" name="splitExact_${id}" value="${existingValues[id] || ""}" />
    </label>
  `).join("");
}

function handleExpenseSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const title = form.title.value.trim();
  const amount = Number(form.amount.value);
  const participants = Array.from(form.querySelectorAll("input[name='participants']:checked")).map((input) => input.value);
  const splitType = form.querySelector("input[name='splitType']:checked")?.value || "equal";
  if (!title || !amount || !participants.length) return;

  let splitValues = {};
  let error = "";

  if (splitType === "percentage") {
    const values = participants.map((id) => Number(form.querySelector(`[name='splitPercentage_${id}']`)?.value || 0));
    const total = values.reduce((sum, value) => sum + value, 0);
    if (Math.abs(total - 100) > 0.001) {
      error = "Percentages must add up to 100.";
    } else {
      participants.forEach((id, index) => {
        splitValues[id] = values[index];
      });
    }
  }

  if (splitType === "exact") {
    const values = participants.map((id) => Number(form.querySelector(`[name='splitExact_${id}']`)?.value || 0));
    const total = values.reduce((sum, value) => sum + value, 0);
    if (Math.abs(total - amount) > 0.001) {
      error = "Exact amounts must add up to the expense amount.";
    } else {
      participants.forEach((id, index) => {
        splitValues[id] = values[index];
      });
    }
  }

  const errorBox = form.querySelector(".error-text");
  if (errorBox) errorBox.remove();
  if (error) {
    const container = document.createElement("div");
    container.className = "error-text";
    container.textContent = error;
    form.querySelector("#splitInputs").appendChild(container);
    return;
  }

  const expenseId = form.dataset.expenseId || null;
  const payload = {
    id: expenseId || generateId("expense"),
    title,
    amount,
    category: form.category.value,
    paidBy: form.paidBy.value,
    participants,
    splitType,
    splitValues,
    date: form.date.value,
    groupId: form.groupId.value || "",
    notes: form.notes.value.trim(),
  };

  if (expenseId) {
    state.expenses = state.expenses.map((expense) => (expense.id === expenseId ? payload : expense));
    addActivity(`Updated expense ${title}`);
  } else {
    state.expenses.push(payload);
    addActivity(`Expense added: ${title}`);
  }

  saveState();
  closeModal();
  renderCurrentView();
}

function deleteFriend(friendId) {
  if (!window.confirm("Are you sure?")) return;
  const friend = state.friends.find((item) => item.id === friendId);
  state.friends = state.friends.filter((item) => item.id !== friendId);
  state.groups = state.groups.map((group) => ({ ...group, members: group.members.filter((memberId) => memberId !== friendId) }));
  state.expenses = state.expenses.filter((expense) => !expense.participants.includes(friendId));
  addActivity(`Friend deleted: ${friend?.name || "friend"}`);
  saveState();
  renderCurrentView();
}

function deleteGroup(groupId) {
  if (!window.confirm("Are you sure?")) return;
  const group = state.groups.find((item) => item.id === groupId);
  state.groups = state.groups.filter((item) => item.id !== groupId);
  addActivity(`Group deleted: ${group?.name || "group"}`);
  saveState();
  renderCurrentView();
}

function deleteExpense(expenseId) {
  if (!window.confirm("Are you sure?")) return;
  const expense = state.expenses.find((item) => item.id === expenseId);
  state.expenses = state.expenses.filter((item) => item.id !== expenseId);
  addActivity(`Expense deleted: ${expense?.title || "expense"}`);
  saveState();
  renderCurrentView();
}

function openFriendDetail(friendId) {
  const friend = state.friends.find((item) => item.id === friendId);
  const balance = getFriendBalance(friendId);
  document.getElementById("modalTitle").textContent = friend?.name || "Friend";
  document.getElementById("modalBody").innerHTML = `
    <div class="modal-body">
      <p><strong>Balance:</strong> ${getBalanceLabel(balance)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(friend?.phone || "Not provided")}</p>
      <p><strong>Email:</strong> ${escapeHtml(friend?.email || "Not provided")}</p>
      <div class="modal-actions">
        <button type="button" class="ghost-btn" data-close-modal>Close</button>
      </div>
    </div>
  `;
  document.getElementById("modalLayer").classList.remove("hidden");
}

function openGroupDetail(groupId) {
  const group = state.groups.find((item) => item.id === groupId);
  const members = (group?.members || []).map((memberId) => getPersonName(memberId)).join(", ");
  document.getElementById("modalTitle").textContent = group?.name || "Group";
  document.getElementById("modalBody").innerHTML = `
    <div class="modal-body">
      <p><strong>Description:</strong> ${escapeHtml(group?.description || "No description")}</p>
      <p><strong>Members:</strong> ${escapeHtml(members || "No members")}</p>
      <div class="modal-actions">
        <button type="button" class="ghost-btn" data-close-modal>Close</button>
      </div>
    </div>
  `;
  document.getElementById("modalLayer").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modalLayer").classList.add("hidden");
  document.getElementById("modalBody").innerHTML = "";
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  saveState();
  applyTheme();
}

function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  const button = document.getElementById("themeToggle");
  if (button) {
    button.textContent = state.theme === "dark" ? "🌙 Dark" : "☀️ Light";
  }
}

function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  const isOpen = sidebar.classList.toggle("mobile-open");
  backdrop.classList.toggle("hidden", !isOpen);
  document.body.style.overflow = isOpen ? "hidden" : "";
}

function closeSidebar() {
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  sidebar.classList.remove("mobile-open");
  backdrop.classList.add("hidden");
  document.body.style.overflow = "";
}

function handleViewportChange() {
  if (window.innerWidth > 860) {
    closeSidebar();
  }
}

function sortFriends() {
  state.friends = [...state.friends].sort((a, b) => a.name.localeCompare(b.name));
  saveState();
  renderFriends();
}

function resetFilters() {
  document.getElementById("filterDate").value = "";
  document.getElementById("filterFriend").value = "";
  document.getElementById("filterGroup").value = "";
  document.getElementById("filterCategory").value = "";
  renderExpenses();
}

function populateExpenseFilters() {
  const friendSelect = document.getElementById("filterFriend");
  const groupSelect = document.getElementById("filterGroup");
  const friendOptions = ["<option value=\"\">All</option>", ...state.friends.map((friend) => `<option value="${friend.id}">${escapeHtml(friend.name)}</option>`)] .join("");
  const groupOptions = ["<option value=\"\">All</option>", ...state.groups.map((group) => `<option value="${group.id}">${escapeHtml(group.name)}</option>`)] .join("");
  friendSelect.innerHTML = friendOptions;
  groupSelect.innerHTML = groupOptions;
  friendSelect.value = state.expenseFilterFriend || "";
  groupSelect.value = state.expenseFilterGroup || "";
}

function getFilteredFriends() {
  const term = state.searchTerm.toLowerCase();
  return state.friends.filter((friend) => {
    const haystack = `${friend.name} ${friend.phone} ${friend.email}`.toLowerCase();
    return haystack.includes(term);
  });
}

function getFilteredGroups() {
  const term = state.searchTerm.toLowerCase();
  return state.groups.filter((group) => {
    const haystack = `${group.name} ${group.description}`.toLowerCase();
    return haystack.includes(term);
  });
}

function getFilteredExpenses() {
  const term = state.searchTerm.toLowerCase();
  const date = document.getElementById("filterDate")?.value || "";
  const friend = document.getElementById("filterFriend")?.value || "";
  const group = document.getElementById("filterGroup")?.value || "";
  const category = document.getElementById("filterCategory")?.value || "";

  return [...state.expenses].filter((expense) => {
    const matchesSearch = `${expense.title} ${expense.notes}`.toLowerCase().includes(term);
    const matchesDate = !date || expense.date === date;
    const matchesFriend = !friend || expense.paidBy === friend || expense.participants.includes(friend);
    const matchesGroup = !group || expense.groupId === group;
    const matchesCategory = !category || expense.category === category;
    return matchesSearch && matchesDate && matchesFriend && matchesGroup && matchesCategory;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

function getDashboardSummary() {
  const totalExpenses = state.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalPaid = state.expenses.filter((expense) => expense.paidBy === "you").reduce((sum, expense) => sum + expense.amount, 0);
  const totalOwed = getBalances().filter((balance) => balance.amount < 0).reduce((sum, balance) => sum + Math.abs(balance.amount), 0);
  return { totalExpenses, totalPaid, totalOwed };
}

function getBalances() {
  const balances = { you: 0 };
  state.friends.forEach((friend) => {
    balances[friend.id] = 0;
  });

  state.expenses.forEach((expense) => {
    balances[expense.paidBy] = (balances[expense.paidBy] || 0) + expense.amount;
    for (const participantId of expense.participants || []) {
      balances[participantId] = (balances[participantId] || 0) - getExpenseShare(expense, participantId);
    }
  });

  return Object.entries(balances).map(([id, amount]) => ({ id, amount }));
}

function getFriendBalance(friendId) {
  const balances = getBalances();
  const found = balances.find((balance) => balance.id === friendId);
  return found ? found.amount : 0;
}

function getExpenseShare(expense, participantId) {
  if (!expense.participants || !expense.participants.includes(participantId)) return 0;
  if (expense.splitType === "equal") {
    return expense.amount / expense.participants.length;
  }
  if (expense.splitType === "percentage") {
    return (expense.amount * (expense.splitValues?.[participantId] || 0)) / 100;
  }
  return expense.splitValues?.[participantId] || 0;
}

function getOverallBalanceText() {
  const balances = getBalances();
  const userBalance = balances.find((balance) => balance.id === "you")?.amount || 0;
  if (userBalance > 0) return `You are owed ${formatCurrency(userBalance)}`;
  if (userBalance < 0) return `You owe ${formatCurrency(Math.abs(userBalance))}`;
  return "All settled up";
}

function getBalanceLabel(balance) {
  if (balance > 0) return `👈 ${getPersonName("you")} is owed ${formatCurrency(balance)}`;
  if (balance < 0) return `👉 You owe ${formatCurrency(Math.abs(balance))}`;
  return "✅ Settled up";
}

function getPersonName(id) {
  if (id === "you") return "You";
  return state.friends.find((friend) => friend.id === id)?.name || "Unknown";
}

function getGroupName(groupId) {
  return state.groups.find((group) => group.id === groupId)?.name || "";
}

function addActivity(text) {
  state.activities.unshift({ id: generateId("activity"), text, time: new Date().toISOString() });
  state.activities = state.activities.slice(0, 25);
  saveState();
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(value) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("`", "&#96;");
}

function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function getPageTitle() {
  const map = {
    dashboard: "Dashboard",
    friends: "Friends",
    groups: "Groups",
    expenses: "Expenses",
    activity: "Activity",
    login: "Login",
  };
  return map[state.currentView || "dashboard"] || "Dashboard";
}

function getPageSubtitle() {
  const map = {
    dashboard: "Smart split tracking for your circle",
    friends: "Manage your people and balances",
    groups: "Create circles for trips, dinners, or shared plans",
    expenses: "Log every bill and see who owes what",
    activity: "A live history of everything that happened",
    login: "Get started in seconds",
  };
  return map[state.currentView || "dashboard"] || "Smart split tracking for your circle";
}

function handleDocumentClick(event) {
  if (event.target.matches("[data-close-modal]")) closeModal();
}

document.addEventListener("click", handleDocumentClick);

document.addEventListener("DOMContentLoaded", init);

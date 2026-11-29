(() => {
  'use strict';

  const STORAGE_KEY = 'todo-app-items-v1';
  const MAX_LENGTH = 200;

  const todoForm = document.getElementById('todoForm');
  const todoInput = document.getElementById('todoInput');
  const inputError = document.getElementById('inputError');
  const charCount = document.getElementById('charCount');
  const progressText = document.getElementById('progressText');
  const progressBar = document.getElementById('progressBar');
  const progressBarContainer = document.getElementById('progressBarContainer');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const countAll = document.getElementById('countAll');
  const countActive = document.getElementById('countActive');
  const countCompleted = document.getElementById('countCompleted');
  const clearCompletedBtn = document.getElementById('clearCompletedBtn');
  const todoList = document.getElementById('todoList');
  const emptyState = document.getElementById('emptyState');
  const emptyIcon = document.getElementById('emptyIcon');
  const emptyMessage = document.getElementById('emptyMessage');

  let todos = loadTodos();
  let currentFilter = 'all';

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function loadTodos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item) =>
            item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.text === 'string' &&
            typeof item.completed === 'boolean'
        )
        .map((item) => ({
          id: item.id,
          text: item.text.trim().slice(0, MAX_LENGTH),
          completed: item.completed,
          createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
        }))
        .filter((item) => item.text.length > 0);
    } catch {
      return [];
    }
  }

  function saveTodos() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // Ignore storage quota or private browsing errors gracefully
    }
  }

  function showError(message) {
    inputError.textContent = message;
    inputError.classList.remove('d-none');
    todoInput.classList.add('is-invalid');
  }

  function clearError() {
    inputError.textContent = '';
    inputError.classList.add('d-none');
    todoInput.classList.remove('is-invalid');
  }

  function updateCharCount() {
    const len = todoInput.value.length;
    charCount.textContent = `${len} / ${MAX_LENGTH}`;
  }

  function getFilteredTodos() {
    if (currentFilter === 'active') {
      return todos.filter((todo) => !todo.completed);
    }
    if (currentFilter === 'completed') {
      return todos.filter((todo) => todo.completed);
    }
    return todos;
  }

  function updateProgress() {
    const total = todos.length;
    const completed = todos.filter((todo) => todo.completed).length;
    const active = total - completed;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    progressText.textContent = `${completed} / ${total} 완료 (${percent}%)`;
    progressBar.style.width = `${percent}%`;
    progressBarContainer.setAttribute('aria-valuenow', String(percent));

    countAll.textContent = String(total);
    countActive.textContent = String(active);
    countCompleted.textContent = String(completed);

    clearCompletedBtn.disabled = completed === 0;
  }

  function updateFilterButtons() {
    filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === currentFilter;
      btn.setAttribute('aria-pressed', String(isActive));
      btn.classList.toggle('btn-primary', isActive);
      btn.classList.toggle('btn-outline-secondary', !isActive);

      const badge = btn.querySelector('.badge');
      if (badge) {
        badge.classList.toggle('text-bg-light', isActive);
        badge.classList.toggle('text-bg-secondary', !isActive);
      }
    });
  }

  function renderEmptyState(filtered) {
    if (filtered.length > 0) {
      emptyState.classList.add('d-none');
      return;
    }

    emptyState.classList.remove('d-none');
    if (todos.length === 0) {
      emptyIcon.className = 'bi bi-clipboard-check fs-1 d-block mb-2 text-secondary opacity-50';
      emptyMessage.textContent =
        '아직 등록된 할 일이 없습니다. 위 입력창에서 첫 번째 할 일을 추가해보세요.';
    } else if (currentFilter === 'active') {
      emptyIcon.className = 'bi bi-emoji-smile fs-1 d-block mb-2 text-success opacity-75';
      emptyMessage.textContent =
        '진행 중인 할 일이 없습니다. 모든 할 일을 완료했거나 새 할 일을 추가해보세요.';
    } else {
      emptyIcon.className = 'bi bi-hourglass-split fs-1 d-block mb-2 text-secondary opacity-50';
      emptyMessage.textContent = '아직 완료한 할 일이 없습니다.';
    }
  }

  function createTodoElement(todo) {
    const li = document.createElement('li');
    li.className = `list-group-item todo-item d-flex align-items-center gap-2 px-2 py-2 px-sm-3 ${
      todo.completed ? 'is-completed' : ''
    }`;
    li.dataset.id = todo.id;

    const checkWrapper = document.createElement('label');
    checkWrapper.className = 'todo-check-wrapper';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'form-check-input todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `${todo.text} 완료 여부 전환`);
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    checkWrapper.appendChild(checkbox);

    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text flex-grow-1';
    textSpan.textContent = todo.text;
    textSpan.addEventListener('click', () => toggleTodo(todo.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-outline-danger btn-sm todo-delete-btn border-0';
    deleteBtn.setAttribute('aria-label', `${todo.text} 삭제`);
    deleteBtn.innerHTML = '<i class="bi bi-x-lg" aria-hidden="true"></i>';
    deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.append(checkWrapper, textSpan, deleteBtn);
    return li;
  }

  function render() {
    updateProgress();
    updateFilterButtons();

    const filtered = getFilteredTodos();
    todoList.replaceChildren(...filtered.map(createTodoElement));
    renderEmptyState(filtered);
  }

  function addTodo(rawText) {
    const trimmed = rawText.trim().slice(0, MAX_LENGTH);
    if (!trimmed) {
      todoInput.value = '';
      updateCharCount();
      showError('할 일 내용을 입력해주세요.');
      todoInput.focus();
      return;
    }

    clearError();
    todos.unshift({
      id: generateId(),
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString()
    });
    saveTodos();
    todoInput.value = '';
    updateCharCount();
    todoInput.focus();
    render();
  }

  function toggleTodo(id) {
    todos = todos.map((todo) =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    saveTodos();
    render();
  }

  function deleteTodo(id) {
    todos = todos.filter((todo) => todo.id !== id);
    saveTodos();
    render();
  }

  function clearCompleted() {
    todos = todos.filter((todo) => !todo.completed);
    saveTodos();
    render();
  }

  todoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTodo(todoInput.value);
  });

  todoInput.addEventListener('input', () => {
    if (todoInput.value.trim().length > 0) {
      clearError();
    }
    updateCharCount();
  });

  todoInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      clearError();
    }
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter || 'all';
      render();
    });
  });

  clearCompletedBtn.addEventListener('click', clearCompleted);

  updateCharCount();
  render();
})();

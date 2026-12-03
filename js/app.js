(function (global) {
  'use strict';

  const Storage = global.TodoStorage;
  const ShaderBg = global.TodoShaderBg;

  const elements = {
    themeToggle: document.getElementById('theme-toggle'),
    progressSummary: document.getElementById('progress-summary'),
    todoForm: document.getElementById('todo-form'),
    todoInput: document.getElementById('todo-input'),
    formFeedback: document.getElementById('form-feedback'),
    filterGroup: document.getElementById('filter-group'),
    filterIndicator: document.getElementById('filter-indicator'),
    clearCompletedBtn: document.getElementById('clear-completed-btn'),
    listContainer: document.getElementById('list-container'),
    todoList: document.getElementById('todo-list'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptySubtitle: document.getElementById('empty-subtitle')
  };

  const motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let morphTimeoutId = null;
  let morphTransitionHandler = null;

  function prefersReducedMotion() {
    return Boolean(motionQuery && motionQuery.matches);
  }

  function getInitialTheme() {
    const saved = Storage.loadTheme();
    if (saved) {
      return saved;
    }
    const prefersDark =
      global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  const state = {
    tasks: Storage.loadTasks(),
    filter: 'all',
    theme: getInitialTheme(),
    editingTaskId: null,
    lastAddedTaskId: null
  };

  function generateId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  }

  function applyTheme(theme, persist) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);

    const isDark = state.theme === 'dark';
    elements.themeToggle.setAttribute('aria-pressed', String(isDark));
    elements.themeToggle.setAttribute(
      'aria-label',
      isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'
    );

    if (ShaderBg && typeof ShaderBg.setTheme === 'function') {
      ShaderBg.setTheme(state.theme);
    }

    if (persist) {
      Storage.saveTheme(state.theme);
    }
  }

  function setFeedback(message, isError) {
    elements.formFeedback.textContent = message;
    elements.formFeedback.classList.toggle('is-info', !isError);
    elements.todoInput.classList.toggle('is-invalid', Boolean(isError));
  }

  function getFilteredTasks() {
    if (state.filter === 'active') {
      return state.tasks.filter(function (task) {
        return !task.completed;
      });
    }
    if (state.filter === 'completed') {
      return state.tasks.filter(function (task) {
        return task.completed;
      });
    }
    return state.tasks;
  }

  function createSvgIcon(paths) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    paths.forEach(function (d) {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    });

    return svg;
  }

  function createEditIcon() {
    return createSvgIcon([
      'M12 20h9',
      'M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z'
    ]);
  }

  function createDeleteIcon() {
    return createSvgIcon([
      'M3 6h18',
      'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6',
      'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2'
    ]);
  }

  function createSaveIcon() {
    return createSvgIcon(['M20 6 9 17l-5-5']);
  }

  function createCancelIcon() {
    return createSvgIcon([
      'M18 6 6 18',
      'm6 6 12 12'
    ]);
  }

  function populateViewMode(li, task) {
    li.textContent = '';
    li.dataset.editing = 'false';
    li.classList.remove('is-editing');
    li.classList.toggle('is-completed', task.completed);

    const label = document.createElement('label');
    label.className = 'todo-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = task.completed;
    checkbox.dataset.action = 'toggle';
    checkbox.setAttribute('aria-label', 'Отметить задачу "' + task.text + '" как выполненную');

    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text';
    textSpan.textContent = task.text;

    label.appendChild(checkbox);
    label.appendChild(textSpan);

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'action-btn edit-btn';
    editBtn.dataset.action = 'edit';
    editBtn.setAttribute('aria-label', 'Изменить задачу "' + task.text + '"');
    editBtn.title = 'Изменить';
    editBtn.appendChild(createEditIcon());

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'action-btn delete-btn';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.setAttribute('aria-label', 'Удалить задачу "' + task.text + '"');
    deleteBtn.title = 'Удалить';
    deleteBtn.appendChild(createDeleteIcon());

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(label);
    li.appendChild(actions);
  }

  function populateEditMode(li, task) {
    li.textContent = '';
    li.dataset.editing = 'true';
    li.classList.add('is-editing');
    li.classList.toggle('is-completed', task.completed);

    const form = document.createElement('form');
    form.className = 'todo-edit-form';
    form.noValidate = true;

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-edit-input';
    input.value = task.text;
    input.maxLength = 200;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Новый текст задачи');

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.className = 'action-btn save-btn';
    saveBtn.setAttribute('aria-label', 'Сохранить изменения');
    saveBtn.title = 'Сохранить (Enter)';
    saveBtn.appendChild(createSaveIcon());

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'action-btn cancel-btn';
    cancelBtn.dataset.action = 'cancel-edit';
    cancelBtn.setAttribute('aria-label', 'Отменить редактирование');
    cancelBtn.title = 'Отмена (Esc)';
    cancelBtn.appendChild(createCancelIcon());

    actions.appendChild(saveBtn);
    actions.appendChild(cancelBtn);

    form.appendChild(input);
    form.appendChild(actions);
    li.appendChild(form);
  }

  function syncTaskElement(li, task) {
    const shouldEdit = state.editingTaskId === task.id;
    const isCurrentlyEditing = li.dataset.editing === 'true';

    if (shouldEdit && !isCurrentlyEditing) {
      populateEditMode(li, task);
      return;
    }

    if (!shouldEdit && isCurrentlyEditing) {
      populateViewMode(li, task);
      return;
    }

    li.classList.toggle('is-completed', task.completed);

    if (!shouldEdit) {
      const checkbox = li.querySelector('.todo-checkbox');
      const textSpan = li.querySelector('.todo-text');
      const editBtn = li.querySelector('.edit-btn');
      const deleteBtn = li.querySelector('.delete-btn');

      if (checkbox && checkbox.checked !== task.completed) {
        checkbox.checked = task.completed;
      }
      if (checkbox) {
        checkbox.setAttribute('aria-label', 'Отметить задачу "' + task.text + '" как выполненную');
      }
      if (textSpan && textSpan.textContent !== task.text) {
        textSpan.textContent = task.text;
      }
      if (editBtn) {
        editBtn.setAttribute('aria-label', 'Изменить задачу "' + task.text + '"');
      }
      if (deleteBtn) {
        deleteBtn.setAttribute('aria-label', 'Удалить задачу "' + task.text + '"');
      }
    }
  }

  function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'todo-item';
    li.dataset.id = task.id;

    if (state.editingTaskId === task.id) {
      populateEditMode(li, task);
    } else {
      populateViewMode(li, task);
    }

    return li;
  }

  function updateFilterIndicator() {
    if (!elements.filterIndicator || !elements.filterGroup) {
      return;
    }
    const activeBtn = elements.filterGroup.querySelector('.filter-btn.is-active');
    if (!activeBtn) {
      return;
    }

    elements.filterIndicator.style.width = activeBtn.offsetWidth + 'px';
    elements.filterIndicator.style.height = activeBtn.offsetHeight + 'px';
    elements.filterIndicator.style.transform =
      'translate3d(' + activeBtn.offsetLeft + 'px, ' + activeBtn.offsetTop + 'px, 0)';
    elements.filterGroup.classList.add('has-indicator');
  }

  function updateCountersAndToolbar() {
    const totalCount = state.tasks.length;
    const completedCount = state.tasks.filter(function (t) {
      return t.completed;
    }).length;
    const activeCount = totalCount - completedCount;

    elements.progressSummary.textContent =
      'Выполнено: ' + completedCount + ' из ' + totalCount;

    const countMap = {
      all: totalCount,
      active: activeCount,
      completed: completedCount
    };

    const filterButtons = elements.filterGroup.querySelectorAll('.filter-btn');
    filterButtons.forEach(function (btn) {
      const filterKey = btn.dataset.filter;
      const isActive = filterKey === state.filter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));

      const badge = btn.querySelector('.filter-count');
      if (badge && Object.prototype.hasOwnProperty.call(countMap, filterKey)) {
        badge.textContent = String(countMap[filterKey]);
      }
    });

    elements.clearCompletedBtn.hidden = completedCount === 0;
    updateFilterIndicator();
  }

  function updateEmptyState(visibleTasks) {
    if (visibleTasks.length > 0) {
      elements.emptyState.hidden = true;
      return;
    }

    elements.emptyState.hidden = false;

    if (state.tasks.length === 0) {
      elements.emptyTitle.textContent = 'Список задач пока пуст';
      elements.emptySubtitle.textContent =
        'Добавьте первую задачу выше — она сохранится автоматически.';
      return;
    }

    if (state.filter === 'active') {
      elements.emptyTitle.textContent = 'Нет активных задач';
      elements.emptySubtitle.textContent = 'Отличная работа — все текущие задачи выполнены!';
      return;
    }

    if (state.filter === 'completed') {
      elements.emptyTitle.textContent = 'Нет выполненных задач';
      elements.emptySubtitle.textContent = 'Отметьте любую задачу галочкой, чтобы она появилась здесь.';
    }
  }

  function reconcileList(visibleTasks) {
    const existingById = new Map();
    Array.from(elements.todoList.children).forEach(function (node) {
      if (node.dataset && node.dataset.id) {
        existingById.set(node.dataset.id, node);
      }
    });

    visibleTasks.forEach(function (task, index) {
      let li = existingById.get(task.id);
      if (li) {
        existingById.delete(task.id);
        syncTaskElement(li, task);
      } else {
        li = createTaskElement(task);
        if (task.id === state.lastAddedTaskId) {
          li.classList.add('is-entering');
          li.addEventListener(
            'animationend',
            function () {
              li.classList.remove('is-entering');
            },
            { once: true }
          );
        }
      }

      const currentAtIndex = elements.todoList.children[index];
      if (currentAtIndex !== li) {
        elements.todoList.insertBefore(li, currentAtIndex || null);
      }
    });

    existingById.forEach(function (staleNode) {
      staleNode.remove();
    });

    state.lastAddedTaskId = null;
  }

  function render() {
    updateCountersAndToolbar();
    const visibleTasks = getFilteredTasks();
    reconcileList(visibleTasks);
    updateEmptyState(visibleTasks);
  }

  function clearListMorph() {
    if (morphTimeoutId !== null) {
      global.clearTimeout(morphTimeoutId);
      morphTimeoutId = null;
    }
    if (morphTransitionHandler && elements.listContainer) {
      elements.listContainer.removeEventListener('transitionend', morphTransitionHandler);
      morphTransitionHandler = null;
    }
    if (elements.listContainer) {
      elements.listContainer.classList.remove('is-morphing');
      elements.listContainer.style.height = '';
      elements.listContainer.style.overflow = '';
    }
  }

  function runWithHeightMorph(updateFn, animateContent) {
    const container = elements.listContainer;
    if (!container || prefersReducedMotion()) {
      updateFn();
      return;
    }

    const startHeight = container.getBoundingClientRect().height;
    clearListMorph();

    updateFn();

    const endHeight = container.getBoundingClientRect().height;

    if (animateContent) {
      container.classList.remove('is-tab-entering');
      void container.offsetWidth;
      container.classList.add('is-tab-entering');
      container.addEventListener(
        'animationend',
        function () {
          container.classList.remove('is-tab-entering');
        },
        { once: true }
      );
    }

    if (Math.abs(endHeight - startHeight) > 0.5) {
      container.style.overflow = 'hidden';
      container.style.height = startHeight + 'px';
      void container.offsetHeight;

      container.classList.add('is-morphing');
      container.style.height = endHeight + 'px';

      morphTransitionHandler = function (event) {
        if (event.target === container && event.propertyName === 'height') {
          clearListMorph();
        }
      };
      container.addEventListener('transitionend', morphTransitionHandler);

      morphTimeoutId = global.setTimeout(function () {
        clearListMorph();
      }, 260);
    }
  }

  function persistAndRender(useHeightMorph) {
    const saved = Storage.saveTasks(state.tasks);
    if (!saved) {
      setFeedback('Не удалось сохранить изменения в память браузера.', true);
    }
    if (useHeightMorph) {
      runWithHeightMorph(render, false);
    } else {
      render();
    }
  }

  function switchFilter(nextFilter) {
    if (state.filter === nextFilter) {
      return;
    }
    runWithHeightMorph(function () {
      state.editingTaskId = null;
      state.filter = nextFilter;
      render();
    }, true);
  }

  function findItemElementById(taskId) {
    return Array.from(elements.todoList.children).find(function (node) {
      return node.dataset && node.dataset.id === taskId;
    }) || null;
  }

  function focusEditInput(taskId) {
    const li = findItemElementById(taskId);
    if (!li) {
      return;
    }
    const input = li.querySelector('.todo-edit-input');
    if (input) {
      input.focus();
      const length = input.value.length;
      if (typeof input.setSelectionRange === 'function') {
        input.setSelectionRange(length, length);
      }
    }
  }

  function focusEditButton(taskId) {
    const li = findItemElementById(taskId);
    if (!li) {
      return;
    }
    const editBtn = li.querySelector('.edit-btn');
    if (editBtn) {
      editBtn.focus();
    }
  }

  function addTask(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setFeedback('Введите текст задачи перед добавлением.', true);
      elements.todoInput.focus();
      return;
    }

    const newId = generateId();
    state.tasks.unshift({
      id: newId,
      text: trimmed,
      completed: false,
      createdAt: Date.now()
    });

    state.editingTaskId = null;
    state.lastAddedTaskId = newId;
    elements.todoInput.value = '';
    setFeedback('', false);

    const switchedTab = state.filter === 'completed';
    if (switchedTab) {
      state.filter = 'all';
    }

    const saved = Storage.saveTasks(state.tasks);
    if (!saved) {
      setFeedback('Не удалось сохранить изменения в память браузера.', true);
    }
    runWithHeightMorph(render, switchedTab);
    elements.todoInput.focus();
  }

  function startEditing(taskId) {
    state.editingTaskId = taskId;
    setFeedback('', false);
    runWithHeightMorph(render, false);
    focusEditInput(taskId);
  }

  function cancelEditing(restoreFocus) {
    const previousId = state.editingTaskId;
    state.editingTaskId = null;
    setFeedback('', false);
    runWithHeightMorph(render, false);
    if (restoreFocus && previousId) {
      focusEditButton(previousId);
    }
  }

  function saveEditing(taskId, rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) {
      const li = findItemElementById(taskId);
      const input = li ? li.querySelector('.todo-edit-input') : null;
      if (input) {
        input.classList.add('is-invalid');
        input.focus();
      }
      setFeedback('Текст задачи не может быть пустым.', true);
      return;
    }

    const existing = state.tasks.find(function (t) {
      return t.id === taskId;
    });

    if (!existing) {
      state.editingTaskId = null;
      render();
      return;
    }

    if (existing.text === trimmed) {
      cancelEditing(true);
      return;
    }

    state.tasks = state.tasks.map(function (task) {
      if (task.id !== taskId) {
        return task;
      }
      return {
        id: task.id,
        text: trimmed,
        completed: task.completed,
        createdAt: task.createdAt
      };
    });

    state.editingTaskId = null;
    setFeedback('', false);
    persistAndRender(true);
    focusEditButton(taskId);
  }

  function toggleTask(taskId) {
    state.tasks = state.tasks.map(function (task) {
      if (task.id !== taskId) {
        return task;
      }
      return {
        id: task.id,
        text: task.text,
        completed: !task.completed,
        createdAt: task.createdAt
      };
    });

    persistAndRender(state.filter !== 'all');
  }

  function deleteTask(taskId) {
    if (state.editingTaskId === taskId) {
      state.editingTaskId = null;
    }

    state.tasks = state.tasks.filter(function (task) {
      return task.id !== taskId;
    });

    persistAndRender(true);
  }

  function clearCompletedTasks() {
    state.editingTaskId = null;
    state.tasks = state.tasks.filter(function (task) {
      return !task.completed;
    });

    persistAndRender(true);
  }

  // Event Listeners
  elements.themeToggle.addEventListener('click', function () {
    const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, true);
  });

  elements.todoForm.addEventListener('submit', function (event) {
    event.preventDefault();
    addTask(elements.todoInput.value);
  });

  elements.todoInput.addEventListener('input', function () {
    if (elements.todoInput.classList.contains('is-invalid')) {
      setFeedback('', false);
    }
  });

  elements.filterGroup.addEventListener('click', function (event) {
    const button = event.target.closest('.filter-btn');
    if (!button || !button.dataset.filter) {
      return;
    }
    switchFilter(button.dataset.filter);
  });

  elements.clearCompletedBtn.addEventListener('click', function () {
    clearCompletedTasks();
  });

  elements.todoList.addEventListener('change', function (event) {
    const target = event.target;
    if (target.dataset.action !== 'toggle') {
      return;
    }
    const item = target.closest('.todo-item');
    if (item && item.dataset.id) {
      toggleTask(item.dataset.id);
    }
  });

  elements.todoList.addEventListener('click', function (event) {
    const actionBtn = event.target.closest('button[data-action]');
    if (!actionBtn) {
      return;
    }
    const item = actionBtn.closest('.todo-item');
    if (!item || !item.dataset.id) {
      return;
    }

    const action = actionBtn.dataset.action;
    if (action === 'delete') {
      deleteTask(item.dataset.id);
    } else if (action === 'edit') {
      startEditing(item.dataset.id);
    } else if (action === 'cancel-edit') {
      cancelEditing(true);
    }
  });

  elements.todoList.addEventListener('dblclick', function (event) {
    const textSpan = event.target.closest('.todo-text');
    if (!textSpan) {
      return;
    }
    const item = textSpan.closest('.todo-item');
    if (item && item.dataset.id) {
      startEditing(item.dataset.id);
    }
  });

  elements.todoList.addEventListener('submit', function (event) {
    const editForm = event.target.closest('.todo-edit-form');
    if (!editForm) {
      return;
    }
    event.preventDefault();
    const item = editForm.closest('.todo-item');
    const input = editForm.querySelector('.todo-edit-input');
    if (item && item.dataset.id && input) {
      saveEditing(item.dataset.id, input.value);
    }
  });

  elements.todoList.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') {
      return;
    }
    if (event.target.classList.contains('todo-edit-input')) {
      event.preventDefault();
      cancelEditing(true);
    }
  });

  elements.todoList.addEventListener('input', function (event) {
    const target = event.target;
    if (target.classList.contains('todo-edit-input') && target.classList.contains('is-invalid')) {
      target.classList.remove('is-invalid');
      setFeedback('', false);
    }
  });

  global.addEventListener('resize', updateFilterIndicator);

  // Initial Boot
  applyTheme(state.theme, false);
  render();
  global.requestAnimationFrame(function () {
    elements.filterGroup.classList.add('is-indicator-ready');
  });
})(window);
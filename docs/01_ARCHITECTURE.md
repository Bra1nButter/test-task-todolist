---
doc_id: todo-doc-01-architecture
title: Архитектура приложения и инварианты
domain: architecture
tags: [architecture, state, dom, reconciliation, editing, xss, file-protocol]
source_files: [index.html, js/app.js, js/storage.js, js/shader-bg.js]
last_updated: 2026-12-03
---

# Архитектура приложения «Список задач»

## Порядок загрузки и изоляция модулей
В `index.html` скрипты подключаются с атрибутом `defer` без `type="module"`:
1. `js/storage.js` — регистрирует `window.TodoStorage`.
2. `js/shader-bg.js` — инициализирует WebGL-канвас и регистрирует `window.TodoShaderBg`.
3. `js/app.js` — связывает DOM, `TodoStorage` и `TodoShaderBg`, запускает начальный рендер.

### Почему не используются ES-модули (`type="module"`)
Браузеры блокируют загрузку ES-модулей по протоколу `file://` из-за политики CORS. Использование классических IIFE с `defer` гарантирует работу приложения как на GitHub Pages (`https://`), так и при прямом открытии `index.html` с диска.

## Поток данных (State-driven UI) и точечная реконсиляция DOM
Единым источником истины выступает объект `state` внутри `js/app.js`:
- `state.tasks` — массив задач в актуальном порядке (новые задачи добавляются в начало через `unshift`).
- `state.filter` — текущий фильтр: `'all' | 'active' | 'completed'`.
- `state.theme` — текущая тема: `'light' | 'dark'`.
- `state.editingTaskId` — `id` задачи в режиме инлайн-редактирования или `null`.
- `state.lastAddedTaskId` — `id` только что созданной задачи для одноразовой анимации `.is-entering`.

При каждом изменении списка `reconcileList(visibleTasks)` обновляет DOM **без полной очистки `<ul>`**:
1. Существующие `<li data-id="...">` сохраняются на месте и обновляются точечно (`syncTaskElement`).
2. Анимация появления (`.is-entering`) применяется только к одной вновь созданной задаче и снимается по событию `animationend`, что полностью устраняет мерцание списка.
3. Режим инлайн-редактирования (`populateEditMode`) переключается локально внутри одного `<li>` с поддержкой `Enter` (сохранить) и `Escape` (отменить).

## Ключевые инварианты безопасности и надёжности
- **Защита от XSS:** пользовательский текст задачи вставляется исключительно через `textSpan.textContent = task.text` или `input.value = task.text`. Использование `innerHTML` для данных пользователя запрещено.
- **Делегирование событий:** обработчики `change`, `click`, `dblclick`, `submit`, `keydown`, `input` навешиваются один раз на `#todo-list` и `#filter-group`, что исключает утечки памяти.
- **Уникальные идентификаторы:** `generateId()` использует `crypto.randomUUID()` с фоллбэком на `Date.now() + Math.random()`.
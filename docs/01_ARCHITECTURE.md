---
doc_id: todo-doc-01-architecture
title: Архитектура приложения (SRP) и инварианты
domain: architecture
tags: [architecture, srp, state, dom, reconciliation, editing, xss, file-protocol]
source_files: [index.html, js/storage.js, js/store.js, js/morph.js, js/renderer.js, js/shader-bg.js, js/app.js]
last_updated: 2026-12-03
---

# Архитектура приложения «Список задач» (SRP)

## Принцип единственной ответственности (Single Responsibility Principle)
Кодовая база разделена на компактные изолированные модули:
1. `js/storage.js` (`window.TodoStorage`) — чтение, запись и валидация данных в `localStorage`.
2. `js/store.js` (`window.TodoStore`) — состояние приложения, доменные операции CRUD, фильтры, статистика. Не обращается к DOM.
3. `js/morph.js` (`window.TodoMorph`) — FLIP-анимация изменения высоты `.list-container` и учёт `prefers-reduced-motion`.
4. `js/renderer.js` (`window.TodoRenderer`) — создание DOM-элементов, точечная реконсиляция списка, обновление тулбара и скользящего индикатора.
5. `js/shader-bg.js` (`window.TodoShaderBg`) — рендеринг фонового WebGL-шейдера.
6. `js/app.js` — координатор: связывает модули, навешивает делегированные обработчики событий и управляет фокусом.

### Совместимость с протоколом `file://`
Скрипты подключаются через `<script defer>` без `type="module"`, а стили — через `<link rel="stylesheet">` в порядке каскада. Это исключает ошибки CORS при открытии `index.html` с локального диска и убирает лишние каскадные задержки `@import`.

## Поток данных и точечная реконсиляция DOM
Любое пользовательское действие обрабатывается в `js/app.js`:
1. Мутация состояния и сохранение в `TodoStore` (`addTask`, `toggleTask`, `updateTaskText`, `deleteTask`, `clearCompleted`, `setFilter`).
2. При изменении высоты или смене вкладки — оборачивание перерисовки в `morph.run(renderCurrentState, animateContent)`.
3. Точечная реконсиляция `reconcileList()` в `js/renderer.js` переиспользует существующие `<li data-id="...">`, анимируя `.is-entering` только для новой задачи.

## Ключевые инварианты безопасности и надёжности
- **Защита от XSS:** пользовательский текст задачи вставляется исключительно через `textSpan.textContent = task.text` или `input.value = task.text`. Использование `innerHTML` запрещено.
- **Делегирование событий:** обработчики событий навешиваются один раз на `#todo-list` и `#filter-group`.
- **Уникальные идентификаторы:** `generateId()` в `js/store.js` использует `crypto.randomUUID()` с фоллбэком на `Date.now() + Math.random()`.
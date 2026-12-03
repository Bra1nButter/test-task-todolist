---
doc_id: todo-doc-03-ui-shader
title: Адаптивная вёрстка, morph-анимации, темы и WebGL-шейдер
domain: frontend-ui
tags: [css, responsive, mobile, morph, layout-stability, dark-theme, webgl, glsl, shader]
source_files: [css/styles.css, js/shader-bg.js, js/app.js, index.html]
last_updated: 2026-12-03
---

# Адаптивная вёрстка, morph-анимации, темы и WebGL-шейдер фона

## Стабильное вертикальное позиционирование карточки
- Контейнер `.app-shell` всегда использует `align-items: flex-start` (без вертикального центрирования).
- Верхний отступ фиксирован: `max(20px, env(safe-area-inset-top))` на мобильных экранах и `clamp(44px, 9dvh, 88px)` на экранах шире `560px` и выше `640px`.
- Благодаря этому заголовок, форма ввода и панель вкладок остаются на одной и той же высоте экрана независимо от количества задач или переключения на пустую вкладку.

## Morph-анимации при переключении вкладок и изменении размера списка
- **Высота контейнера (`.list-container.is-morphing`):** функция `runWithHeightMorph()` в `js/app.js` измеряет высоту до и после перерисовки (`getBoundingClientRect().height`) и анимирует `height` за `210ms` (`cubic-bezier(0.22, 1, 0.36, 1)`), корректно прерывая предыдущий переход при быстрых кликах.
- **Смена содержимого вкладки (`.list-container.is-tab-entering`):** при переключении фильтра применяется короткий мягкий переход (`180ms`, `opacity: 0.28 -> 1`, `translateY(4px -> 0)`).
- **Скользящий индикатор вкладки (`#filter-indicator`):** вычисляет координаты и размеры активной кнопки `.filter-btn.is-active` и перемещается через `translate3d`, пересчитываясь также при событии `resize`.
- При включённом системном режиме `prefers-reduced-motion: reduce` анимации морфинга автоматически отключаются.

## Адаптивность под мобильные и вертикальные экраны
- **Динамический вьюпорт:** используется `min-height: 100dvh` и отступы `env(safe-area-inset-*)`.
- **Предотвращение автозума на iOS:** поля `#todo-input` и `.todo-edit-input` имеют `font-size: 1rem` (`16px`).
- **Узкие экраны (`@media (max-width: 460px)`):** форма ввода переходит в вертикальный стек, а группа фильтров выстраивается в равную 3-колоночную сетку (`grid-template-columns: repeat(3, 1fr)`).
- **Перенос длинных строк:** текст задач защищён правилами `overflow-wrap: anywhere; word-break: break-word;`.

## Система светлой и тёмной тем
- Тема задаётся атрибутом `data-theme="light"` или `data-theme="dark"` на `<html>` (`document.documentElement`).
- Все цвета вынесены в CSS-переменные `:root` и `html[data-theme="dark"]` в `css/styles.css`.
- Если в `localStorage` нет сохранённого выбора (`todo_app_theme_v1`), учитывается системная настройка `prefers-color-scheme: dark`.

## Минимальный WebGL GLSL-шейдер (`js/shader-bg.js`)
- Полноэкранный `<canvas id="shader-bg">` рисует мягкие интерференционные волны и виньетку.
- Uniform-переменная `u_themeMix` плавно интерполируется между `0.0` (светлая палитра) и `1.0` (тёмная палитра).
- Pixel Ratio ограничен сверху значением `1.5`; при `document.hidden` цикл `requestAnimationFrame` ставится на паузу; при отсутствии WebGL отображается CSS-градиент `--bg-fallback`.
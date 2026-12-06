# AGENTS.md — MOSS store

## Проект

Демо-магазин техники Apple: статический сайт на HTML/CSS/JS без сборки и зависимостей.
Тёмно-зелёная тема, интерфейс на русском. Демо: оплата не подключена, характеристики и цены вымышлены.

## Ссылки

- **Живой сайт:** https://matveynikolaenko090-svg.github.io/moss-store/
- **Репозиторий:** https://github.com/matveynikolaenko090-svg/moss-store
- Локально: http://127.0.0.1:8765/

## Публикация

GitHub Pages, ветка `main`, корень репозитория. После `git push origin main` сайт пересобирается автоматически за 1–2 минуты. Тот же URL, без отдельного деплоя.

```bash
git add . && git commit -m "..." && git push origin main
```

GitHub CLI на этой машине: `"$HOME/Library/Application Support/oc-tools/gh"`.

## Локальный запуск

```bash
cd "Проект по умолчанию"
python3 -m http.server 8765 --bind 127.0.0.1
```

## Устройство

- `index.html` — разметка и SVG-спрайт с символами `#dev-phone`, `#dev-watch`, `#dev-macbook`; устройства подключаются через `<use>`.
- `styles.css` — тема, адаптивность, корзина-drawer.
- `app.js` — конфигураторы (цвета/размеры/память), корзина в `localStorage` под ключом `moss-cart-v1`.
- Цены в `data-base`, надбавки в `data-delta` у кнопок-опций.

## Правила

- Не коммитить секреты и токены.
- Не менять публичный URL без необходимости: он уже разошёлся по ссылкам.
- Тексты и цены — на русском, формат `129 990 ₽`.

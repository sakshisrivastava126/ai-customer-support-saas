# SupportBot widget

Embeddable chat button for a business's own website. Plain JavaScript, built by Vite into one IIFE file, `dist/widget.js`, which the API serves at `/widget.js`.

## Embed

Copy the snippet from the dashboard's Widget page and paste it before `</body>`:

```html
<script src="https://API_ORIGIN/widget.js" data-key="pk_..." async></script>
```

The widget only loads on websites listed under Allowed websites on that page.

## Commands

From the repository root:

- `npm run build:widget` installs dependencies and builds `widget/dist/widget.js`.
- `npm run demo:widget` builds the widget and serves the demo shop page on http://localhost:5500.

The demo needs the API running and a `widget/.env` (copy `.env.example`) with the API origin and a widget key whose allowed websites include `http://localhost:5500`.

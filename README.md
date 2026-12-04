# The Fortune Academy: website

Redesigned homepage for The Fortune Academy (Ahmedabad), with free-demo booking, course compare, wishlist, AI chat support and more. See [FEATURES.md](FEATURES.md) for the full list.

## Run it

```bash
npm install          # only needed for the AI chat
node server.js       # opens http://localhost:8080
```

### AI chat support (optional)

The chat widget calls `/api/chat` on `server.js`, which uses the Claude API. Give the server credentials:

```bash
ant auth login       # or: export ANTHROPIC_API_KEY=your-key
node server.js
```

Without credentials the chat still works with built-in answers.

## Font

The headings use **Highway Motel**, a paid font that is **not** in this repository.
Buy a web licence and put the file at `site/assets/fonts/highway-motel.woff2`.
Without it, headings fall back to the default sans-serif font.

## Settings

`site/assets/tfa-features.js` → `CONFIG`: WhatsApp number, Google rating badge, Google Sheet URL for leads.

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Docker Deploy

This project ships with Docker configuration for both the frontend (Vite build served via Nginx) and the Stripe checkout server (Node).

- Prerequisites: Docker and Docker Compose
- Environment variables required:
  - `STRIPE_SECRET_KEY` for the checkout server
  - Optionally, build-time Vite envs: `VITE_PAYMENT_RECEIVER`, `VITE_CHAIN_ID_HEX`, `VITE_TREASURY_ADDRESS`, `VITE_USDC_ADDRESS`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Create a `.env` file in project root (Compose will read it):

```
STRIPE_SECRET_KEY=sk_live_...
VITE_TREASURY_ADDRESS=0x...
VITE_CHAIN_ID_HEX=0xaa36a7
VITE_USDC_ADDRESS=0x...
VITE_PAYMENT_RECEIVER=0x...
VITE_SUPABASE_URL=https://...supabase.co
VITE_SUPABASE_ANON_KEY=...
```

Build and start both services:

```
docker compose up --build -d
```

- Frontend will be available at `http://localhost:5173` (mapped to Nginx port 80)
- Checkout server at `http://localhost:4242`

Stop services:

```
docker compose down
```

Notes:
- The checkout server uses `success_url`/`cancel_url` pointed to `http://localhost:5173`. The port mapping in Compose ensures this works.
- For production deployments behind a different domain, consider adjusting `server/index.mjs` to read `FRONTEND_URL` from env and use it in Stripe session URLs.

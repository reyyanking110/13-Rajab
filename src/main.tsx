import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Self-hosted calligraphic & editorial fonts (only required subsets/weights)
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import App from './App';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

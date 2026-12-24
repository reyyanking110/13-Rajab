import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

// Self-hosted calligraphic & editorial fonts (only required subsets/weights)
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import App from './App';

const LetterRoute = lazy(() =>
  import('./routes/LetterRoute').then((m) => ({ default: m.LetterRoute })),
);
const AdminApp = lazy(() =>
  import('./admin/AdminApp').then((m) => ({ default: m.AdminApp })),
);
const CreateGreetingPage = lazy(() =>
  import('./pages/CreateGreetingPage').then((m) => ({ default: m.CreateGreetingPage })),
);

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/create" element={<CreateGreetingPage />} />
            <Route path="/letter/:slug" element={<LetterRoute />} />
            <Route path="/admin" element={<AdminApp />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </StrictMode>,
  );
}

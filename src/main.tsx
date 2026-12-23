import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, redirects } from './app';
import { Router } from './router';
import './styles.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('The page has no #root element to render into.');
}

createRoot(root).render(
  <StrictMode>
    <Router redirects={redirects}>
      <App />
    </Router>
  </StrictMode>,
);

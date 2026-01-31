import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/animations.css';
import './styles/index.css';
import './styles/pages.css';
import './styles/features.css';
import './styles/search.css';
import './styles/dashboard.css';
import App from './App.jsx';

// Apply saved theme
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

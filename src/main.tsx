import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker immediately and notify UI whenever a new version is ready
registerSW({
  immediate: true,
  onNeedRefresh() {
    window.dispatchEvent(new Event('gatecs-sw-update'));
  },
});

createRoot(document.getElementById('root')!).render(<App />);

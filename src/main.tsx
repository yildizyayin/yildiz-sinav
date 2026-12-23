import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth';
import './styles.css';
import './report-print.css';
import './camera-test.css';
import './parent-panel-design.css';
import './expansion.css';
import './panel-system.css';
import './student-enhancements.css';
import './operations-ui.css';
import './exam-builder.css';
import './exam-builder-reference.css';
import './campaign-ui.css';
import './brand-lock.css';
import './profession-targets.css';
import './pages/admin-command-center.css';
import './pages/admin-operational-home.css';
import './pages/optical-design.css';
import './theme-experience.css';
import './astra-panel.css';
import './access-and-live.css';
import './orbit-theme.css';

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><AuthProvider><App/></AuthProvider></BrowserRouter></StrictMode>);

if('serviceWorker' in navigator&&import.meta.env.PROD){
 window.addEventListener('load',()=>{void navigator.serviceWorker.register('/service-worker.js').catch(error=>console.error('PWA service worker registration failed',error))});
}

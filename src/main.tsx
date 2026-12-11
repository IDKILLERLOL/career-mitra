import React from 'react';
import ReactDOM from 'react-dom/client';
import './features/_shared/theme/tokens.css';
import './index.css';
import { App } from './shell/App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

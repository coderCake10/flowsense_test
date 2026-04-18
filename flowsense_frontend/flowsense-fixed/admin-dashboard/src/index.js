// admin-dashboard/src/index.js
// CSS import order (same rule as kiosk):
//   1. tokens.css              — --fs-* custom properties
//   2. bootstrap.min.css       — Bootstrap 5.3.3
//   3. bootstrap-overrides.css — remap --bs-* → --fs-*
//   4. global.css              — fonts, reset, keyframes

import './styles/tokens.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/bootstrap-overrides.css';
import './styles/global.css';

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

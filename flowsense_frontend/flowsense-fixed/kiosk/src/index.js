// kiosk/src/index.js
//
// CSS IMPORT ORDER — this order is critical:
//   1. tokens.css              — defines all --fs-* custom properties
//   2. bootstrap.min.css       — Bootstrap 5.3.3 base (uses --bs-* vars)
//   3. bootstrap-overrides.css — remaps --bs-* to --fs-* at runtime
//   4. global.css              — fonts, reset, keyframes, utilities
//
// WHY this order: tokens.css must load first so that when Bootstrap
// references its own --bs-* vars, our overrides file has already
// remapped them to --fs-* values. Global.css imports Google Fonts
// last so it never blocks Bootstrap from painting.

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

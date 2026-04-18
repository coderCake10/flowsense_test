// kiosk/src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api/', // Adjust if your Django port is different
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
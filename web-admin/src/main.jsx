import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { testSupabaseConnection } from './lib/supabase.js';

if (import.meta.env.DEV) {
  testSupabaseConnection().then((result) => {
    console.info(`Supabase Auth connectivity: ${result.connected ? 'connected' : 'unavailable'}. ${result.message}`);
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

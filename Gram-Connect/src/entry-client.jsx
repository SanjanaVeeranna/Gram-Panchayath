import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import Providers from './Providers.jsx';
import './index.css';

// Data the server embedded into the page (see server.js).
const initialData = window.__INITIAL_DATA__ || {};

hydrateRoot(
  document.getElementById('root'),
  <React.StrictMode>
    <BrowserRouter>
      <Providers initialData={initialData}>
        <App />
      </Providers>
    </BrowserRouter>
  </React.StrictMode>
);

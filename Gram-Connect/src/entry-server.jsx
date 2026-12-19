import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App.jsx';
import Providers from './Providers.jsx';

/** Renders the app for `url` to an HTML string. Called by server.js on every page request. */
export function render(url, initialData) {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <Providers initialData={initialData}>
          <App />
        </Providers>
      </StaticRouter>
    </React.StrictMode>
  );
}

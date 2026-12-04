import React from 'react';
import ReactDOM from 'react-dom/client';
import type { DehydratedState } from '@tanstack/react-query';
import App from './App';
import './index.css';

declare global {
  interface Window {
    __REACT_QUERY_STATE__?: DehydratedState;
  }
}

const rootElement = document.getElementById('root')!;
const dehydratedState = window.__REACT_QUERY_STATE__;

const app = (
  <React.StrictMode>
    <App dehydratedState={dehydratedState} />
  </React.StrictMode>
);

if (rootElement.hasChildNodes() && rootElement.innerHTML.trim() !== '<!--app-html-->') {
  ReactDOM.hydrateRoot(rootElement, app);
} else {
  ReactDOM.createRoot(rootElement).render(app);
}

import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import type { HelmetServerState } from 'react-helmet-async';
import type { DehydratedState } from '@tanstack/react-query';
import { AppShell, createAppQueryClient } from './App';

export function render(url: string, dehydratedState?: DehydratedState) {
  const queryClient = createAppQueryClient();
  const helmetContext: { helmet?: HelmetServerState } = {};

  const html = renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <AppShell queryClient={queryClient} dehydratedState={dehydratedState} helmetContext={helmetContext} />
      </StaticRouter>
    </React.StrictMode>
  );

  const { helmet } = helmetContext;
  const head = helmet
    ? `${helmet.title.toString()}${helmet.meta.toString()}${helmet.link.toString()}${helmet.script.toString()}`
    : '';

  return { html, head };
}

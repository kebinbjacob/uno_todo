import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import type { DehydratedState } from '@tanstack/react-query';
import { AppShell, createAppQueryClient } from './App';

export function render(url: string, dehydratedState?: DehydratedState) {
  const queryClient = createAppQueryClient();
  const html = renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <AppShell queryClient={queryClient} dehydratedState={dehydratedState} />
      </StaticRouter>
    </React.StrictMode>
  );

  return { html };
}

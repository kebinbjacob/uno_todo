import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider, HydrationBoundary, type DehydratedState } from '@tanstack/react-query';
import { Analytics } from '@vercel/analytics/react';
import { AppRoutes } from '@/routes/AppRoutes';

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
      },
    },
  });
}

const defaultQueryClient = createAppQueryClient();

export const AppShell: React.FC<{
  queryClient?: QueryClient;
  dehydratedState?: DehydratedState;
  helmetContext?: Record<string, unknown>;
}> = ({ queryClient = defaultQueryClient, dehydratedState, helmetContext }) => (
  <HelmetProvider context={helmetContext}>
    <QueryClientProvider client={queryClient}>
      <HydrationBoundary state={dehydratedState}>
        <AppRoutes />
        <Analytics />
      </HydrationBoundary>
    </QueryClientProvider>
  </HelmetProvider>
);

export const App: React.FC<{ dehydratedState?: DehydratedState }> = ({ dehydratedState }) => {
  return (
    <BrowserRouter>
      <AppShell dehydratedState={dehydratedState} />
    </BrowserRouter>
  );
};

export default App;

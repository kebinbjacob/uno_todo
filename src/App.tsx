import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider, HydrationBoundary, type DehydratedState } from '@tanstack/react-query';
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
}> = ({ queryClient = defaultQueryClient, dehydratedState }) => (
  <QueryClientProvider client={queryClient}>
    <HydrationBoundary state={dehydratedState}>
      <AppRoutes />
    </HydrationBoundary>
  </QueryClientProvider>
);

export const App: React.FC<{ dehydratedState?: DehydratedState }> = ({ dehydratedState }) => {
  return (
    <BrowserRouter>
      <AppShell dehydratedState={dehydratedState} />
    </BrowserRouter>
  );
};

export default App;

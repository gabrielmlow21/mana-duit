import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { Provider } from 'react-redux'
import { routeTree } from './routeTree.gen'
import { createStore } from './store'
import { signedOut } from './store/ui-slice'
import { isUnauthorized } from './lib/session-lost'

export function getRouter() {
  // A 401 from any query or save means the session ended while a page was
  // open (expired, or signed out elsewhere): leave for sign-in.
  const onError = (error: unknown) => {
    if (isUnauthorized(error)) void leaveForSignIn()
  }
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { staleTime: 30_000 },
    },
  })
  // UI state only (see src/store/ui-slice.ts). One store per router, so a
  // server render never shares it between requests.
  const store = createStore()

  let leaving = false
  /**
   * Goes to sign-in, then forgets this person's data: the cached server
   * data and the UI state (Add draft, Saved notice). Used after signing out
   * and whenever the session turns out to be gone.
   */
  async function leaveForSignIn() {
    if (typeof window === 'undefined' || leaving) return
    leaving = true
    try {
      // Navigate first, so the page being left doesn't refetch as it empties.
      await router.navigate({ to: '/sign-in' })
      queryClient.clear()
      store.dispatch(signedOut())
    } finally {
      leaving = false
    }
  }

  const router = createTanStackRouter({
    routeTree,
    context: { queryClient, leaveForSignIn },
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    Wrap: ({ children }) => <Provider store={store}>{children}</Provider>,
  })

  setupRouterSsrQueryIntegration({ router, queryClient })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

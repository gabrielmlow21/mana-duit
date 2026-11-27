import type { Preview } from '@storybook/react-vite'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router'
import { Provider } from 'react-redux'
import { createStore } from '../src/store'
import '../src/styles.css'

// The page behind every story follows the app's light/dark background.
document.body.classList.add('bg-background', 'text-foreground', 'antialiased')

/**
 * Components with router links render inside a throwaway memory router, and
 * everything gets a fresh Redux store, as in the app.
 */
const preview: Preview = {
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
  },
  decorators: [
    (Story) => {
      const router = createRouter({
        routeTree: createRootRoute({ component: () => <Story /> }),
        history: createMemoryHistory({ initialEntries: ['/'] }),
      })
      return (
        <Provider store={createStore()}>
          <div className="max-w-2xl">
            <RouterProvider router={router} />
          </div>
        </Provider>
      )
    },
  ],
}

export default preview

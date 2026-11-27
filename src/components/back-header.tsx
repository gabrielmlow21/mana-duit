import { useCanGoBack, useRouter } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { Button } from '#/components/ui/button'

/** Goes back in history, or to `fallback` when the page was opened directly. */
export function useGoBack(fallback: '/' | '/transactions' | '/recurring') {
  const router = useRouter()
  const canGoBack = useCanGoBack()
  return () =>
    canGoBack ? router.history.back() : router.navigate({ to: fallback })
}

export function BackHeader({
  title,
  onBack,
}: {
  title: string
  onBack: () => void
}) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Button variant="ghost" size="icon-sm" aria-label="Back" onClick={onBack}>
        <ChevronLeft />
      </Button>
      <h1 className="text-lg font-semibold">{title}</h1>
    </div>
  )
}

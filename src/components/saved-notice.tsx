import { useEffect } from 'react'
import { Link } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import { removeEntry } from '#/lib/entries.functions'
import { refreshMoney } from '#/lib/refresh'
import { useAppDispatch, useAppSelector } from '#/store'
import { entryUndone, noticeDismissed } from '#/store/ui-slice'
import { Button, buttonVariants } from '#/components/ui/button'

/**
 * "Saved RM12.50 · 🍜 Food & Drinks" with Undo and Edit. It floats over the
 * page and fades after a few seconds, which is also the window to undo.
 */
export function SavedNotice() {
  const saved = useAppSelector((s) => s.ui.saved)
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(
      () => dispatch(noticeDismissed()),
      saved.undone ? 2500 : 6000,
    )
    return () => clearTimeout(timer)
  }, [saved, dispatch])

  const undo = useMutation({
    mutationFn: removeEntry,
    onSuccess: async () => {
      dispatch(entryUndone())
      await refreshMoney(queryClient)
    },
  })

  if (!saved) return null
  return (
    <div
      role="status"
      className="fixed inset-x-4 top-[calc(4rem+env(safe-area-inset-top))] z-40 mx-auto flex max-w-md animate-in items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm shadow-lg fade-in slide-in-from-top-2 md:top-4"
    >
      <CircleCheck className="size-4 shrink-0 text-pace-ok" />
      <span className="min-w-0 flex-1 truncate">
        {saved.undone ? 'Removed ' : 'Saved '}
        {saved.summary}
      </span>
      {!saved.undone && (
        <>
          <Button
            variant="ghost"
            size="xs"
            disabled={undo.isPending}
            onClick={() =>
              undo.mutate({ data: { source: saved.source, id: saved.id } })
            }
          >
            Undo
          </Button>
          {saved.source === 'income' ? (
            <Link
              to="/income/$id"
              params={{ id: saved.id }}
              className={buttonVariants({ variant: 'ghost', size: 'xs' })}
            >
              Edit
            </Link>
          ) : (
            <Link
              to="/transactions/$id"
              params={{ id: saved.id }}
              className={buttonVariants({ variant: 'ghost', size: 'xs' })}
            >
              Edit
            </Link>
          )}
        </>
      )}
    </div>
  )
}

import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Input } from '@/components/ui';
import { DeleteUserManager } from '@/modules/users/usersController';
import { parseApiError } from '@/utils/parseApiError';

const CONFIRM_WORD = 'DELETE';

/**
 * Confirms a permanent account deletion. Asks for a reason (kept in the audit
 * log) and for the admin to type DELETE, since this cannot be undone.
 */
export function DeleteUserDialog({
  user,
  onClose,
  onDeleted,
}: {
  user: { id: string; name: string | null; isDriver: boolean } | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { deleteUser, isLoading } = DeleteUserManager();
  const [reason, setReason] = useState('');
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setReason('');
    setTyped('');
    setError(null);
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && !isLoading && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [user, isLoading, onClose]);

  if (!user) return null;

  const ready = reason.trim().length >= 3 && typed.trim().toUpperCase() === CONFIRM_WORD;

  async function submit() {
    if (!user || !ready) return;
    setError(null);
    try {
      await deleteUser({ id: user.id, reason: reason.trim() });
      onDeleted();
    } catch (e) {
      setError(parseApiError(e));
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Delete account">
      <button
        aria-label="Close"
        onClick={() => !isLoading && onClose()}
        className="absolute inset-0 bg-aiko-dark-950/50 backdrop-blur-sm"
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="relative w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-in fade-in-0 slide-in-from-bottom-4 duration-200 sm:rounded-3xl dark:bg-aiko-dark-900">
        <div className="flex items-start gap-3 border-b border-aiko-dark-100 p-5 dark:border-aiko-dark-800">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300">
            <Trash2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold tracking-tight text-aiko-dark-900 dark:text-white">
              Delete {user.name ?? 'this'} account?
            </h2>
            <p className="mt-0.5 text-sm text-aiko-dark-500">This cannot be undone.</p>
          </div>
        </div>

        <div className="space-y-4 p-5 text-sm">
          <ul className="list-disc space-y-1 pl-5 text-aiko-dark-600 dark:text-aiko-dark-300">
            <li>Their name, phone, email and photos are erased straight away.</li>
            {user.isDriver ? (
              <li>Their ID, plate and vehicle documents are deleted, and they can no longer ride.</li>
            ) : null}
            <li>They are signed out at once and cannot sign back in to this account.</li>
            <li>Past trips and payments are kept, anonymised, for your records.</li>
          </ul>

          <label className="block">
            <span className="mb-1 block font-medium text-aiko-dark-800 dark:text-aiko-dark-100">
              Reason <span className="font-normal text-aiko-dark-400">(kept in the activity log)</span>
            </span>
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. Asked us to delete it by phone"
              maxLength={500}
              autoFocus
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-medium text-aiko-dark-800 dark:text-aiko-dark-100">
              Type <span className="font-mono font-semibold">{CONFIRM_WORD}</span> to confirm
            </span>
            <Input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </label>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-red-600 dark:bg-red-900/30 dark:text-red-300">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-aiko-dark-100 p-4 dark:border-aiko-dark-800">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={isLoading} disabled={!ready}>
            Delete account
          </Button>
        </div>
      </form>
    </div>
  );
}

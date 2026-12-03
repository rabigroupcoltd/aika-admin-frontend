import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MoreVertical, Plus, Search, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Select,
  Spinner,
  Table,
  Td,
  Th,
  cn,
} from '@/components/ui';
import { money, relative, shortDate } from '@/lib/format';
import { useGetCurrentAdminManager } from '@/modules/auth/authController';
import { ApproveKycManager } from '@/modules/drivers/driversController';
import {
  BlockUserManager,
  useGetUserDirectoryManager,
} from '@/modules/users/usersController';
import type {
  DirectoryStatus,
  DirectoryType,
  DirectoryUser,
  DriverApproval,
} from '@/modules/users/type';
import { CreateStaffCard } from '@/components/CreateStaffCard';
import { DeleteUserDialog } from '@/components/DeleteUserDialog';
import { parseApiError } from '@/utils/parseApiError';

const TABS: { key: DirectoryType; label: string; param: string }[] = [
  { key: 'PASSENGER', label: 'Passengers', param: 'passengers' },
  { key: 'DRIVER', label: 'Drivers', param: 'drivers' },
  { key: 'STAFF', label: 'Staff', param: 'staff' },
];

const APPROVAL_LABEL: Record<DriverApproval, string> = {
  NOT_SUBMITTED: 'Not submitted',
  PENDING: 'Pending review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

const APPROVAL_TONE: Record<DriverApproval, 'green' | 'amber' | 'red' | 'neutral'> = {
  NOT_SUBMITTED: 'neutral',
  PENDING: 'amber',
  APPROVED: 'green',
  REJECTED: 'red',
};

const STATUS_OPTIONS: { value: DirectoryStatus; label: string; driversOnly?: boolean }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'BLOCKED', label: 'Blocked' },
  { value: 'ONLINE', label: 'Online', driversOnly: true },
  { value: 'OFFLINE', label: 'Offline', driversOnly: true },
  { value: 'DEBT_LOCKED', label: 'Debt limit reached', driversOnly: true },
];

const PAGE_SIZE = 25;
const SEARCH_DELAY_MS = 300;

export function UserManagement() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.param === params.get('tab')) ?? TABS[0];

  // Filters and page live in the URL, so returning from a profile keeps them.
  const search = params.get('q') ?? '';
  const approval = (params.get('approval') ?? '') as DriverApproval | '';
  const status = (params.get('status') ?? '') as DirectoryStatus | '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [showCreateStaff, setShowCreateStaff] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<DirectoryUser | null>(null);

  /** Changes URL params; any filter change goes back to page 1. */
  function updateParams(changes: Record<string, string | null>, resetPage = true) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        if (resetPage) next.delete('page');
        return next;
      },
      { replace: true },
    );
  }

  // Wait for a pause in typing before searching.
  useEffect(() => {
    if (searchInput.trim() === search) return;
    const timer = setTimeout(() => updateParams({ q: searchInput.trim() || null }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Keep the box in step when the URL changes underneath it (tab switch, back button).
  useEffect(() => {
    setSearchInput((current) => (current.trim() === search ? current : search));
  }, [search]);

  const { data: currentAdmin } = useGetCurrentAdminManager();
  const isAdmin = Boolean(currentAdmin?.roles.includes('ADMIN'));

  const { data, isLoading, isError, error, refetch, isFetching } = useGetUserDirectoryManager({
    type: tab.key,
    search,
    approval: tab.key === 'DRIVER' ? approval : '',
    status,
    page,
    limit: PAGE_SIZE,
  });

  // Blocking or approving can shrink the list; don't strand the admin past the end.
  useEffect(() => {
    if (data && page > data.totalPages) {
      updateParams({ page: data.totalPages > 1 ? String(data.totalPages) : null }, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  const { approveKyc } = ApproveKycManager();
  const { blockUser } = BlockUserManager();

  const statusOptions = STATUS_OPTIONS.filter((option) => !option.driversOnly || tab.key === 'DRIVER');
  const filtered = Boolean(search || approval || status);

  function selectTab(param: string) {
    setParams({ tab: param });
    setSearchInput('');
  }

  function goToPage(next: number) {
    updateParams({ page: next > 1 ? String(next) : null }, false);
  }

  async function run(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
      await refetch();
    } catch (e) {
      setActionError(parseApiError(e));
    }
  }

  const counts = data?.counts;
  const countFor: Record<DirectoryType, number | undefined> = {
    PASSENGER: counts?.passengers,
    DRIVER: counts?.drivers,
    STAFF: counts?.staff,
  };

  return (
    <>
      <PageHeader
        title="User Management" icon={Users}
        subtitle="Review, approve and manage everyone on Aiko."
        action={
          tab.key === 'STAFF' && isAdmin ? (
            <Button
              variant={showCreateStaff ? 'outline' : 'primary'}
              onClick={() => setShowCreateStaff((v) => !v)}>
              {showCreateStaff ? (
                'Cancel'
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Plus className="h-4 w-4" /> New staff account
                </span>
              )}
            </Button>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-0.5 rounded-lg bg-aiko-dark-100 p-1 dark:bg-aiko-dark-800">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => selectTab(t.param)}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm font-medium transition-all',
                tab.key === t.key
                  ? 'bg-white text-aiko-dark-900 shadow-sm dark:bg-aiko-dark-700 dark:text-white'
                  : 'text-aiko-dark-500 hover:text-aiko-dark-800 dark:text-aiko-dark-400 dark:hover:text-white',
              )}>
              {t.label}
              {countFor[t.key] !== undefined ? (
                <span className="ml-1.5 text-xs text-aiko-dark-400">{countFor[t.key]}</span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="flex flex-1 flex-wrap justify-end gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aiko-dark-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={
                tab.key === 'DRIVER'
                  ? 'Search name, phone, email or plate…'
                  : 'Search name, phone or email…'
              }
              aria-label={`Search ${tab.label.toLowerCase()}`}
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            aria-label="Filter by status"
            onChange={(event) => updateParams({ status: event.target.value || null })}>
            <option value="">All statuses</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          {tab.key === 'DRIVER' ? (
            <Select
              value={approval}
              aria-label="Filter by approval"
              onChange={(event) => updateParams({ approval: event.target.value || null })}>
              <option value="">All approval states</option>
              {(Object.keys(APPROVAL_LABEL) as DriverApproval[]).map((key) => (
                <option key={key} value={key}>
                  {APPROVAL_LABEL[key]}
                </option>
              ))}
            </Select>
          ) : null}
          {filtered ? (
            <Button
              variant="outline"
              onClick={() => {
                setSearchInput('');
                updateParams({ q: null, status: null, approval: null });
              }}>
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {tab.key === 'DRIVER' && counts && (counts.pendingDrivers > 0 || counts.notSubmitted > 0) ? (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {counts.pendingDrivers > 0 ? (
            <button
              onClick={() => updateParams({ approval: 'PENDING' })}
              className="rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300">
              {counts.pendingDrivers} waiting for approval →
            </button>
          ) : null}
          {counts.notSubmitted > 0 ? (
            <button
              onClick={() => updateParams({ approval: 'NOT_SUBMITTED' })}
              className="rounded-full bg-aiko-dark-100 px-3 py-1 font-medium text-aiko-dark-600 hover:bg-aiko-dark-200 dark:bg-aiko-dark-800 dark:text-aiko-dark-300">
              {counts.notSubmitted} started but not submitted
            </button>
          ) : null}
        </div>
      ) : null}

      {actionError ? (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300">
          {actionError}
        </div>
      ) : null}

      {showCreateStaff && tab.key === 'STAFF' ? (
        <div className="mb-4">
          <CreateStaffCard
            onDone={() => {
              setShowCreateStaff(false);
              void refetch();
            }}
          />
        </div>
      ) : null}

      <Card padded={false}>
        {isLoading ? (
          <Spinner label="Loading users…" />
        ) : isError ? (
          <ErrorState message={error?.message ?? 'Could not load users.'} onRetry={refetch} />
        ) : !data?.result.length ? (
          <EmptyState
            title={`No ${tab.label.toLowerCase()} found`}
            hint={filtered ? 'Try clearing the search or filters.' : undefined}
          />
        ) : (
          <>
          <div className={cn('overflow-x-auto transition-opacity', isFetching && 'opacity-60')}>
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th className="hidden md:table-cell">Contact</Th>
                  {tab.key === 'DRIVER' ? (
                    <>
                      <Th className="hidden lg:table-cell">Vehicle</Th>
                      <Th>Approval</Th>
                      <Th className="hidden lg:table-cell">Commission owed</Th>
                    </>
                  ) : tab.key === 'PASSENGER' ? (
                    <Th className="hidden lg:table-cell">Trips</Th>
                  ) : (
                    <Th>Role</Th>
                  )}
                  <Th>Status</Th>
                  <Th className="hidden xl:table-cell">Joined</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {data.result.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    type={tab.key}
                    isAdmin={isAdmin}
                    onOpen={() => navigate(`/users/${user.id}`)}
                    onApprove={
                      user.driver && user.driverStatus === 'PENDING'
                        ? () => run(() => approveKyc(user.driver!.id))
                        : undefined
                    }
                    onToggleBlock={() =>
                      run(() => blockUser({ id: user.id, isBlocked: !user.isBlocked }))
                    }
                    onDelete={tab.key === 'STAFF' ? undefined : () => setDeleting(user)}
                  />
                ))}
              </tbody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-aiko-dark-100 px-4 py-3 dark:border-aiko-dark-800">
            <p className="text-sm text-aiko-dark-500">
              Showing {(data.currentPage - 1) * PAGE_SIZE + 1}–
              {(data.currentPage - 1) * PAGE_SIZE + data.result.length} of {data.totalItems}
            </p>
            {data.totalPages > 1 ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={page <= 1 || isFetching}
                  onClick={() => goToPage(page - 1)}>
                  Previous
                </Button>
                <span className="tabular text-sm text-aiko-dark-500">
                  Page {data.currentPage} of {data.totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={page >= data.totalPages || isFetching}
                  onClick={() => goToPage(page + 1)}>
                  Next
                </Button>
              </div>
            ) : null}
          </div>
          </>
        )}
      </Card>

      <DeleteUserDialog
        user={
          deleting
            ? { id: deleting.id, name: deleting.name, isDriver: deleting.driverStatus !== null }
            : null
        }
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          setDeleting(null);
          void refetch();
        }}
      />
    </>
  );
}

function UserRow({
  user,
  type,
  isAdmin,
  onOpen,
  onApprove,
  onToggleBlock,
  onDelete,
}: {
  user: DirectoryUser;
  type: DirectoryType;
  isAdmin: boolean;
  onOpen: () => void;
  onApprove?: () => void;
  onToggleBlock: () => void;
  onDelete?: () => void;
}) {
  const photo = user.profilePhotoUrl ?? user.photoUrl;
  const initials = (user.name ?? user.email ?? '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <tr
      onClick={onOpen}
      className="cursor-pointer transition-colors hover:bg-aiko-dark-50 dark:hover:bg-aiko-dark-800/50">
      <Td>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-aiko-green-100 text-xs font-semibold text-aiko-green-700 dark:bg-aiko-green-900/40 dark:text-aiko-green-300">
            {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : initials}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-aiko-dark-900 dark:text-white">
              {user.name ?? 'Unnamed'}
            </p>
            <p className="truncate text-xs text-aiko-dark-500 md:hidden">
              {user.phone ?? user.email ?? '—'}
            </p>
          </div>
        </div>
      </Td>
      <Td className="hidden md:table-cell">
        <p className="text-sm">{user.phone ?? '—'}</p>
        <p className="text-xs text-aiko-dark-500">{user.email ?? ''}</p>
      </Td>

      {type === 'DRIVER' ? (
        <>
          <Td className="hidden lg:table-cell">
            {user.driver ? (
              <>
                <p className="text-sm">{[user.driver.vehicleBrand, user.driver.vehicleModel].filter(Boolean).join(' ') || user.driver.vehicleType}</p>
                <p className="text-xs text-aiko-dark-500">{user.driver.vehiclePlate ?? '—'}</p>
              </>
            ) : (
              <span className="text-aiko-dark-400">—</span>
            )}
          </Td>
          <Td>
            {user.driverStatus ? (
              <Badge tone={APPROVAL_TONE[user.driverStatus]}>
                {APPROVAL_LABEL[user.driverStatus]}
              </Badge>
            ) : null}
          </Td>
          <Td className="hidden lg:table-cell">
            {user.driver ? (
              <span className={user.driver.debt.locked ? 'font-medium text-red-600' : undefined}>
                {money(user.driver.currentDebt)}
              </span>
            ) : (
              <span className="text-aiko-dark-400">—</span>
            )}
          </Td>
        </>
      ) : type === 'PASSENGER' ? (
        <Td className="hidden lg:table-cell">{user.passengerTrips}</Td>
      ) : (
        <Td>
          <Badge tone={user.roles.includes('ADMIN') ? 'blue' : 'neutral'}>
            {user.roles.includes('ADMIN') ? 'Admin' : 'Support'}
          </Badge>
        </Td>
      )}

      <Td>
        {user.isBlocked ? (
          <Badge tone="red">Blocked</Badge>
        ) : user.driver?.debt.locked ? (
          <Badge tone="amber">Debt limit</Badge>
        ) : user.driver?.isAvailable ? (
          <Badge tone="green">Online</Badge>
        ) : (
          <Badge tone="neutral">Active</Badge>
        )}
      </Td>
      <Td className="hidden whitespace-nowrap text-xs text-aiko-dark-500 xl:table-cell">
        <p>{shortDate(user.createdAt)}</p>
        {user.lastLoginAt ? <p>seen {relative(user.lastLoginAt)}</p> : null}
      </Td>
      <Td className="text-right">
        <RowMenu
          isAdmin={isAdmin}
          isBlocked={user.isBlocked}
          onOpen={onOpen}
          onApprove={onApprove}
          onToggleBlock={onToggleBlock}
          onDelete={onDelete}
        />
      </Td>
    </tr>
  );
}

function RowMenu({
  isAdmin,
  isBlocked,
  onOpen,
  onApprove,
  onToggleBlock,
  onDelete,
}: {
  isAdmin: boolean;
  isBlocked: boolean;
  onOpen: () => void;
  onApprove?: () => void;
  onToggleBlock: () => void;
  onDelete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const item =
    'block w-full px-4 py-2 text-left text-sm hover:bg-aiko-dark-50 dark:hover:bg-aiko-dark-800';

  return (
    <div ref={ref} className="relative inline-block" onClick={(event) => event.stopPropagation()}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Actions"
        className="rounded-md p-1.5 text-aiko-dark-500 hover:bg-aiko-dark-100 dark:hover:bg-aiko-dark-800">
        <MoreVertical className="h-4 w-4" />
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-aiko-dark-100 bg-white py-1 shadow-lg dark:border-aiko-dark-800 dark:bg-aiko-dark-900">
          <button className={item} onClick={() => { setOpen(false); onOpen(); }}>
            View profile
          </button>
          {isAdmin && onApprove ? (
            <button
              className={cn(item, 'font-medium text-aiko-green-600')}
              onClick={() => { setOpen(false); onApprove(); }}>
              Approve driver
            </button>
          ) : null}
          {isAdmin ? (
            <button
              className={cn(item, isBlocked ? 'text-aiko-green-600' : 'text-red-600')}
              onClick={() => {
                setOpen(false);
                if (isBlocked || window.confirm('Block this account? They will be signed out at once.')) {
                  onToggleBlock();
                }
              }}>
              {isBlocked ? 'Unblock account' : 'Block account'}
            </button>
          ) : null}
          {isAdmin && onDelete ? (
            <button
              className={cn(item, 'border-t border-aiko-dark-100 text-red-600 dark:border-aiko-dark-800')}
              onClick={() => { setOpen(false); onDelete(); }}>
              Delete account…
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

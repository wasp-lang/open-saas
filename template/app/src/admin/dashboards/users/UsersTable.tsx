import { useEffect, useState } from "react";
import { useAuth } from "wasp/client/auth";
import {
  getPaginatedUsers,
  updateIsUserAdminById,
  useQuery,
} from "wasp/client/operations";
import { Button } from "../../../client/components/ui/button";
import { toast } from "../../../client/hooks/use-toast";
import { LoadingSpinner } from "../../layout/LoadingSpinner";
import { Pagination } from "./Pagination";
import { type UserRowData, UserRows, UserRowsHeader } from "./UserRows";
import {
  noUsersFilters,
  type UsersFilters,
  UsersTableFilters,
} from "./UsersTableFilters";
import { useUsersTableUrl } from "./usersTableUrl";

/**
 * Reads the filters and the page from the URL, loads the users they describe,
 * and navigates when either changes.
 */
export function UsersTable() {
  const { filters, page, setFilters, setPage } = useUsersTableUrl();
  const { data: currentUser } = useAuth();

  const usersFilter = getUsersQueryFilter(filters);
  const usersFilterKey = JSON.stringify(usersFilter);
  const {
    data: currentData,
    isLoading,
    isFetching,
    isSuccess,
    error,
    refetch,
  } = useQuery(getPaginatedUsers, { skipPages: page - 1, filter: usersFilter });

  // Keeping the users loaded last on screen while the next ones load stops
  // the table from collapsing on every change.
  const [lastLoaded, setLastLoaded] = useState<{
    data: NonNullable<typeof currentData>;
    filterKey: string;
  }>();
  if (currentData && currentData !== lastLoaded?.data) {
    setLastLoaded({ data: currentData, filterKey: usersFilterKey });
  }
  const previousData = isLoading ? lastLoaded?.data : undefined;
  const data = currentData ?? previousData;
  const isPreviousData = currentData === undefined && data !== undefined;

  // The last page takes over when the one in the URL doesn't exist. This
  // waits for a successful request to settle, so that neither a cached result
  // that is being refreshed nor a failed refresh moves the page.
  const lastPage =
    currentData && isSuccess && !isFetching
      ? Math.max(currentData.totalPages, 1)
      : undefined;
  const isPagePastLast = lastPage !== undefined && page > lastPage;
  useEffect(() => {
    if (isPagePastLast) {
      setPage(lastPage, { replace: true });
    }
  });

  const totalPages = (currentData ?? lastLoaded?.data)?.totalPages;
  const isTotalPagesOfOtherFilters =
    currentData === undefined && lastLoaded?.filterKey !== usersFilterKey;
  const hasAppliedFilters = Object.keys(usersFilter).length > 0;

  const hasNoUsers = currentData?.totalPages === 0;
  const hasFailedWithoutUsers = Boolean(error) && data === undefined;
  const hasPages = totalPages !== undefined && totalPages > 0;
  const hasPagination =
    hasPages && !(hasFailedWithoutUsers && isTotalPagesOfOtherFilters);
  const isReplacingEmptyResult =
    data !== undefined && isPreviousData && data.users.length === 0;

  return (
    <div className="border-border bg-card rounded-sm border shadow-sm">
      <div className="p-4 md:px-6">
        <UsersTableFilters filters={filters} onFiltersChange={setFilters} />
      </div>

      <UserRowsHeader />

      {(isLoading || isReplacingEmptyResult) && <LoadingSpinner />}
      {hasFailedWithoutUsers && error && (
        <TableMessage
          title="Users could not be loaded"
          description={error.message}
          action={{
            label: "Try again",
            onClick: () => refetch(),
            disabled: isFetching,
          }}
        />
      )}
      {error && data && (
        <div className="bg-destructive/10 flex items-center justify-between gap-4 border-b px-4 py-2 md:px-6">
          <p className="text-foreground text-sm">
            Users could not be refreshed: {error.message}
          </p>
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </div>
      )}
      {hasNoUsers && hasAppliedFilters && (
        <TableMessage
          title="No users match these filters"
          description="Change or clear the filters to see more users."
          action={{
            label: "Clear filters",
            onClick: () => setFilters(noUsersFilters),
          }}
        />
      )}
      {hasNoUsers && !hasAppliedFilters && (
        <TableMessage
          title="No users yet"
          description="Users show up here once they sign up."
        />
      )}
      <UserRows
        users={data?.users ?? []}
        isOutdated={isPreviousData}
        currentUserId={currentUser?.id}
        onIsAdminChange={changeIsAdmin}
      />

      {hasPagination && (
        <div className="flex justify-end border-t p-4 md:px-6">
          <Pagination
            // A page typed under other filters is dropped with them.
            key={usersFilterKey}
            page={isPagePastLast ? lastPage : page}
            totalPages={totalPages}
            disabled={isTotalPagesOfOtherFilters}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}

async function changeIsAdmin(user: UserRowData, isAdmin: boolean) {
  try {
    await updateIsUserAdminById({ id: user.id, isAdmin });
  } catch (error) {
    toast({
      title: "Admin rights could not be changed",
      description: error instanceof Error ? error.message : undefined,
      variant: "destructive",
    });
  }
}

function getUsersQueryFilter(filters: UsersFilters) {
  const email = filters.email.trim();

  return {
    ...(email && { emailContains: email }),
    ...(filters.isAdmin !== undefined && { isAdmin: filters.isAdmin }),
    ...(filters.subscriptionStatuses.length > 0 && {
      subscriptionStatusIn: filters.subscriptionStatuses,
    }),
  };
}

interface TableMessageProps {
  title: string;
  description: string;
  action?: { label: string; onClick: () => void; disabled?: boolean };
}

function TableMessage({ title, description, action }: TableMessageProps) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-16 text-center">
      <p className="text-foreground text-sm font-medium">{title}</p>
      <p className="text-muted-foreground text-sm">{description}</p>
      {action && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}

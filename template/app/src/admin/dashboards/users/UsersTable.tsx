import { useState } from "react";
import { useAuth } from "wasp/client/auth";
import {
  getPaginatedUsers,
  updateIsUserAdminById,
  useQuery,
} from "wasp/client/operations";
import { type User } from "wasp/entities";
import { Button } from "../../../client/components/ui/button";
import { Switch } from "../../../client/components/ui/switch";
import { toast } from "../../../client/hooks/use-toast";
import { useDebounce } from "../../../client/hooks/useDebounce";
import { cn } from "../../../client/utils";
import { LoadingSpinner } from "../../layout/LoadingSpinner";
import { DropdownEditDelete } from "./DropdownEditDelete";
import { Pagination } from "./Pagination";
import { SubscriptionStatusLabel } from "./SubscriptionStatusLabel";
import {
  hasActiveUsersFilters,
  noUsersFilters,
  type UsersFilters,
  UsersTableFilters,
} from "./UsersTableFilters";

export function UsersTable() {
  const [filters, setFilters] = useState<UsersFilters>(noUsersFilters);
  // Clearing the email applies at once, so that clearing all the filters
  // is a single change. Typing is debounced.
  const email = filters.email.trim();
  const debouncedEmail = useDebounce(email, email === "" ? 0 : 300);
  const emailContains = email === "" ? "" : debouncedEmail;

  const queryFilter = {
    ...(emailContains && { emailContains }),
    ...(filters.isAdmin !== undefined && { isAdmin: filters.isAdmin }),
    ...(filters.subscriptionStatuses.length > 0 && {
      subscriptionStatusIn: filters.subscriptionStatuses,
    }),
  };
  const queryFilterKey = JSON.stringify(queryFilter);

  // The selected page belongs to the filter it was selected under, so a new
  // filter starts from the first page.
  const [pageSelection, setPageSelection] = useState({
    queryFilterKey,
    page: 1,
  });
  const isSelectionForCurrentFilter =
    pageSelection.queryFilterKey === queryFilterKey;
  const currentPage = isSelectionForCurrentFilter ? pageSelection.page : 1;
  if (!isSelectionForCurrentFilter) {
    // Forgets the page selected under another filter, so that returning to
    // that filter starts from the first page too.
    setPageSelection({ queryFilterKey, page: 1 });
  }

  // Keeping the previous page of users on screen while the next one loads
  // stops the table from collapsing on every change.
  const { data, isLoading, isFetching, isPreviousData, error, refetch } =
    useQuery(
      getPaginatedUsers,
      { skipPages: currentPage - 1, filter: queryFilter },
      { keepPreviousData: true },
    );
  const currentData = isPreviousData ? undefined : data;

  // The number of pages is remembered per filter, so that the pagination
  // stays in place while another page of the same filter loads, and never
  // shows the count of a different filter.
  const [knownTotalPages, setKnownTotalPages] = useState<{
    queryFilterKey: string;
    totalPages: number;
  } | null>(null);
  const totalPages =
    knownTotalPages?.queryFilterKey === queryFilterKey
      ? knownTotalPages.totalPages
      : undefined;
  if (currentData && currentData.totalPages !== totalPages) {
    setKnownTotalPages({ queryFilterKey, totalPages: currentData.totalPages });
  }

  // Moves to the last page when the selected one no longer exists. It waits
  // for the request to settle, so that an outdated cached result can't move
  // the selection.
  const lastPage = Math.max(currentData?.totalPages ?? currentPage, 1);
  if (currentData && !isFetching && currentPage > lastPage) {
    setPageSelection({ queryFilterKey, page: lastPage });
  }

  const hasNoUsers = currentData?.totalPages === 0;
  const isReplacingEmptyResult =
    data !== undefined && isPreviousData && data.users.length === 0;

  return (
    <div className="border-border bg-card rounded-sm border shadow-sm">
      <div className="p-4 md:px-6">
        <UsersTableFilters filters={filters} onFiltersChange={setFilters} />
      </div>

      <div className={cn(columnsClassName, "bg-muted/40 border-y py-3")}>
        <p className="text-muted-foreground text-sm font-medium">User</p>
        <p className="text-muted-foreground text-sm font-medium">
          Subscription
        </p>
        <p className="text-muted-foreground text-sm font-medium">Customer ID</p>
        <p className="text-muted-foreground text-sm font-medium">Admin</p>
      </div>

      {(isLoading || isReplacingEmptyResult) && <LoadingSpinner />}
      {error && !data && (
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
      {hasNoUsers && hasActiveUsersFilters(filters) && (
        <TableMessage
          title="No users match these filters"
          description="Change or clear the filters to see more users."
          action={{
            label: "Clear filters",
            onClick: () => setFilters(noUsersFilters),
          }}
        />
      )}
      {hasNoUsers && !hasActiveUsersFilters(filters) && (
        <TableMessage
          title="No users yet"
          description="Users show up here once they sign up."
        />
      )}
      <div
        aria-busy={isPreviousData}
        className={cn("divide-y", isPreviousData && "opacity-60")}
      >
        {data?.users.map((user) => (
          <UserRow key={user.id} user={user} />
        ))}
      </div>

      {totalPages !== undefined && totalPages > 0 && (
        <div className="flex justify-end border-t p-4 md:px-6">
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => setPageSelection({ queryFilterKey, page })}
          />
        </div>
      )}
    </div>
  );
}

const columnsClassName =
  "grid grid-cols-[minmax(0,4fr)_minmax(0,3fr)_minmax(0,3fr)_5rem_2rem] items-center gap-4 px-4 md:px-6";

type UserRowData = Awaited<
  ReturnType<typeof getPaginatedUsers>
>["users"][number];

function UserRow({ user }: { user: UserRowData }) {
  return (
    <div className={cn(columnsClassName, "hover:bg-muted/40 py-3")}>
      <div className="min-w-0">
        <p className="text-foreground truncate text-sm font-medium">
          {user.email}
        </p>
        <p className="text-muted-foreground truncate text-sm">
          {user.username}
        </p>
      </div>
      <SubscriptionStatusLabel status={user.subscriptionStatus} />
      <p className="text-muted-foreground truncate text-sm">
        {user.paymentProcessorUserId}
      </p>
      <AdminSwitch {...user} />
      <DropdownEditDelete />
    </div>
  );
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

function AdminSwitch({ id, isAdmin }: Pick<User, "id" | "isAdmin">) {
  const { data: currentUser } = useAuth();
  const isCurrentUser = currentUser?.id === id;

  return (
    <Switch
      checked={isAdmin}
      onCheckedChange={async (value) => {
        try {
          await updateIsUserAdminById({ id: id, isAdmin: value });
        } catch (error) {
          toast({
            title: "Admin rights could not be changed",
            description: error instanceof Error ? error.message : undefined,
            variant: "destructive",
          });
        }
      }}
      disabled={isCurrentUser}
    />
  );
}

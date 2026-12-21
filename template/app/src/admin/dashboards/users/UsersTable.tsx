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
import { useDebounce } from "../../../client/hooks/useDebounce";
import { cn } from "../../../client/utils";
import { LoadingSpinner } from "../../layout/LoadingSpinner";
import { DropdownEditDelete } from "./DropdownEditDelete";
import { Pagination } from "./Pagination";
import { SubscriptionStatusLabel } from "./SubscriptionStatusLabel";
import {
  noUsersFilters,
  type UsersFilters,
  UsersTableFilters,
} from "./UsersTableFilters";

export function UsersTable() {
  const [filters, setFilters] = useState<UsersFilters>(noUsersFilters);
  // Clearing the email applies at once, so that clearing all the filters
  // is a single change. Typing is debounced.
  const debouncedEmail = useDebounce(
    filters.email,
    filters.email === "" ? 0 : 300,
  );
  const emailContains = filters.email === "" ? "" : debouncedEmail;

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
  const selectedPage =
    pageSelection.queryFilterKey === queryFilterKey ? pageSelection.page : 1;

  const [totalPages, setTotalPages] = useState(0);
  const currentPage = Math.min(selectedPage, Math.max(totalPages, 1));

  // Keeping the previous page of users on screen while the next one loads
  // stops the table and the page input from unmounting on every change.
  const { data, isLoading, isFetching, isPreviousData, error, refetch } =
    useQuery(
      getPaginatedUsers,
      { skipPages: currentPage - 1, filter: queryFilter },
      { keepPreviousData: true },
    );

  if (data && data.totalPages !== totalPages) {
    setTotalPages(data.totalPages);
  }
  if (selectedPage !== currentPage) {
    // The selected page no longer exists, so the selection moves to the last
    // page instead of jumping back once the total grows again.
    setPageSelection({ queryFilterKey, page: currentPage });
  }

  const hasNoMatchingUsers =
    data !== undefined && !isPreviousData && data.totalPages === 0;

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

      {isLoading && <LoadingSpinner />}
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
      {hasNoMatchingUsers && (
        <TableMessage
          title="No users match these filters"
          description="Change or clear the filters to see more users."
          action={{
            label: "Clear filters",
            onClick: () => setFilters(noUsersFilters),
          }}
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

      {totalPages > 0 && (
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
  action: { label: string; onClick: () => void; disabled?: boolean };
}

function TableMessage({ title, description, action }: TableMessageProps) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-16 text-center">
      <p className="text-foreground text-sm font-medium">{title}</p>
      <p className="text-muted-foreground text-sm">{description}</p>
      <Button
        variant="outline"
        size="sm"
        className="mt-3"
        disabled={action.disabled}
        onClick={action.onClick}
      >
        {action.label}
      </Button>
    </div>
  );
}

function AdminSwitch({ id, isAdmin }: Pick<User, "id" | "isAdmin">) {
  const { data: currentUser } = useAuth();
  const isCurrentUser = currentUser?.id === id;

  return (
    <Switch
      checked={isAdmin}
      onCheckedChange={(value) =>
        updateIsUserAdminById({ id: id, isAdmin: value })
      }
      disabled={isCurrentUser}
    />
  );
}

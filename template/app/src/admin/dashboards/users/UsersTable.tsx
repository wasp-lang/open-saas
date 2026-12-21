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
  noUsersFilters,
  type UsersFilters,
  UsersTableFilters,
} from "./UsersTableFilters";

export function UsersTable() {
  const [filters, setFilters] = useState(noUsersFilters);

  // A typed email applies once the typing pauses. Other changes apply at once.
  const pausedFilters = useDebounce(filters, 300);
  const isEmailBeingTyped = filters.email !== pausedFilters.email;
  const appliedFilters = isEmailBeingTyped ? pausedFilters : filters;

  // The page is kept together with the filters it was selected under, so
  // that any change of the filters starts from the first page.
  const [selectedPage, setSelectedPage] = useState({
    page: 1,
    filters: appliedFilters,
  });
  const isPageSelectedUnderAppliedFilters =
    selectedPage.filters === appliedFilters;
  const page = isPageSelectedUnderAppliedFilters ? selectedPage.page : 1;
  const selectPage = (page: number) =>
    setSelectedPage({ page, filters: appliedFilters });

  const usersQuery = {
    skipPages: page - 1,
    filter: getUsersQueryFilter(appliedFilters),
  };
  const {
    data: currentData,
    isLoading,
    isFetching,
    isSuccess,
    error,
    refetch,
  } = useQuery(getPaginatedUsers, usersQuery);

  // Keeping the users loaded last on screen while the next ones load stops
  // the table from collapsing on every change.
  const lastLoadedData = useLastDefined(currentData);
  const previousData = isLoading ? lastLoadedData : undefined;
  const data = currentData ?? previousData;
  const isPreviousData = currentData === undefined && data !== undefined;

  // The last page takes over when the selected one no longer exists. This
  // waits for a successful request to settle, so that neither a cached result
  // that is being refreshed nor a failed refresh moves the page.
  if (currentData && isSuccess && !isFetching) {
    const lastPage = Math.max(currentData.totalPages, 1);
    if (page > lastPage) {
      selectPage(lastPage);
    }
  }

  const totalPages = (currentData ?? lastLoadedData)?.totalPages;
  const isTotalPagesOfOtherFilters =
    currentData === undefined && !isPageSelectedUnderAppliedFilters;
  const hasAppliedFilters = Object.keys(usersQuery.filter).length > 0;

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

      <div className={cn(columnsClassName, "bg-muted/40 border-y py-3")}>
        <p className="text-muted-foreground text-sm font-medium">User</p>
        <p className="text-muted-foreground text-sm font-medium">
          Subscription
        </p>
        <p className="text-muted-foreground text-sm font-medium">Customer ID</p>
        <p className="text-muted-foreground text-sm font-medium">Admin</p>
      </div>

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
      <div
        aria-busy={isPreviousData}
        className={cn("divide-y", isPreviousData && "opacity-60")}
      >
        {data?.users.map((user) => (
          <UserRow key={user.id} user={user} />
        ))}
      </div>

      {hasPagination && (
        <div className="flex justify-end border-t p-4 md:px-6">
          <Pagination
            // A page typed under other filters is dropped with them.
            key={JSON.stringify(usersQuery.filter)}
            page={page}
            totalPages={totalPages}
            disabled={isTotalPagesOfOtherFilters}
            onPageChange={selectPage}
          />
        </div>
      )}
    </div>
  );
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

function AdminSwitch({
  id,
  isAdmin,
  email,
}: Pick<User, "id" | "isAdmin" | "email">) {
  const { data: currentUser } = useAuth();
  const isCurrentUser = currentUser?.id === id;

  return (
    <Switch
      aria-label={email ? `Admin rights for ${email}` : "Admin rights"}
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

function useLastDefined<T>(value: T | undefined): T | undefined {
  const [lastDefined, setLastDefined] = useState(value);
  if (value !== undefined && value !== lastDefined) {
    setLastDefined(value);
  }

  return value ?? lastDefined;
}

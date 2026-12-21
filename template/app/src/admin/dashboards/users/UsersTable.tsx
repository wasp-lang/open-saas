import { useReducer, useState } from "react";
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
import { UsersTableFilters } from "./UsersTableFilters";
import {
  getUsersQuery,
  hasAppliedUsersFilters,
  initialUsersTableState,
  noUsersFilters,
  type UsersFilters,
  type UsersTableAction,
  usersTableReducer,
} from "./usersTableState";

export function UsersTable() {
  const [state, dispatch] = useReducer(
    usersTableReducer,
    initialUsersTableState,
  );
  const { filters, page, totalPages } = state;
  const setFilters = (filters: UsersFilters) =>
    dispatch({ type: "filtersChanged", filters });
  const pausedEmail = useDebounce(filters.email, 300);

  const usersQuery = getUsersQuery(state);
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

  // These are dispatched during render, so that the state and what the
  // query returned never show up out of step with each other.
  const dispatchIfItChangesState = (action: UsersTableAction) => {
    if (usersTableReducer(state, action) !== state) {
      dispatch(action);
    }
  };
  dispatchIfItChangesState({ type: "emailTypingPaused", email: pausedEmail });
  // Waits for the request to settle, so that a cached result that is being
  // refreshed doesn't move the page. A failed refresh doesn't move it either:
  // its cached result only stands in for a page count that is outdated.
  const isSettled = !isFetching && (isSuccess || state.isTotalPagesOutdated);
  if (currentData && isSettled) {
    dispatchIfItChangesState({
      type: "usersLoaded",
      query: usersQuery,
      totalPages: currentData.totalPages,
    });
  }

  const hasNoUsers = currentData?.totalPages === 0;
  const hasFailedWithoutUsers = Boolean(error) && data === undefined;
  const hasPages = totalPages !== undefined && totalPages > 0;
  const isPageCountOfOtherFilters =
    hasFailedWithoutUsers && state.isTotalPagesOutdated;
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
      {hasNoUsers && hasAppliedUsersFilters(state) && (
        <TableMessage
          title="No users match these filters"
          description="Change or clear the filters to see more users."
          action={{
            label: "Clear filters",
            onClick: () => setFilters(noUsersFilters),
          }}
        />
      )}
      {hasNoUsers && !hasAppliedUsersFilters(state) && (
        <TableMessage
          title="No users yet"
          description="Users show up here once they sign up."
        />
      )}
      <div
        aria-busy={isPreviousData}
        className={cn("divide-y", isPreviousData && "opacity-60")}
      >
        {data?.users.map((user) => <UserRow key={user.id} user={user} />)}
      </div>

      {hasPages && !isPageCountOfOtherFilters && (
        <div className="flex justify-end border-t p-4 md:px-6">
          <Pagination
            // A page typed under other filters is dropped with them.
            key={JSON.stringify(usersQuery.filter)}
            page={page}
            totalPages={totalPages}
            disabled={state.isTotalPagesOutdated}
            onPageChange={(page) => dispatch({ type: "pageSelected", page })}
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

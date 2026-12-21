import { useMemo, useState } from "react";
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
  const debouncedEmail = useDebounce(filters.email, 300);

  const queryFilter = useMemo(
    () => ({
      ...(debouncedEmail && { emailContains: debouncedEmail }),
      ...(filters.isAdmin !== undefined && { isAdmin: filters.isAdmin }),
      ...(filters.subscriptionStatuses.length > 0 && {
        subscriptionStatusIn: filters.subscriptionStatuses,
      }),
    }),
    [debouncedEmail, filters.isAdmin, filters.subscriptionStatuses],
  );

  // The selected page belongs to the filter it was selected under, so a new
  // filter starts from the first page.
  const [pageSelection, setPageSelection] = useState({
    filter: queryFilter,
    page: 1,
  });
  const selectedPage =
    pageSelection.filter === queryFilter ? pageSelection.page : 1;

  const [totalPages, setTotalPages] = useState(0);
  const currentPage = Math.min(selectedPage, Math.max(totalPages, 1));

  // Keeping the previous page of users on screen while the next one loads
  // stops the table and the page input from unmounting on every change.
  const { data, isLoading, isPreviousData, error, refetch } = useQuery(
    getPaginatedUsers,
    { skipPages: currentPage - 1, filter: queryFilter },
    { keepPreviousData: true },
  );

  if (data && data.totalPages !== totalPages) {
    setTotalPages(data.totalPages);
  }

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
      {error && (
        <TableMessage
          title="Users could not be loaded"
          description={error.message}
          action={{ label: "Try again", onClick: () => refetch() }}
        />
      )}
      {data?.users.length === 0 && (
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
            onPageChange={(page) =>
              setPageSelection({ filter: queryFilter, page })
            }
          />
        </div>
      )}
    </div>
  );
}

const columnsClassName =
  "grid grid-cols-[minmax(0,4fr)_minmax(0,3fr)_minmax(0,3fr)_5rem_2rem] items-center gap-4 px-4 md:px-6";

type UserRowData = Pick<
  User,
  | "id"
  | "email"
  | "username"
  | "subscriptionStatus"
  | "paymentProcessorUserId"
  | "isAdmin"
>;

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
  action: { label: string; onClick: () => void };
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

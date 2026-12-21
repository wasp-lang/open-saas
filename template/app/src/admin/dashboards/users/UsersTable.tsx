import { useMemo, useState } from "react";
import { useAuth } from "wasp/client/auth";
import {
  getPaginatedUsers,
  updateIsUserAdminById,
  useQuery,
} from "wasp/client/operations";
import { type User } from "wasp/entities";
import { Switch } from "../../../client/components/ui/switch";
import { useDebounce } from "../../../client/hooks/useDebounce";
import { cn } from "../../../client/utils";
import { LoadingSpinner } from "../../layout/LoadingSpinner";
import { DropdownEditDelete } from "./DropdownEditDelete";
import { PageNumberInput } from "./PageNumberInput";
import {
  ActiveSubscriptionStatusFilters,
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
  const { data, isLoading, isPreviousData, error } = useQuery(
    getPaginatedUsers,
    { skipPages: currentPage - 1, filter: queryFilter },
    { keepPreviousData: true },
  );

  if (data && data.totalPages !== totalPages) {
    setTotalPages(data.totalPages);
  }

  const setSubscriptionStatuses = (
    subscriptionStatuses: UsersFilters["subscriptionStatuses"],
  ) => setFilters({ ...filters, subscriptionStatuses });

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border bg-card rounded-sm border shadow-sm">
        <div className="bg-muted/40 flex w-full flex-col items-start justify-between gap-3 p-6">
          <span className="text-sm font-medium">Filters:</span>
          <div className="flex w-full items-center justify-between gap-3 px-2">
            <UsersTableFilters filters={filters} onFiltersChange={setFilters} />
            {totalPages > 0 && (
              <PageNumberInput
                page={currentPage}
                totalPages={totalPages}
                onPageChange={(page) =>
                  setPageSelection({ filter: queryFilter, page })
                }
              />
            )}
          </div>
          <ActiveSubscriptionStatusFilters
            selectedStatuses={filters.subscriptionStatuses}
            onSelectedStatusesChange={setSubscriptionStatuses}
          />
        </div>

        <div className="border-border py-4.5 grid grid-cols-9 border-t-4 px-4 md:px-6">
          <div className="col-span-3 flex items-center">
            <p className="font-medium">Email / Username</p>
          </div>
          <div className="col-span-2 flex items-center">
            <p className="font-medium">Subscription Status</p>
          </div>
          <div className="col-span-2 flex items-center">
            <p className="font-medium">Stripe ID</p>
          </div>
          <div className="col-span-1 flex items-center">
            <p className="font-medium">Is Admin</p>
          </div>
          <div className="col-span-1 flex items-center">
            <p className="font-medium"></p>
          </div>
        </div>
        {isLoading && <LoadingSpinner />}
        {error && (
          <p className="text-destructive px-4 py-6 text-sm md:px-6">
            Failed to load users: {error.message}
          </p>
        )}
        {data?.users.length === 0 && (
          <p className="text-muted-foreground px-4 py-6 text-sm md:px-6">
            No users match the filters.
          </p>
        )}
        <div className={cn(isPreviousData && "opacity-60")}>
          {data?.users.map((user) => (
            <UserRow key={user.id} user={user} />
          ))}
        </div>
      </div>
    </div>
  );
}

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
    <div className="py-4.5 grid grid-cols-9 gap-4 px-4 md:px-6">
      <div className="col-span-3 flex items-center">
        <div className="flex flex-col gap-1">
          <p className="text-foreground text-sm">{user.email}</p>
          <p className="text-foreground text-sm">{user.username}</p>
        </div>
      </div>
      <div className="col-span-2 flex items-center">
        <p className="text-foreground text-sm">{user.subscriptionStatus}</p>
      </div>
      <div className="col-span-2 flex items-center">
        <p className="text-muted-foreground text-sm">
          {user.paymentProcessorUserId}
        </p>
      </div>
      <div className="col-span-1 flex items-center">
        <div className="text-foreground text-sm">
          <AdminSwitch {...user} />
        </div>
      </div>
      <div className="col-span-1 flex items-center">
        <DropdownEditDelete />
      </div>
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

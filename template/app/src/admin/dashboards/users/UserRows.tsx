import { type getPaginatedUsers } from "wasp/client/operations";
import { Switch } from "../../../client/components/ui/switch";
import { cn } from "../../../client/utils";
import { DropdownEditDelete } from "./DropdownEditDelete";
import { SubscriptionStatusLabel } from "./SubscriptionStatusLabel";

export type UserRowData = Awaited<
  ReturnType<typeof getPaginatedUsers>
>["users"][number];

interface UserRowsProps {
  users: UserRowData[];
  /** Dims the rows, for users that are about to be replaced. */
  isOutdated: boolean;
  /** The signed in user, whose admin rights can't be changed. */
  currentUserId: UserRowData["id"] | undefined;
  onIsAdminChange: (user: UserRowData, isAdmin: boolean) => void;
}

export function UserRows({
  users,
  isOutdated,
  currentUserId,
  onIsAdminChange,
}: UserRowsProps) {
  return (
    <div
      aria-busy={isOutdated}
      className={cn("divide-y", isOutdated && "opacity-60")}
    >
      {users.map((user) => (
        <UserRow
          key={user.id}
          user={user}
          isCurrentUser={user.id === currentUserId}
          onIsAdminChange={(isAdmin) => onIsAdminChange(user, isAdmin)}
        />
      ))}
    </div>
  );
}

export function UserRowsHeader() {
  return (
    <div className={cn(columnsClassName, "bg-muted/40 border-y py-3")}>
      <p className="text-muted-foreground text-sm font-medium">User</p>
      <p className="text-muted-foreground text-sm font-medium">Subscription</p>
      <p className="text-muted-foreground text-sm font-medium">Customer ID</p>
      <p className="text-muted-foreground text-sm font-medium">Admin</p>
    </div>
  );
}

const columnsClassName =
  "grid grid-cols-[minmax(0,4fr)_minmax(0,3fr)_minmax(0,3fr)_5rem_2rem] items-center gap-4 px-4 md:px-6";

interface UserRowProps {
  user: UserRowData;
  isCurrentUser: boolean;
  onIsAdminChange: (isAdmin: boolean) => void;
}

function UserRow({ user, isCurrentUser, onIsAdminChange }: UserRowProps) {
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
      <Switch
        aria-label={
          user.email ? `Admin rights for ${user.email}` : "Admin rights"
        }
        checked={user.isAdmin}
        disabled={isCurrentUser}
        onCheckedChange={onIsAdminChange}
      />
      <DropdownEditDelete />
    </div>
  );
}

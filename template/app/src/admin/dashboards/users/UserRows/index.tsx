import { cn } from "../../../../client/utils";
import { UserRow, type UserRowData, userRowColumnsClassName } from "./UserRow";

export { type UserRowData };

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
    <div className={cn(userRowColumnsClassName, "bg-muted/40 border-y py-3")}>
      <p className="text-muted-foreground text-sm font-medium">User</p>
      <p className="text-muted-foreground text-sm font-medium">Subscription</p>
      <p className="text-muted-foreground text-sm font-medium">Customer ID</p>
      <p className="text-muted-foreground text-sm font-medium">Admin</p>
    </div>
  );
}

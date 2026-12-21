import { type UserSubscriptionStatus } from "./SubscriptionStatusLabel";

export interface UsersTableState {
  /** What the filter controls show. */
  filters: UsersFilters;
  /** The email the list is filtered by. It trails `filters.email` while the user types. */
  appliedEmail: string;
  page: number;
  /** Unknown until users load for the applied filters. */
  totalPages: number | undefined;
}

export interface UsersFilters {
  email: string;
  isAdmin: boolean | undefined;
  subscriptionStatuses: UserSubscriptionStatus[];
}

export type UsersTableAction =
  | { type: "filtersChanged"; filters: UsersFilters }
  | { type: "emailTypingPaused" }
  | { type: "pageSelected"; page: number }
  | {
      type: "usersReceived";
      /** The query that the received users answer. */
      query: UsersQuery;
      totalPages: number;
      /** False for a cached result that is still being refreshed. */
      isUpToDate: boolean;
    };

export interface UsersQuery {
  skipPages: number;
  filter: {
    emailContains?: string;
    isAdmin?: boolean;
    subscriptionStatusIn?: UserSubscriptionStatus[];
  };
}

export const noUsersFilters: UsersFilters = {
  email: "",
  isAdmin: undefined,
  subscriptionStatuses: [],
};

export const initialUsersTableState: UsersTableState = {
  filters: noUsersFilters,
  appliedEmail: "",
  page: 1,
  totalPages: undefined,
};

/**
 * Returns the same state object when the action changes nothing.
 */
export function usersTableReducer(
  state: UsersTableState,
  action: UsersTableAction,
): UsersTableState {
  switch (action.type) {
    case "filtersChanged": {
      // Clearing the email applies at once, so that clearing all the filters
      // is a single change. A typed email applies once the typing pauses.
      const isEmailCleared = action.filters.email.trim() === "";
      return applyFilters(state, {
        filters: action.filters,
        appliedEmail: isEmailCleared ? "" : state.appliedEmail,
      });
    }
    case "emailTypingPaused":
      return applyFilters(state, {
        filters: state.filters,
        appliedEmail: state.filters.email.trim(),
      });
    case "pageSelected":
      return action.page === state.page
        ? state
        : { ...state, page: action.page };
    case "usersReceived": {
      if (!isSameQuery(action.query, getUsersQuery(state))) {
        return state;
      }

      // The page moves to the last one when it no longer exists. Only an up
      // to date result may move it, so that an outdated cached result can't.
      const lastPage = Math.max(action.totalPages, 1);
      const page =
        action.isUpToDate && state.page > lastPage ? lastPage : state.page;

      return page === state.page && action.totalPages === state.totalPages
        ? state
        : { ...state, page, totalPages: action.totalPages };
    }
  }
}

export function getUsersQuery(state: UsersTableState): UsersQuery {
  const { isAdmin, subscriptionStatuses } = state.filters;

  return {
    skipPages: state.page - 1,
    filter: {
      ...(state.appliedEmail && { emailContains: state.appliedEmail }),
      ...(isAdmin !== undefined && { isAdmin }),
      ...(subscriptionStatuses.length > 0 && {
        subscriptionStatusIn: subscriptionStatuses,
      }),
    },
  };
}

export function hasActiveUsersFilters(filters: UsersFilters): boolean {
  return (
    filters.email.trim() !== "" ||
    filters.isAdmin !== undefined ||
    filters.subscriptionStatuses.length > 0
  );
}

/**
 * A change to the filter that the list is queried with starts from the first
 * page, with an unknown number of pages.
 */
function applyFilters(
  state: UsersTableState,
  applied: Pick<UsersTableState, "filters" | "appliedEmail">,
): UsersTableState {
  const isUnchanged =
    applied.filters === state.filters &&
    applied.appliedEmail === state.appliedEmail;
  if (isUnchanged) {
    return state;
  }

  const nextState = { ...state, ...applied };
  const isQueryFilterChanged = !isSameQueryFilter(
    getUsersQuery(nextState),
    getUsersQuery(state),
  );

  return isQueryFilterChanged
    ? { ...nextState, page: 1, totalPages: undefined }
    : nextState;
}

function isSameQuery(a: UsersQuery, b: UsersQuery): boolean {
  return a.skipPages === b.skipPages && isSameQueryFilter(a, b);
}

function isSameQueryFilter(a: UsersQuery, b: UsersQuery): boolean {
  return JSON.stringify(a.filter) === JSON.stringify(b.filter);
}

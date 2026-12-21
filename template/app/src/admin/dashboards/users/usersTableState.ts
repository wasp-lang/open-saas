import { type UserSubscriptionStatus } from "./SubscriptionStatusLabel";

export interface UsersTableState {
  /** What the filter controls show. */
  filters: UsersFilters;
  /** The email the list is filtered by. It trails `filters.email` while the user types. */
  appliedEmail: string;
  page: number;
  /** The page count of the users loaded last. Unknown until users load. */
  totalPages: number | undefined;
  /** True while `totalPages` still belongs to the filters applied before. */
  isTotalPagesOutdated: boolean;
}

export interface UsersFilters {
  email: string;
  isAdmin: boolean | undefined;
  subscriptionStatuses: UserSubscriptionStatus[];
}

export type UsersTableAction =
  | { type: "filtersChanged"; filters: UsersFilters }
  | {
      type: "emailTypingPaused";
      /** The email that the user stopped typing at. */
      email: string;
    }
  | { type: "pageSelected"; page: number }
  | {
      type: "usersLoaded";
      /** The query that the loaded users answer. */
      query: UsersQuery;
      totalPages: number;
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
  isTotalPagesOutdated: false,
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
      // A typed email applies once the typing pauses. Everything else
      // applies at once, and takes the typed email along, so that changing
      // or clearing several filters is a single change.
      const isOnlyEmailTyped =
        action.filters.email.trim() !== "" &&
        action.filters.isAdmin === state.filters.isAdmin &&
        action.filters.subscriptionStatuses ===
          state.filters.subscriptionStatuses;

      return applyFilters(state, {
        filters: action.filters,
        appliedEmail: isOnlyEmailTyped
          ? state.appliedEmail
          : action.filters.email.trim(),
      });
    }
    case "emailTypingPaused": {
      const isEmailStillCurrent = action.email === state.filters.email;
      return isEmailStillCurrent
        ? applyFilters(state, {
            filters: state.filters,
            appliedEmail: action.email.trim(),
          })
        : state;
    }
    case "pageSelected":
      return action.page === state.page
        ? state
        : { ...state, page: action.page };
    case "usersLoaded": {
      if (!isSameQuery(action.query, getUsersQuery(state))) {
        return state;
      }

      // The page moves to the last one when it no longer exists.
      const page = Math.min(state.page, Math.max(action.totalPages, 1));
      const isUnchanged =
        page === state.page &&
        action.totalPages === state.totalPages &&
        !state.isTotalPagesOutdated;

      return isUnchanged
        ? state
        : {
            ...state,
            page,
            totalPages: action.totalPages,
            isTotalPagesOutdated: false,
          };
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

export function hasAppliedUsersFilters(state: UsersTableState): boolean {
  return Object.keys(getUsersQuery(state).filter).length > 0;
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
 * page, and leaves the page count outdated until its users load.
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
    ? { ...nextState, page: 1, isTotalPagesOutdated: true }
    : nextState;
}

function isSameQuery(a: UsersQuery, b: UsersQuery): boolean {
  return a.skipPages === b.skipPages && isSameQueryFilter(a, b);
}

function isSameQueryFilter(a: UsersQuery, b: UsersQuery): boolean {
  return JSON.stringify(a.filter) === JSON.stringify(b.filter);
}

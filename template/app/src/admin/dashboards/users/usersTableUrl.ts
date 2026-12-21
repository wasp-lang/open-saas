import { useSearchParams } from "react-router";
import {
  type UserSubscriptionStatus,
  userSubscriptionStatuses,
} from "./SubscriptionStatusLabel";
import { type UsersFilters } from "./UsersTableFilters";

interface UsersTableUrlState {
  filters: UsersFilters;
  page: number;
}

interface PageNavigationOptions {
  /** Replaces the current history entry instead of adding one. */
  replace?: boolean;
  /** Applies the URL before returning. Not available inside effects. */
  flushSync?: boolean;
}

/**
 * The filters and the page of the users table, kept in the URL's search
 * params.
 */
export function useUsersTableUrl() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { filters, page } = parseSearchParams(searchParams);

  const navigateTo = (
    state: UsersTableUrlState,
    options: PageNavigationOptions,
  ) => setSearchParams(toSearchParams(state, searchParams), options);

  return {
    filters,
    page,
    /**
     * Starts from the first page. Typing an email replaces the history
     * entry, so that going back doesn't step through every pause.
     */
    setFilters: (nextFilters: UsersFilters) =>
      navigateTo(
        { filters: nextFilters, page: 1 },
        { replace: nextFilters.email !== filters.email, flushSync: true },
      ),
    setPage: (
      nextPage: number,
      options: PageNavigationOptions = { flushSync: true },
    ) => navigateTo({ filters, page: nextPage }, options),
  };
}

const emailParam = "email";
const isAdminParam = "isAdmin";
const subscriptionStatusParam = "subscriptionStatus";
const pageParam = "page";

/** Stands for users who have never subscribed, whose status is `null`. */
const neverSubscribedParamValue = "none";

function parseSearchParams(searchParams: URLSearchParams): UsersTableUrlState {
  return {
    filters: {
      email: searchParams.get(emailParam) ?? "",
      isAdmin: parseIsAdmin(searchParams.get(isAdminParam)),
      subscriptionStatuses: userSubscriptionStatuses.filter((status) =>
        searchParams
          .getAll(subscriptionStatusParam)
          .includes(toSubscriptionStatusParamValue(status)),
      ),
    },
    page: parsePage(searchParams.get(pageParam)),
  };
}

/**
 * Leaves out everything that is at its default, and keeps the search params
 * that don't belong to the users table.
 */
function toSearchParams(
  { filters, page }: UsersTableUrlState,
  currentSearchParams: URLSearchParams,
): URLSearchParams {
  const searchParams = new URLSearchParams(currentSearchParams);
  [emailParam, isAdminParam, subscriptionStatusParam, pageParam].forEach(
    (param) => searchParams.delete(param),
  );

  if (filters.email) {
    searchParams.set(emailParam, filters.email);
  }
  if (filters.isAdmin !== undefined) {
    searchParams.set(isAdminParam, String(filters.isAdmin));
  }
  filters.subscriptionStatuses.forEach((status) =>
    searchParams.append(
      subscriptionStatusParam,
      toSubscriptionStatusParamValue(status),
    ),
  );
  if (page > 1) {
    searchParams.set(pageParam, String(page));
  }

  return searchParams;
}

function parseIsAdmin(value: string | null): boolean | undefined {
  switch (value) {
    case "true":
      return true;
    case "false":
      return false;
    default:
      return undefined;
  }
}

function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

function toSubscriptionStatusParamValue(
  status: UserSubscriptionStatus,
): string {
  return status ?? neverSubscribedParamValue;
}

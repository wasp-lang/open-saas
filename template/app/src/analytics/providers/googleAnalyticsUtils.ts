import { BetaAnalyticsDataClient } from "@google-analytics/data";
import { env } from "wasp/server";

const PRIVATE_KEY = Buffer.from(
  env.GOOGLE_ANALYTICS_PRIVATE_KEY,
  "base64",
).toString("utf-8");

const analyticsDataClient = new BetaAnalyticsDataClient({
  credentials: {
    client_email: env.GOOGLE_ANALYTICS_CLIENT_EMAIL,
    private_key: PRIVATE_KEY,
  },
});

export async function getSources() {
  const [response] = await analyticsDataClient.runReport({
    property: `properties/${env.GOOGLE_ANALYTICS_PROPERTY_ID}`,
    dateRanges: [
      {
        startDate: "2020-01-01",
        endDate: "today",
      },
    ],
    // for a list of dimensions and metrics see https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema
    dimensions: [
      {
        name: "source",
      },
    ],
    metrics: [
      {
        name: "activeUsers",
      },
    ],
  });

  if (!response?.rows) {
    throw new Error("No response from Google Analytics");
  }

  const activeUsersPerReferrer = response.rows
    .map((row) => {
      const source = row.dimensionValues?.[0]?.value;
      const visitors = row.metricValues?.[0]?.value;
      if (source && visitors) {
        return { source, visitors };
      }
    })
    .filter(Boolean);

  return activeUsersPerReferrer;
}

export async function getDailyPageViews() {
  const totalViews = await getTotalPageViews();
  const prevDayViewsChangePercent = await getPrevDayViewsChangePercent();

  return {
    totalViews,
    prevDayViewsChangePercent,
  };
}

async function getTotalPageViews() {
  const [response] = await analyticsDataClient.runReport({
    property: `properties/${env.GOOGLE_ANALYTICS_PROPERTY_ID}`,
    dateRanges: [
      {
        startDate: "2020-01-01", // go back to earliest date of your app
        endDate: "today",
      },
    ],
    metrics: [
      {
        name: "screenPageViews",
      },
    ],
  });
  const totalViewsStr = response.rows?.[0]?.metricValues?.[0]?.value;
  if (!totalViewsStr) {
    throw new Error("No response from Google Analytics");
  }
  const totalViews = parseInt(totalViewsStr);
  return totalViews;
}

async function getPrevDayViewsChangePercent() {
  // GA omits rows for date ranges with zero views, so look them up by name
  // and treat a missing row as 0 views.
  const [response] = await analyticsDataClient.runReport({
    property: `properties/${env.GOOGLE_ANALYTICS_PROPERTY_ID}`,
    dateRanges: [
      { name: "yesterday", startDate: "yesterday", endDate: "yesterday" },
      {
        name: "dayBeforeYesterday",
        startDate: "2daysAgo",
        endDate: "2daysAgo",
      },
    ],
    metrics: [
      {
        name: "screenPageViews",
      },
    ],
  });

  const getViewsForDateRange = (dateRangeName: string) => {
    const row = response.rows?.find(
      (row) => row.dimensionValues?.[0]?.value === dateRangeName,
    );
    return parseInt(row?.metricValues?.[0]?.value ?? "0");
  };
  const viewsFromYesterday = getViewsForDateRange("yesterday");
  const viewsFromDayBeforeYesterday =
    getViewsForDateRange("dayBeforeYesterday");

  if (viewsFromDayBeforeYesterday === 0) {
    return "0";
  }

  const change =
    ((viewsFromYesterday - viewsFromDayBeforeYesterday) /
      viewsFromDayBeforeYesterday) *
    100;

  return change.toFixed(0);
}

import { queryOptions } from "@tanstack/react-query";
import { api } from "../../api/api";

// The requests page and the admin tab's count share one query.
export const requestsQuery = queryOptions({
  queryKey: ["admin", "requests"],
  queryFn: () => api.listOpenRequests(),
});

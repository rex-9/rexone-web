import { QueryClient } from "@tanstack/react-query";
import {
  PersistedClient,
  Persister,
} from "@tanstack/react-query-persist-client";
import { get, set, del } from "idb-keyval";
import AppConfig from "../AppConfig";

const THIRTY_DAYS_MS = 1000 * 60 * 60 * 24 * 30;
const FIVE_MINUTES_MS = 1000 * 60 * 5;
export const REACT_QUERY_CACHE_KEY = `${AppConfig.APP_SLUG}_react_query_cache`;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: THIRTY_DAYS_MS,
      staleTime: FIVE_MINUTES_MS,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const idbPersister: Persister = {
  persistClient: async (persistedClient: PersistedClient): Promise<void> => {
    await set(REACT_QUERY_CACHE_KEY, persistedClient);
  },
  restoreClient: async (): Promise<PersistedClient | undefined> => {
    return await get<PersistedClient>(REACT_QUERY_CACHE_KEY);
  },
  removeClient: async (): Promise<void> => {
    await del(REACT_QUERY_CACHE_KEY);
  },
};

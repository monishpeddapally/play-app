import { createTRPCReact } from "@trpc/react-query";
import { createTRPCProxyClient, httpLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "@/backend/trpc/app-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const trpc = createTRPCReact<AppRouter>();

const getBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_RORK_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_RORK_API_BASE_URL;
  }

  console.warn(
    "No base url found, please set EXPO_PUBLIC_RORK_API_BASE_URL. Using fallback."
  );
  return "http://localhost:8081";
};

export const trpcClient = trpc.createClient({
  links: [
    httpLink({
      url: `${getBaseUrl()}/api/trpc`,
      transformer: superjson,
      async headers() {
        const token = await AsyncStorage.getItem("authToken");
        console.log('[tRPC Client] Auth token present:', !!token);
        if (token) {
          console.log('[tRPC Client] Token length:', token.length);
          console.log('[tRPC Client] Token preview:', token.substring(0, 30) + '...');
        }
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

export const trpcVanilla = createTRPCProxyClient<AppRouter>({
  links: [
    httpLink({
      url: `${getBaseUrl()}/api/trpc`,
      transformer: superjson,
      async headers() {
        const token = await AsyncStorage.getItem("authToken");
        console.log('[tRPC Vanilla] Auth token present:', !!token);
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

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

  throw new Error(
    "No base url found, please set EXPO_PUBLIC_RORK_API_BASE_URL"
  );
};

export const trpcClient = trpc.createClient({
  links: [
    httpLink({
      url: `${getBaseUrl()}/api/trpc`,
      transformer: superjson,
      async headers() {
        const token = await AsyncStorage.getItem("authToken");
        return token ? { authorization: `Bearer ${token}` } : {};
      },
      fetch: async (url, options) => {
        console.log('[tRPC] Request to:', url);
        try {
          const response = await fetch(url, options);
          console.log('[tRPC] Response status:', response.status);
          
          const text = await response.text();
          console.log('[tRPC] Response body preview:', text.substring(0, 200));
          
          if (!text) {
            throw new Error('Empty response from server');
          }
          
          try {
            JSON.parse(text);
          } catch {
            console.error('[tRPC] Invalid JSON response:', text.substring(0, 500));
            throw new Error(`Server returned invalid response: ${text.substring(0, 100)}`);
          }
          
          return new Response(text, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
          });
        } catch (error: any) {
          console.error('[tRPC] Fetch error:', error.message);
          throw error;
        }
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
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

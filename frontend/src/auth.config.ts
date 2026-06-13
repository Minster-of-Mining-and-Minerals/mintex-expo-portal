import CredentialsProvider from "next-auth/providers/credentials";
import type { NextAuthConfig } from "next-auth";
import { getServerApiBaseUrl } from "@/lib/serverApiUrl";

export default {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials) return null;

        const { email, password } = credentials;
        const apiBase = getServerApiBaseUrl();

        try {
          const res = await fetch(`${apiBase}/auth/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password }),
          });

          const data = await res.json().catch(() => null);

          if (!res.ok || !data?.success) {
            console.error(
              "Login authorize failed:",
              res.status,
              data?.message || data
            );
            return null;
          }

          const user = data.data.user;

          return {
            accessToken: data.token,
            id: user.user_id,
            email: user.email,
            name: user.full_name,
            is_first_logged_in: user.is_first_logged_in,
            structure: user.structure,
            apk_role: user.apk_role ?? null,
          };
        } catch (err) {
          console.error("Authorize error:", apiBase, err);
          return null;
        }
      },
    }),
  ],
} satisfies NextAuthConfig;

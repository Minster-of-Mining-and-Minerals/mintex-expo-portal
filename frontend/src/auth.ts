import NextAuth from "next-auth";
import authConfig from "./auth.config";
import { JWT } from "next-auth/jwt";
import { getServerApiBaseUrl } from "@/lib/serverApiUrl";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  trustHost: true,
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days to match backend JWT
    updateAge: 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        return {
          ...token,
          id: user.id,
          accessToken: user.accessToken,
          is_first_logged_in: user.is_first_logged_in,
          structure: user.structure,
          apk_role: user.apk_role ?? null,
        };
      }
      if (token.exp && token.exp < Date.now() / 1000) {
        console.log("Token expired");
        return null;
      }
      if (token.accessToken && token.apk_role === undefined) {
        try {
          const res = await fetch(`${getServerApiBaseUrl()}/auth/me`, {
            headers: { Authorization: `Bearer ${token.accessToken}` },
          });
          const data = await res.json();
          if (data?.success && data?.data?.user) {
            token.apk_role = data.data.user.apk_role ?? null;
          }
        } catch {
          token.apk_role = null;
        }
      }
      return token;
    },
    async session({ session, token }) {
      return {
        ...session,
        accessToken: token.accessToken,
        user: {
          ...session.user,
          id: token.id as string,
          is_first_logged_in: token.is_first_logged_in,
          structure: token.structure,
          apk_role: token.apk_role ?? null,
        },
      };
    },
  },
});

// Type augmentations
declare module "next-auth" {
  interface User {
    accessToken?: string;
    id: string;
    is_first_logged_in?: boolean;
    structure?: any;
    apk_role?: "admin" | "event_manager" | "agent" | null;
  }

  interface Session {
    accessToken?: string;
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      is_first_logged_in?: boolean;
      structure?: any;
      apk_role?: "admin" | "event_manager" | "agent" | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    accessToken?: string;
    is_first_logged_in?: boolean;
    structure?: any;
    apk_role?: "admin" | "event_manager" | "agent" | null;
  }
}
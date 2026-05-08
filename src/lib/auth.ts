import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { query } from "./db";

interface DbUser {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: "admin" | "agent" | "viewer";
  is_active: boolean;
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 horas
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credenciales",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const { rows } = await query<DbUser>(
          "SELECT id, email, password_hash, full_name, role, is_active FROM users WHERE email = $1 LIMIT 1",
          [credentials.email.toLowerCase().trim()]
        );

        const user = rows[0];
        if (!user || !user.is_active) {
          return null;
        }

        const valid = await bcrypt.compare(credentials.password, user.password_hash);
        if (!valid) {
          return null;
        }

        // Actualizar último login (best-effort, no bloqueante)
        query("UPDATE users SET last_login_at = NOW() WHERE id = $1", [user.id]).catch(
          (err) => console.error("[auth] No se pudo actualizar last_login_at:", err)
        );

        return {
          id: user.id,
          email: user.email,
          name: user.full_name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
      }
      return session;
    },
  },
};

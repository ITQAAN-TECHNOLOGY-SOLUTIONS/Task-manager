import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { db } from "@/lib/db";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Fadlan geli email iyo password");
        }

        const adminEmail = process.env.ADMIN_EMAIL || "admin@taskly.com";
        const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

        // Check if this is the Master Admin login from .env
        const isMasterLogin = credentials.email === adminEmail && credentials.password === adminPassword;

        let user = await db.user.findUnique({
          where: { email: credentials.email },
        });

        // If it's a master login but user not in DB (deleted), recreate it
        if (isMasterLogin && !user) {
           const hashedPassword = await bcrypt.hash(adminPassword, 10);
           user = await db.user.create({
             data: {
               email: adminEmail,
               name: "System Administrator",
               password: hashedPassword,
               role: "ADMIN",
               emailVerified: new Date(),
             }
           });
        }

        if (!user) {
          throw new Error("Email-kan ma diwaangashna");
        }

        // If it's master login, we've already verified the password
        const isPasswordCorrect = isMasterLogin ? true : await bcrypt.compare(credentials.password, user.password);

        if (!isPasswordCorrect) {
          throw new Error("Password-ku waa khalad");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        } as unknown as { id: string; name: string; email: string; role: string };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        console.log("JWT Callback - User logged in:", { id: user.id, email: user.email });
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        console.log("Session Callback - Session created for:", { id: token.id });
      } else {
        console.log("Session Callback - No user in session");
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === "development",
};

import { randomBytes } from "node:crypto";
import { createTransport } from "nodemailer";
import NextAuth, { type NextAuthConfig } from "next-auth";
import Nodemailer from "next-auth/providers/nodemailer";
import Resend from "next-auth/providers/resend";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db/client";
import { ensureWorkspaceForUser, getPrimaryWorkspace } from "@/lib/workspace";
import { isEmailAllowedToSignIn } from "@/lib/env";

type AdapterPrismaClient = Parameters<typeof PrismaAdapter>[0];

const emailFrom = process.env.EMAIL_FROM ?? "OpenReply <login@example.com>";
const smtpServer = process.env.EMAIL_SERVER;
const resendApiKey = process.env.RESEND_API_KEY ?? "missing-resend-api-key";

export const EMAIL_PROVIDER_ID = smtpServer ? "nodemailer" : "resend";

const emailCodeOptions = {
  from: emailFrom,
  maxAge: 15 * 60,
  generateVerificationToken: () => randomBytes(16).toString("hex"),
  async sendVerificationRequest({ identifier, token }: { identifier: string; token: string }) {
    const message = {
      from: emailFrom,
      to: identifier,
      subject: "Your OpenReply sign-in code",
      text: `Copy this code and paste it into the OpenReply window where you requested it. It expires in 15 minutes.\n\n${token}\n`,
    };

    if (smtpServer) {
      const result = await createTransport(smtpServer).sendMail(message);
      if (result.accepted.length === 0) throw new Error("SMTP did not accept the sign-in email");
      return;
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    });
    if (!response.ok) throw new Error(`Resend rejected the sign-in email (${response.status})`);
  },
};

export const authConfig = {
  adapter: PrismaAdapter(prisma as unknown as AdapterPrismaClient),
  providers: [
    smtpServer
      ? Nodemailer({ ...emailCodeOptions, server: smtpServer })
      : Resend({ ...emailCodeOptions, apiKey: resendApiKey }),
  ],
  callbacks: {
    // Runs before the sign-in code is sent, so a blocked address never receives
    // one, and again when the code is verified.
    async signIn({ user }) {
      return isEmailAllowedToSignIn(user?.email);
    },
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (user.id) {
        await ensureWorkspaceForUser(user.id, user.email);
      }
    },
  },
  pages: {
    signIn: "/login",
    verifyRequest: "/verify-request",
  },
  session: {
    strategy: "database",
  },
  trustHost: true,
  secret: process.env.NEXTAUTH_SECRET,
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

export async function getCurrentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function getCurrentWorkspaceId(): Promise<string | null> {
  const userId = await getCurrentUserId();
  if (!userId) return null;

  const workspace = await getPrimaryWorkspace(userId);
  if (workspace) return workspace.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  const createdWorkspace = await ensureWorkspaceForUser(userId, user?.email);
  return createdWorkspace.id;
}

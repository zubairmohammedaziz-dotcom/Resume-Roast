import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  events: {
    async signIn({ user, account }) {
      if (!user.id) return;

      const now = new Date().toISOString();
      const record = {
        id: user.id,
        email: user.email,
        full_name: user.name,
        avatar_url: user.image,
        auth_provider: account?.provider || "unknown",
      };

      const { error: insertError } = await supabaseAdmin
        .from("offernhire_users")
        .upsert(record, {
          onConflict: "id",
          ignoreDuplicates: true,
        });

      if (insertError) {
        console.error("User registry insert failed:", insertError);
        return;
      }

      const { error: updateError } = await supabaseAdmin
        .from("offernhire_users")
        .update({
          ...record,
          last_seen_at: now,
        })
        .eq("id", user.id);

      if (updateError) {
        console.error("User registry update failed:", updateError);
      }
    },
  },

  secret: process.env.NEXTAUTH_SECRET,

  callbacks: {
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
      }

      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
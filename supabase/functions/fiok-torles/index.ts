// A bejelentkezett játékos végleg törli a saját fiókját; az adatbázis a többi adatát is viszi (on delete cascade).
import { withSupabase } from "npm:@supabase/server@1";

export default {
  fetch: withSupabase({ auth: "user" }, async (_req, ctx) => {
    const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(ctx.userClaims.id);
    if (error) {
      console.error("Fióktörlés:", error.message);
      return Response.json({ hiba: "szerverhiba" }, { status: 500 });
    }
    return Response.json({ ok: true });
  }),
};

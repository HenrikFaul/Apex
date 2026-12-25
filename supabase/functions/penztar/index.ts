// Új vásárlás indítása: a szolgáltató fizetőoldalának címét adja vissza. Beállítások: docs/FIOK_TOBBJATEKOS_FIZETES.md
import { withSupabase } from "npm:@supabase/server@1";
import { penztar, valasz } from "../_kozos/fizetes.js";

export default {
  fetch: withSupabase({ auth: "user" }, (req, ctx) =>
    valasz(async () =>
      penztar({
        keres: await req.json().catch(() => null),
        fiok: { id: ctx.userClaims.id, email: ctx.userClaims.email },
        admin: ctx.supabaseAdmin,
        env: (n: string) => Deno.env.get(n),
        hiv: fetch,
      })
    )),
};

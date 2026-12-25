// A Stripe vagy a Paddle ide jelzi, ha egy fizetés sikerült vagy visszatérítették. Csak érvényes aláírással könyvel.
import { withSupabase } from "npm:@supabase/server@1";
import { jelzes, valasz } from "../_kozos/fizetes.js";

export default {
  fetch: withSupabase({ auth: "none" }, (req, ctx) =>
    valasz(async () =>
      jelzes({ nyers: await req.text(), fejlecek: req.headers, admin: ctx.supabaseAdmin, env: (n: string) => Deno.env.get(n) })
    )),
};

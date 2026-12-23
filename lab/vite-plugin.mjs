// `npm run live`: lets the page run SQL on the signal-emitting Postgres next door.
import { reset, run, start } from "./lab.mjs";

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export function liveLab() {
  const on = process.env.PGXRAY_LIVE === "1";
  return {
    name: "pg-xray-live",
    config: () => ({ define: { __PGXRAY_LIVE__: JSON.stringify(on) } }),
    async configureServer(server) {
      if (!on) return;
      start();
      await reset();
      server.middlewares.use("/live", async (req, res) => {
        const send = (status, body) => {
          res.statusCode = status;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(body));
        };
        // This runs whatever SQL it is given, so other websites must not reach it: the custom
        // header forces a CORS preflight, and the Host check stops DNS rebinding.
        if (req.method !== "POST" || req.headers["x-pg-xray"] !== "1" || !LOCAL.test(req.headers.host ?? ""))
          return send(403, { error: "Not allowed." });
        try {
          let body = "";
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 100_000) return send(413, { error: "That statement is too long." });
          }
          if (req.url === "/run") return send(200, await run(String(JSON.parse(body).sql ?? "")));
          if (req.url === "/reset") {
            await reset();
            return send(200, { ok: true });
          }
          send(404, { error: "No such endpoint." });
        } catch (e) {
          send(400, { error: e instanceof Error ? e.message : String(e) });
        }
      });
    },
  };
}

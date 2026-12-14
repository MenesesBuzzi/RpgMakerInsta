const url = process.argv[2];
const { TELEGRAM_TOKEN, WEBHOOK_SECRET } = process.env;
if (!url || !TELEGRAM_TOKEN || !WEBHOOK_SECRET) {
  console.error("Uso: npm run webhook -- https://seu-site.vercel.app (com .env.local preenchido)");
  process.exit(1);
}
const r = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/setWebhook`, {
  method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ url: `${url.replace(/\/$/, "")}/api/telegram`, secret_token: WEBHOOK_SECRET, allowed_updates: ["message"] }),
});
console.log(await r.json());

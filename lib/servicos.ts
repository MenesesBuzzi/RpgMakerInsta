const tg = () => `https://api.telegram.org/bot${process.env.TELEGRAM_TOKEN}`;

export async function enviar(chat: number, texto: string, opcoes?: string[]) {
  // o Telegram aceita até 4096 caracteres por mensagem
  for (let i = 0; i < texto.length; i += 4000) {
    const ultima = i + 4000 >= texto.length;
    // opções viram botões do teclado (mandam o próprio texto); [] tira o teclado
    const teclado = !ultima || opcoes === undefined ? undefined
      : opcoes.length ? { keyboard: opcoes.map((o) => [{ text: o }]), resize_keyboard: true, is_persistent: true }
      : { remove_keyboard: true };
    const r = await fetch(`${tg()}/sendMessage`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: texto.slice(i, i + 4000), ...(teclado && { reply_markup: teclado }) }),
    });
    if (!r.ok) throw new Error(`Telegram ${r.status}`);
  }
}

export async function apagar(chat: number, mensagem: number) {
  await fetch(`${tg()}/deleteMessage`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, message_id: mensagem }),
  });
}

export async function baixar(fileId: string) {
  const info = await (await fetch(`${tg()}/getFile?file_id=${fileId}`)).json();
  if (!info.ok) throw new Error("Telegram não entregou o arquivo");
  const r = await fetch(`https://api.telegram.org/file/bot${process.env.TELEGRAM_TOKEN}/${info.result.file_path}`);
  return new Uint8Array(await r.arrayBuffer());
}

export async function ia(sistema: string, texto: string, audio?: Uint8Array, json?: boolean) {
  const partes: object[] = [{ text: texto }];
  if (audio) partes.push({ inlineData: { mimeType: "audio/ogg", data: Buffer.from(audio).toString("base64") } });
  // se o modelo principal estiver sobrecarregado (503/429) ou lento, tenta os reservas
  const modelos = [...new Set([process.env.GEMINI_MODEL || "gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"])];
  const corpo = JSON.stringify({
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: "user", parts: partes }],
    generationConfig: json ? { responseMimeType: "application/json" } : {},
  });
  let r: Response | undefined;
  let ultimoErro = "Gemini sem modelo";
  for (const [i, modelo] of modelos.entries()) {
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body: corpo,
        signal: AbortSignal.timeout(i === modelos.length - 1 ? 22000 : 16000),
      });
    } catch {
      ultimoErro = `Gemini ${modelo} demorou demais`;
      r = undefined;
      continue;
    }
    if (r.ok) break;
    ultimoErro = `Gemini ${modelo} ${r.status}`;
    if (![429, 500, 503, 504, 404].includes(r.status)) break;
    r = undefined;
  }
  if (!r || !r.ok) throw new Error(ultimoErro);
  const d = await r.json();
  const saida = (d.candidates?.[0]?.content?.parts ?? [])
    .filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("");
  if (!saida) throw new Error("Gemini sem resposta");
  return saida;
}

// Meta WhatsApp Cloud API sender with a graceful wa.me fallback.
//
// Behavior:
// - If WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID are set, business-
//   initiated messages are sent via POST /{version}/{PHONE_NUMBER_ID}/messages
//   using an APPROVED template with two body params: {{1}} = recipient name,
//   {{2}} = link.
// - If not configured (or the API call fails), callers fall back to a
//   pre-filled wa.me click-to-chat link so the user can send the invite
//   manually from the UI.

export function whatsappConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
  );
}

export function waMeLink(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export async function sendTemplateMessage(
  toPhone: string,
  recipientName: string,
  linkUrl: string,
): Promise<{ ok: true; messageId: string } | { ok: false; error: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v26.0";
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || "trip_invite";
  const templateLanguage = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en_US";

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

  const body = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: toPhone.startsWith("+") ? toPhone : `+${toPhone}`,
    type: "template",
    template: {
      name: templateName,
      language: { code: templateLanguage },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: recipientName },
            { type: "text", text: linkUrl },
          ],
        },
      ],
    },
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string };
    };
    if (!res.ok) {
      return {
        ok: false,
        error: json?.error?.message || `WhatsApp API returned ${res.status}`,
      };
    }
    const messageId = json?.messages?.[0]?.id;
    if (!messageId) {
      return { ok: false, error: "WhatsApp API returned no message id" };
    }
    return { ok: true, messageId };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown WhatsApp API error",
    };
  }
}

export function defaultInviteText(name: string, link: string): string {
  return (
    `Hey ${name}! 👋 We're planning a trip together.\n` +
    "Open this link and fill your preferences (takes a minute) — once everyone is done, " +
    "we'll get the best matched destinations for our group:\n" +
    link
  );
}

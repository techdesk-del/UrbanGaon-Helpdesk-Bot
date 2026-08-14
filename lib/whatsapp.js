/**
 * lib/whatsapp.js
 *
 * Builds a WhatsApp click-to-chat deep link.
 *
 * hrNumber     — country code + digits, no + or spaces (e.g. "919876543210")
 * userQuestion — optional; if provided, pre-fills the message with the question.
 *                If omitted, uses a generic greeting.
 */

export function buildWhatsAppLink(hrNumber, userQuestion) {
  const message = userQuestion
    ? `Hi, I had a question my HR bot couldn't answer: "${userQuestion}"`
    : `Hi, I'd like to speak with HR. Can you help me?`;
  return `https://wa.me/${hrNumber}?text=${encodeURIComponent(message)}`;
}

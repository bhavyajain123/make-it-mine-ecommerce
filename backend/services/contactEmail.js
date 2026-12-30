const { Resend } = require("resend");

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

// Where contact form messages are delivered, and the address they are sent from.
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || "hello@makeitmine.com";
const MAIL_FROM = process.env.MAIL_FROM || "MakeItMine <onboarding@resend.dev>";

const oneLine = (value) => String(value || "").replace(/[\r\n]+/g, " ");

async function sendContactEmail(contact) {
  if (!resend) throw new Error("RESEND_API_KEY is not set");

  const { error } = await resend.emails.send({
    from: MAIL_FROM,
    to: CONTACT_EMAIL,
    replyTo: contact.email,
    subject: `Contact form: ${oneLine(contact.topic)} - ${oneLine(contact.name)}`,
    text: [
      `Name: ${contact.name}`,
      `Email: ${contact.email}`,
      `Phone: ${contact.phone || "-"}`,
      `Topic: ${contact.topic}`,
      `Order number: ${contact.orderNumber || "-"}`,
      "",
      contact.message,
    ].join("\n"),
  });

  if (error) throw new Error(error.message);
}

module.exports = { sendContactEmail, CONTACT_EMAIL };

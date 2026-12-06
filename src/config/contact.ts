const phoneNumber = "+491772215875";

export const contact = {
  phoneNumber,
  phoneHref: `tel:${phoneNumber}`,
  smsHref: `sms:${phoneNumber}`,
  whatsappHref: `https://wa.me/${phoneNumber.replace(/\D/g, "")}`,
} as const;

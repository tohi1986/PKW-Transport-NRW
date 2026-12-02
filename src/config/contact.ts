const phoneNumber = "+491772215875";

export const contact = {
  phoneNumber,
  phoneHref: `tel:${phoneNumber}`,
  smsHref: `sms:${phoneNumber}`,
} as const;

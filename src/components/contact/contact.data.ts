const phoneNumber = "+491772215875";

export const contact = {
  phoneDisplay: "+49 177 2215875",
  phoneHref: `tel:${phoneNumber}`,
  smsHref: `sms:${phoneNumber}`,
} as const;

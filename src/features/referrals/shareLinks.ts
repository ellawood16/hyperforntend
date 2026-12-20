/** Social share URLs and the invite message that goes with the referral link. */

export function referralSharePayload(text: string, link: string) {
  return `${text}\n${link}`;
}

export function facebookShareUrl(link: string, text: string) {
  const params = new URLSearchParams({ u: link, quote: text });
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
}

export function telegramShareUrl(link: string, text: string) {
  const params = new URLSearchParams({ url: link, text });
  return `https://t.me/share/url?${params.toString()}`;
}

/** The desk clock's card: who you are, and a QR code visitors can scan. It stays on the phone until someone scans it. */
import newCode from 'qrcode-generator';

export type CardLink = { label: string; url: string };
export type DeskCard = { name: string; role: string; place: string; email: string; phone: string; links: CardLink[] };
export const NO_CARD: DeskCard = { name: '', role: '', place: '', email: '', phone: '', links: [] };
export const MAX_LINKS = 4;
const LIMIT = { name: 60, role: 80, place: 80, email: 120, phone: 24, label: 24, url: 300 };

/** The maker's own card, shown as an example until yours is filled in. */
export const EXAMPLE_CARD: DeskCard = {
  name: 'Dr Aran Castro',
  role: 'Earth scientist and GIS manager',
  place: 'Geospatial Campus',
  email: '',
  phone: '',
  links: [
    { label: 'Website', url: 'https://draran.online' },
    { label: 'Portfolio', url: 'https://draran.online/portfolio/' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/dr-aran-castro-a-j-11ab2479/' },
    { label: 'ORCID', url: 'https://orcid.org/0000-0001-8038-606X' },
  ],
};

/** A web address as typed, made whole ("draran.online" → "https://draran.online"). Null if it is not one. */
export function cleanUrl(v: string): string | null {
  const s = v.trim();
  if (!s || s.length > LIMIT.url || /\s/.test(s)) return null;
  const url = /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^/:]+:\d/.test(s) ? s : `https://${s}`;
  return /^https?:\/\/[^/?#\s]+\.[^/?#\s]{2,}([/?#]\S*)?$/i.test(url) ? url : null;
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').trim().slice(0, max) : '');
export function cleanCard(v: unknown): DeskCard {
  if (typeof v !== 'object' || v === null) return NO_CARD;
  const x = v as Record<string, unknown>;
  const links = (Array.isArray(x.links) ? x.links : []).flatMap((l): CardLink[] => {
    if (typeof l !== 'object' || l === null) return [];
    const url = cleanUrl(text((l as CardLink).url, LIMIT.url));
    return url ? [{ label: text((l as CardLink).label, LIMIT.label) || hostOf(url), url }] : [];
  });
  return { name: text(x.name, LIMIT.name), role: text(x.role, LIMIT.role), place: text(x.place, LIMIT.place), email: text(x.email, LIMIT.email), phone: text(x.phone, LIMIT.phone), links: links.slice(0, MAX_LINKS) };
}
export const hasCard = (x: DeskCard) => !!x.name && (x.links.length > 0 || !!x.email || !!x.phone);

/** "www.draran.online/a" → "draran.online" */
export const hostOf = (url: string) => url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0];

const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1');
/** A contact card (vCard 3.0) that a phone's camera offers to save. */
export function contactCode(x: DeskCard): string {
  const at = x.name.trim().lastIndexOf(' ');
  const [first, last] = at < 0 ? [x.name, ''] : [x.name.slice(0, at), x.name.slice(at + 1)];
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(x.name)}`,
    x.role && `TITLE:${esc(x.role)}`,
    x.place && `ORG:${esc(x.place)}`,
    x.phone && `TEL;TYPE=CELL:${esc(x.phone)}`,
    x.email && `EMAIL:${esc(x.email)}`,
    x.links[0] && `URL:${x.links[0].url}`,
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');
}

/** What each choice on the card puts in the QR code. */
export function cardCodes(x: DeskCard): { label: string; hint: string; data: string }[] {
  const links = x.links.map((l) => ({ label: l.label, hint: hostOf(l.url), data: l.url }));
  return x.email || x.phone ? [...links, { label: 'Save contact', hint: 'Adds the contact to your phone', data: contactCode(x) }] : links;
}

/** A QR code as one SVG path on a grid of `size` squares, or null if the text is too long for one. */
export function qrPath(data: string): { d: string; size: number } | null {
  try {
    const qr = newCode(0, 'M');
    qr.addData(utf8(data));
    qr.make();
    const size = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!qr.isDark(y, x)) continue;
        let n = 1;
        while (x + n < size && qr.isDark(y, x + n)) n++;
        d += `M${x} ${y}h${n}v1h-${n}z`;
        x += n;
      }
    }
    return { d, size };
  } catch {
    return null;
  }
}
/** Names in Malayalam, Tamil or Hindi as UTF-8, one character to a byte, which is how this package reads text. */
const utf8 = (s: string) => encodeURIComponent(s).replace(/%([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));

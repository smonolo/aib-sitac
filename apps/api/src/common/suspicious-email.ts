const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com',
  '20minutemail.com',
  '33mail.com',
  'burnermail.io',
  'discard.email',
  'dispostable.com',
  'dropmail.me',
  'emailondeck.com',
  'fakeinbox.com',
  'fakemail.net',
  'getairmail.com',
  'getnada.com',
  'grr.la',
  'guerrillamail.com',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'inboxkitten.com',
  'mail-temp.com',
  'mail.tm',
  'maildrop.cc',
  'mailinator.com',
  'mailnesia.com',
  'minuteinbox.com',
  'moakt.com',
  'mohmal.com',
  'mytemp.email',
  'sharklasers.com',
  'spam4.me',
  'temp-mail.io',
  'temp-mail.org',
  'tempail.com',
  'tempmail.com',
  'tempmail.dev',
  'tempmailo.com',
  'tempr.email',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.de',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
])

const PLACEHOLDER_DOMAIN =
  /(?:^|\.)(?:example\.(?:com|net|org)|test|example|invalid|localhost|local)$/
const CONSONANTS_IN_A_ROW = 7
const LETTER_DIGIT_SWITCHES = 4

function isDisposable(domain: string): boolean {
  const labels = domain.split('.')
  return labels.some((_, index) =>
    DISPOSABLE_DOMAINS.has(labels.slice(index).join('.'))
  )
}

function looksRandom(name: string): boolean {
  const consonants = name.match(/[bcdfghjklmnpqrstvwxz]+/g) ?? []
  const switches = name.match(/[a-z](?=\d)|\d(?=[a-z])/g) ?? []
  return (
    consonants.some(run => run.length >= CONSONANTS_IN_A_ROW) ||
    switches.length >= LETTER_DIGIT_SWITCHES
  )
}

export function suspiciousEmailReason(email: string): string | null {
  const [name = '', domain = ''] = email.toLowerCase().split('@')
  if (isDisposable(domain)) return 'Email usa e getta'
  if (PLACEHOLDER_DOMAIN.test(domain)) return 'Dominio di esempio o inesistente'
  if (looksRandom(name)) return 'Nome che sembra generato a caso'
  return null
}

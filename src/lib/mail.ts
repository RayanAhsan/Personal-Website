import { profile } from '@/content/profile'

/** EmailJS identifiers are public by design; they only allow this template to be sent to this inbox. */
const EMAILJS = { service_id: 'service_2be3yh6', template_id: 'template_xo9awhl', user_id: 'fS5_UdmascpU3a5F7' }

export interface Letter {
  name: string
  email: string
  message: string
}

const subject = (l: Letter) => `A letter from ${l.name}`

export async function post(letter: Letter) {
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      ...EMAILJS,
      template_params: { from_name: letter.name, from_email: letter.email, subject: subject(letter), message: letter.message, to_email: profile.email },
    }),
  })
  if (!res.ok) throw new Error(`Mail service answered ${res.status}`)
}

/** The same letter, ready to send from the visitor's own mail app. */
export const byHand = (l: Letter) => `mailto:${profile.email}?subject=${encodeURIComponent(subject(l))}&body=${encodeURIComponent(`${l.message}\n\n${l.name}\n${l.email}`)}`

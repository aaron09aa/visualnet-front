import emailjs from '@emailjs/browser';
import { isShowcase } from './showcase';

export function sendEmail(...args: Parameters<typeof emailjs.send>) {
  if (isShowcase) return Promise.resolve({ status: 200, text: 'Simulación local; no se envió correo' });
  return emailjs.send(...args);
}

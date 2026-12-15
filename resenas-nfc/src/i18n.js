'use strict';
// Textos de la página pública que ve el cliente final. Se elige idioma por el navegador:
// clave en zonas turísticas (un turista alemán ve el botón en alemán).

const T = {
  es: { review: 'Déjanos tu reseña en Google', thanks_intro: '¡Gracias por tu visita!', review_hint: 'Solo te llevará 30 segundos', fb_title: '¿Algo que podamos mejorar?', fb_hint: 'Escríbenos en privado: lo lee directamente el equipo.', fb_msg: 'Tu mensaje', fb_contact: 'Email o teléfono (opcional)', send: 'Enviar', fb_thanks: '¡Gracias! Hemos recibido tu mensaje.', paused: 'Este enlace está temporalmente desactivado.', back: 'Volver' },
  en: { review: 'Leave us a review on Google', thanks_intro: 'Thanks for visiting!', review_hint: 'It only takes 30 seconds', fb_title: 'Anything we could improve?', fb_hint: 'Write to us privately — it goes straight to the team.', fb_msg: 'Your message', fb_contact: 'Email or phone (optional)', send: 'Send', fb_thanks: 'Thank you! We received your message.', paused: 'This link is temporarily disabled.', back: 'Back' },
  fr: { review: 'Laissez-nous un avis sur Google', thanks_intro: 'Merci de votre visite !', review_hint: 'Cela ne prend que 30 secondes', fb_title: 'Quelque chose à améliorer ?', fb_hint: "Écrivez-nous en privé : c'est lu directement par l'équipe.", fb_msg: 'Votre message', fb_contact: 'E-mail ou téléphone (facultatif)', send: 'Envoyer', fb_thanks: 'Merci ! Nous avons bien reçu votre message.', paused: 'Ce lien est temporairement désactivé.', back: 'Retour' },
  de: { review: 'Bewerten Sie uns auf Google', thanks_intro: 'Danke für Ihren Besuch!', review_hint: 'Dauert nur 30 Sekunden', fb_title: 'Können wir etwas verbessern?', fb_hint: 'Schreiben Sie uns privat – direkt an das Team.', fb_msg: 'Ihre Nachricht', fb_contact: 'E-Mail oder Telefon (optional)', send: 'Senden', fb_thanks: 'Danke! Wir haben Ihre Nachricht erhalten.', paused: 'Dieser Link ist vorübergehend deaktiviert.', back: 'Zurück' },
  it: { review: 'Lasciaci una recensione su Google', thanks_intro: 'Grazie per la visita!', review_hint: 'Ci vogliono solo 30 secondi', fb_title: 'Qualcosa da migliorare?', fb_hint: 'Scrivici in privato: lo legge direttamente il team.', fb_msg: 'Il tuo messaggio', fb_contact: 'Email o telefono (facoltativo)', send: 'Invia', fb_thanks: 'Grazie! Abbiamo ricevuto il tuo messaggio.', paused: 'Questo link è temporaneamente disattivato.', back: 'Indietro' },
  pt: { review: 'Deixe-nos uma avaliação no Google', thanks_intro: 'Obrigado pela visita!', review_hint: 'Leva apenas 30 segundos', fb_title: 'Algo que possamos melhorar?', fb_hint: 'Escreva-nos em privado: a equipa lê diretamente.', fb_msg: 'A sua mensagem', fb_contact: 'Email ou telefone (opcional)', send: 'Enviar', fb_thanks: 'Obrigado! Recebemos a sua mensagem.', paused: 'Este link está temporariamente desativado.', back: 'Voltar' },
  ca: { review: 'Deixa’ns la teva ressenya a Google', thanks_intro: 'Gràcies per la visita!', review_hint: 'Només et portarà 30 segons', fb_title: 'Alguna cosa a millorar?', fb_hint: "Escriu-nos en privat: ho llegeix directament l'equip.", fb_msg: 'El teu missatge', fb_contact: 'Email o telèfon (opcional)', send: 'Enviar', fb_thanks: 'Gràcies! Hem rebut el teu missatge.', paused: 'Aquest enllaç està temporalment desactivat.', back: 'Tornar' },
};

function pickLang(acceptLanguage) {
  for (const part of String(acceptLanguage || '').split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (T[code]) return code;
  }
  return 'es';
}

const t = (lang) => T[lang] || T.es;

module.exports = { t, pickLang, LANGS: Object.keys(T) };

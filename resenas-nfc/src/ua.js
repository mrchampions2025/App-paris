'use strict';

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|WhatsApp|TelegramBot|Slackbot|Discordbot|LinkedInBot|preview|curl\/|wget|python-requests|Go-http-client|HeadlessChrome/i;

function parseUA(ua = '') {
  ua = String(ua || '');
  const bot = !ua || BOT_RE.test(ua);

  let os = 'Otro';
  if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Macintosh|Mac OS X/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';

  let device = 'desktop';
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) device = 'tablet';
  else if (/Mobi|iPhone|Android/.test(ua)) device = 'mobile';

  let browser = 'Otro';
  if (/SamsungBrowser/.test(ua)) browser = 'Samsung';
  else if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/FxiOS|Firefox\//.test(ua)) browser = 'Firefox';
  else if (/CriOS|Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';

  return { bot, os, device, browser };
}

module.exports = { parseUA };

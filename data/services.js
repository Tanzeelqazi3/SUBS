// Library of popular subscription services.
// When a user picks one of these in the "Add subscription" form, the app
// fills in the name, category, cancel link and logo for them.
//
// logo: the file name (without extension) inside /public/logos.
// If there is no logo file yet, the app shows a letter placeholder instead.
// To add a logo later, drop a file like "crave.png" or "crave.svg" into
// /public/logos and it will be picked up automatically.
//
// Cancel links point to each service's account / membership page.
// They can change over time, so users can always edit the link in the form.

const APPLE_CANCEL = 'https://support.apple.com/en-ca/118428';

module.exports = [
  // Streaming
  { name: 'Netflix', category: 'Streaming', logo: 'netflix', cancelUrl: 'https://www.netflix.com/account' },
  { name: 'Crave', category: 'Streaming', logo: 'crave', cancelUrl: 'https://www.crave.ca/en/account' },
  { name: 'Disney+', category: 'Streaming', logo: 'disneyplus', cancelUrl: 'https://www.disneyplus.com/account' },
  { name: 'Prime Video', category: 'Streaming', logo: 'primevideo', cancelUrl: 'https://www.primevideo.com/settings' },
  { name: 'Apple TV+', category: 'Streaming', logo: 'appletv', cancelUrl: APPLE_CANCEL },
  { name: 'Paramount+', category: 'Streaming', logo: 'paramountplus', cancelUrl: 'https://www.paramountplus.com/account/' },
  { name: 'Crunchyroll', category: 'Streaming', logo: 'crunchyroll', cancelUrl: 'https://www.crunchyroll.com/account/membership' },
  { name: 'DAZN', category: 'Streaming', logo: 'dazn', cancelUrl: 'https://www.dazn.com/en-CA/myaccount' },
  { name: 'YouTube Premium', category: 'Streaming', logo: 'youtube', cancelUrl: 'https://www.youtube.com/paid_memberships' },

  // Music
  { name: 'Spotify', category: 'Music', logo: 'spotify', cancelUrl: 'https://www.spotify.com/account/overview/' },
  { name: 'Apple Music', category: 'Music', logo: 'applemusic', cancelUrl: APPLE_CANCEL },
  { name: 'YouTube Music', category: 'Music', logo: 'youtubemusic', cancelUrl: 'https://www.youtube.com/paid_memberships' },
  { name: 'TIDAL', category: 'Music', logo: 'tidal', cancelUrl: 'https://account.tidal.com/subscription' },
  { name: 'Deezer', category: 'Music', logo: 'deezer', cancelUrl: 'https://www.deezer.com/account/subscription' },

  // Entertainment
  { name: 'Audible', category: 'Entertainment', logo: 'audible', cancelUrl: 'https://www.audible.ca/account/overview' },
  { name: 'Twitch', category: 'Entertainment', logo: 'twitch', cancelUrl: 'https://www.twitch.tv/subscriptions' },
  { name: 'PlayStation Plus', category: 'Entertainment', logo: 'playstation', cancelUrl: 'https://www.playstation.com/en-ca/support/subscriptions/cancel-playstation-subscription/' },
  { name: 'Xbox Game Pass', category: 'Entertainment', logo: 'xbox', cancelUrl: 'https://account.microsoft.com/services' },

  // Software
  { name: 'Adobe Creative Cloud', category: 'Software', logo: 'adobe', cancelUrl: 'https://account.adobe.com/plans' },
  { name: 'Microsoft 365', category: 'Software', logo: 'microsoft365', cancelUrl: 'https://account.microsoft.com/services' },
  { name: 'iCloud+', category: 'Software', logo: 'icloud', cancelUrl: APPLE_CANCEL },
  { name: 'Google One', category: 'Software', logo: 'googleone', cancelUrl: 'https://one.google.com/settings' },
  { name: 'Dropbox', category: 'Software', logo: 'dropbox', cancelUrl: 'https://www.dropbox.com/account/plan' },
];

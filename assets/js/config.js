// ==============================================================
//  Einstellungen, die du selbst eintragen musst (siehe README.md)
// ==============================================================

// 1) Web3Forms Access Key – damit Bestellungen und Kontaktanfragen
//    als E-Mail an roast@businesspiazza.ch kommen.
//    Gratis-Key holen: https://web3forms.com  (mit roast@businesspiazza.ch anmelden)
//    Der Key ist öffentlich – das ist bei Web3Forms so vorgesehen.
//    Leer lassen = Fallback: Das E-Mail-Programm des Kunden öffnet sich.
export const WEB3FORMS_KEY = "";

// 2) Adresse der Kassen-Funktion (Cloudflare Pages Function).
//    Nicht ändern, ausser du hostest die Funktion woanders.
export const CHECKOUT_ENDPOINT = "/api/checkout";
export const SESSION_ENDPOINT = "/api/session";

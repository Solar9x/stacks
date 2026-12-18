// Lokal-Modus: Die App läuft ohne Konto und ohne Server. Lernstand, Spielgeld-Depot und Zeitreise bleiben auf dem Gerät.
// Mit EXPO_PUBLIC_LOCAL=0 (zum Beispiel in der .env oder bei Vercel) läuft die App wieder mit Server und Anmeldung.
export const LOCAL_MODE = process.env.EXPO_PUBLIC_LOCAL !== '0';

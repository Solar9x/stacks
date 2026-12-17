// Merkt sich, wo man in einer Lektion aufgehört hat. Nur Rechnen, nichts Sichtbares.
// s = 'lesson' (Lernkarten) oder 'quiz', step = Nummer der Karte (ab 0), qi = Nummer der Quizfrage (ab 0), m = bisherige Fehler,
// w = diese Quizfrage ist schon falsch beantwortet (beim Weitermachen bleibt sie gesperrt und zeigt die Lösung)
export type Saved = { s: 'lesson' | 'quiz'; step: number; qi: number; m: number; w?: boolean };

// Passt der gespeicherte Stand noch zur Lektion?
// Wenn Karten oder Fragen später geändert wurden, fängt man einfach von vorn an.
export const savedValid = (sv: any, cards: number, quiz: number): boolean =>
  !!sv &&
  ((sv.s === 'lesson' && Number.isInteger(sv.step) && sv.step > 0 && sv.step < cards) ||
    (sv.s === 'quiz' && Number.isInteger(sv.qi) && sv.qi >= 0 && sv.qi < quiz));

// Kurz für die schmale Beschriftung im Lernpfad, zum Beispiel „Karte 3 von 5“
export const resumeShort = (sv: Saved, cards: number, quiz: number) =>
  sv.s === 'lesson' ? 'Karte ' + (sv.step + 1) + ' von ' + cards : 'Frage ' + (sv.qi + 1) + ' von ' + quiz;

// Text für die Lektionskarte, zum Beispiel „Weiter bei Karte 3 von 5“
export const resumeText = (sv: Saved, cards: number, quiz: number) =>
  (sv.s === 'lesson' ? 'Weiter bei ' : 'Weiter beim Quiz: ') + resumeShort(sv, cards, quiz);

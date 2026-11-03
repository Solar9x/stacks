// Gemeinsame Flächen: dünne Kante plus sehr weicher Schatten.
// Wird innerhalb von onStyles() aufgerufen, damit der Dark Mode die Farben neu liest.

import { C } from './feedback';

export const hairline = () => ({ borderWidth: 1, borderColor: C.line });

export const lift = {
  shadowColor: '#000',
  shadowOpacity: 0.28,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 2,
};

export const btnLift = {
  shadowColor: '#000',
  shadowOpacity: 0.22,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};

export const floatLift = {
  shadowColor: '#000',
  shadowOpacity: 0.4,
  shadowRadius: 28,
  shadowOffset: { width: 0, height: 12 },
  elevation: 8,
};

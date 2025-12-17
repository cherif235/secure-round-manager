/**
 * Utilitaires de validation pour l'application KGS.
 * 
 * Ce fichier contient les fonctions de validation des entrées utilisateur.
 * Utilisé pour sécuriser les données avant traitement.
 */

/**
 * Nettoie une chaîne de caractères.
 * Supprime les espaces inutiles et les caractères dangereux.
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') return '';
  
  return input
    .trim()
    .replace(/[<>]/g, '') // Supprime les balises HTML basiques
    .slice(0, 10000); // Limite la longueur
}

/**
 * Échappe les caractères HTML pour prévenir les attaques XSS.
 * À utiliser pour tout contenu utilisateur inséré dans du HTML.
 */
export function escapeHtml(input: string): string {
  if (typeof input !== 'string') return '';
  
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Valide un email.
 */
export function isValidEmail(email: string): boolean {
  if (typeof email !== 'string') return false;
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim()) && email.length <= 255;
}

/**
 * Valide un mot de passe.
 * Doit avoir au moins 4 caractères (mode démo).
 */
export function isValidPassword(password: string): boolean {
  if (typeof password !== 'string') return false;
  return password.length >= 4 && password.length <= 100;
}

/**
 * Valide une description d'incident.
 */
export function isValidDescription(description: string): boolean {
  if (typeof description !== 'string') return false;
  const trimmed = description.trim();
  return trimmed.length >= 5 && trimmed.length <= 5000;
}

/**
 * Valide une note de checkpoint.
 */
export function isValidNotes(notes: string): boolean {
  if (typeof notes !== 'string') return true; // Notes sont optionnelles
  return notes.length <= 2000;
}

/**
 * Valide une image base64.
 * Vérifie le format et la taille approximative.
 */
export function isValidBase64Image(data: string): boolean {
  if (typeof data !== 'string') return false;
  if (!data.startsWith('data:image/')) return false;
  
  // Limite à environ 5MB en base64
  const MAX_SIZE = 5 * 1024 * 1024 * 1.37; // Base64 ajoute ~37% de taille
  return data.length <= MAX_SIZE;
}

/**
 * Valide un niveau de gravité.
 */
export function isValidSeverity(severity: string): boolean {
  return ['low', 'medium', 'high', 'critical'].includes(severity);
}

/**
 * Valide des coordonnées GPS.
 */
export function isValidCoordinates(lat: number, lng: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180 &&
    !isNaN(lat) && !isNaN(lng)
  );
}

/**
 * Valide un ID.
 */
export function isValidId(id: string): boolean {
  if (typeof id !== 'string') return false;
  return id.length > 0 && id.length <= 100 && /^[\w-]+$/.test(id);
}

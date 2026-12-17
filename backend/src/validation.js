import { FieldErrors, badRequest } from './errors.js';
import { COUNTRIES, citiesOf, provincesOf } from '../../src/data/locations.js';

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const ID = /^[a-z0-9-]{1,120}$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SCHOOL_MODULES = ['Books', 'Resources', 'Paper Maker'];

export const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max + 1) : '';
export function requireBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('Send the form as a JSON object.');
  return body;
}

export function checkPassword(errors, field, value) {
  if (typeof value !== 'string' || value.length < 8) errors.add(field, 'Use at least 8 characters.');
  else if (value.length > 200) errors.add(field, 'Use at most 200 characters.');
}

// School accounts may use shorter passwords than administrators (8 characters, checkPassword).
export function checkSchoolPassword(errors, field, value) {
  if (typeof value !== 'string' || value.length < 4) errors.add(field, 'Use at least 4 characters.');
  else if (value.length > 200) errors.add(field, 'Use at most 200 characters.');
}

// datetime-local text from the form ('2027-06-30T23:59') with the browser's offset in minutes, or an ISO time.
export function parseExpiry(errors, value, offsetMinutes) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') { errors.add('expiresAt', 'Enter a valid date and time.'); return null; }
  let time;
  const local = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (local) {
    const offset = Number.isInteger(offsetMinutes) && Math.abs(offsetMinutes) <= 840 ? offsetMinutes : 0;
    time = Date.UTC(+local[1], +local[2] - 1, +local[3], +local[4], +local[5]) + offset * 60000;
  } else time = Date.parse(value);
  if (!Number.isFinite(time)) { errors.add('expiresAt', 'Enter a valid date and time.'); return null; }
  return new Date(time);
}

export function parseDeviceLimit(errors, value) {
  if (value === null || value === undefined || value === '' || value === 'unlimited') return null;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) { errors.add('deviceLimit', 'Choose Unlimited or a whole number from 1 to 1000.'); return null; }
  return limit;
}

// The school profile and its principal/contact person.
export function parseSchoolProfile(body, errors = new FieldErrors()) {
  const value = {
    schoolName: text(body.schoolName, 150), description: text(body.description, 1000), address: text(body.address, 1000),
    country: text(body.country, 100) || 'Pakistan', province: text(body.province, 100), city: text(body.city, 100),
    phone: text(body.phone, 50), contactName: text(body.contactName, 150), contactEmail: text(body.contactEmail, 200).toLowerCase(),
    contactPhone: text(body.contactPhone, 50)
  };
  if (!value.schoolName) errors.add('schoolName', 'Enter the school name.');
  else if (value.schoolName.length > 150) errors.add('schoolName', 'Use at most 150 characters.');
  if (value.description.length > 1000) errors.add('description', 'Use at most 1000 characters.');
  if (!value.address) errors.add('address', 'Enter the address.');
  else if (value.address.length > 1000) errors.add('address', 'Use at most 1000 characters.');
  if (!COUNTRIES.includes(value.country)) errors.add('country', 'Choose a country from the list.');
  else if (!provincesOf(value.country).includes(value.province)) errors.add('province', 'Choose a province or region.');
  else if (!citiesOf(value.country, value.province).includes(value.city)) errors.add('city', 'Choose a city in this province.');
  if (!value.phone) errors.add('phone', 'Enter a phone number.');
  else if (!/^[+0-9 ()-]{7,50}$/.test(value.phone)) errors.add('phone', 'Use digits, spaces, +, - or brackets (7 to 50 characters).');
  if (!value.contactName) errors.add('contactName', 'Enter the principal or contact person.');
  else if (value.contactName.length > 150) errors.add('contactName', 'Use at most 150 characters.');
  if (value.contactEmail && !EMAIL.test(value.contactEmail)) errors.add('contactEmail', 'Enter a valid email address.');
  if (value.contactPhone && !/^[+0-9 ()-]{7,50}$/.test(value.contactPhone)) errors.add('contactPhone', 'Use digits, spaces, +, - or brackets (7 to 50 characters).');
  return value;
}

export function parseModules(errors, value) {
  if (value === undefined) return ['Books'];
  if (!Array.isArray(value) || value.some(item => !SCHOOL_MODULES.includes(item))) { errors.add('modules', 'Choose modules from the list.'); return ['Books']; }
  return [...new Set(value)];
}

export const parseLimit = (value, fallback, max) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? Math.min(number, max) : fallback;
};

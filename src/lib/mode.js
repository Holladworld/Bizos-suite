// src/lib/mode.js
// Detect which mode the app should run in

const MODE_KEY = 'bizos_app_mode'

export function getAppMode(country, company = null) {
  // If company has explicit mode set, use that
  if (company?.mode) {
    return company.mode
  }
  
  // If company is flagged as international, use international mode
  if (company?.is_international) {
    return 'international'
  }
  
  // Default: Nigeria uses Nigeria mode, everyone else uses international
  if (country === 'Nigeria') {
    return 'nigeria'
  }
  
  return 'international'
}

export function isNigeriaMode(country, company = null) {
  return getAppMode(country, company) === 'nigeria'
}

export function isInternationalMode(country, company = null) {
  return getAppMode(country, company) === 'international'
}

// Allow manual override (for testing or special cases)
export function setAppMode(mode) {
  if (mode === 'nigeria' || mode === 'international') {
    localStorage.setItem(MODE_KEY, mode)
    return true
  }
  return false
}

export function getStoredMode() {
  return localStorage.getItem(MODE_KEY) || null
}

export function clearStoredMode() {
  localStorage.removeItem(MODE_KEY)
}

export default {
  getAppMode,
  isNigeriaMode,
  isInternationalMode,
  setAppMode,
  getStoredMode,
  clearStoredMode,
}
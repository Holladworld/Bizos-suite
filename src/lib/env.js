// src/lib/env.js

export const isProduction = import.meta.env.PROD && import.meta.env.VITE_DEPLOY_ENV === 'production'
export const isStaging = import.meta.env.VITE_DEPLOY_ENV === 'staging'
export const isDevelopment = import.meta.env.DEV

export const getEnv = () => {
  if (isProduction) return 'production'
  if (isStaging) return 'staging'
  return 'development'
}

export const shouldShowDevBar = import.meta.env.VITE_SHOW_DEV_BAR === 'true' || isDevelopment
const env = import.meta.env;

const appEnv = (env.VITE_APP_ENV || env.MODE || 'development').trim().toLowerCase();
const rawApiBase = (env.VITE_API_BASE_URL || '/api').trim();

export const config = Object.freeze({
  appName: (env.VITE_APP_NAME || 'SplitSave').trim(),
  appEnv,
  apiBaseUrl: rawApiBase.replace(/\/+$/, '') || '/api',
  currencySymbol: (env.VITE_CURRENCY_SYMBOL || 'Rp').trim(),
  currencyLocale: (env.VITE_CURRENCY_LOCALE || 'id-ID').trim(),
  isDevelopment: appEnv === 'development',
});

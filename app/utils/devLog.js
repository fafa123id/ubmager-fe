const enabled = import.meta.dev;

export const devLog = {
  log: (...args) => enabled && console.log(...args),
  warn: (...args) => enabled && console.warn(...args),
  error: (...args) => enabled && console.error(...args),
};

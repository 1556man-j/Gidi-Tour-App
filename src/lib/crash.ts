import { reportCrash } from './engage';

let installed = false;
let lastSent = 0;

/** Sends unexpected JavaScript errors to our server (free, no third-party service). Call once at startup. */
export function installCrashReporting() {
  if (installed) return;
  installed = true;
  const g = globalThis as any;
  const previous = g.ErrorUtils?.getGlobalHandler?.();
  g.ErrorUtils?.setGlobalHandler?.((error: unknown, isFatal?: boolean) => {
    // At most one report every 5 seconds, so an error loop can't flood the server.
    if (Date.now() - lastSent > 5000) {
      lastSent = Date.now();
      reportCrash(error, isFatal ? 'fatal' : 'uncaught');
    }
    previous?.(error, isFatal);
  });
}

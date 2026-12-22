interface ServiceWorkerNavigatorLike {
  serviceWorker?: {
    register: (scriptUrl: string) => Promise<unknown>;
  };
}

export async function registerServiceWorker(
  nav: ServiceWorkerNavigatorLike | undefined = typeof navigator !== 'undefined' ? navigator : undefined,
  isSecureContext: boolean = typeof window !== 'undefined' ? window.isSecureContext : false
): Promise<boolean> {
  if (!isSecureContext || !nav?.serviceWorker) {
    return false;
  }
  try {
    await nav.serviceWorker.register('/sw.js');
    return true;
  } catch {
    return false;
  }
}

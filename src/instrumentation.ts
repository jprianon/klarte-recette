/** Démarre l'horloge des rappels avec le serveur. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startClock } = await import("@/lib/notifications");
    startClock();
  }
}

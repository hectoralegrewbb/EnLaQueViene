// Vibración corta en celulares que la soportan. Se puede apagar desde el título.
export const haptics = {
  enabled: true,
  pulse(ms = 20) {
    if (!this.enabled || !navigator.vibrate) return;
    try { navigator.vibrate(ms); } catch (e) { /* algunos navegadores lo bloquean */ }
  },
  pattern(list) {
    if (!this.enabled || !navigator.vibrate) return;
    try { navigator.vibrate(list); } catch (e) { /* idem */ }
  }
};

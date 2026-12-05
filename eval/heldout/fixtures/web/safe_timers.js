export function schedule(fn) { setTimeout(fn, 500); setInterval(() => fn(), 1000); }

export function normalizeKey(event) {
  return event.key.length === 1 ? event.key.toLowerCase() : event.key.toLowerCase();
}

export function isFormField(target) {
  return target && (target.tagName === 'INPUT' || target.tagName === 'SELECT');
}

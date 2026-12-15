const fakes = { '@clerk/backend': './clerk-backend.mjs' };
export async function resolve(specifier, context, next) {
  if (fakes[specifier]) return { url: new URL(fakes[specifier], import.meta.url).href, shortCircuit: true };
  return next(specifier, context);
}

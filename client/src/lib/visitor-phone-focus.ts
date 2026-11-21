const installedByInput = new WeakMap<HTMLInputElement, () => void>();

/**
 * Mirror the source BaseInput wrapper behavior for the visitor phone only.
 * Placeholder layers cover the input's narrow box, while the country selector
 * owns its own click behavior and must never be focused by this listener.
 */
export function installVisitorPhoneFocus(
  input: HTMLInputElement,
  wrapper: Element | null
): () => void {
  installedByInput.get(input)?.();
  if (!wrapper) return () => {};

  const countrySelector =
    wrapper.querySelector<HTMLElement>(".ds-country-select");
  let cleaned = false;

  const onClick = (event: Event) => {
    if (event.target === input) return;
    const target = event.target;
    if (
      countrySelector &&
      target !== null &&
      countrySelector.contains(target as Node)
    )
      return;
    input.focus({ preventScroll: true });
  };

  wrapper.addEventListener("click", onClick);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    wrapper.removeEventListener("click", onClick);
    if (installedByInput.get(input) === cleanup) installedByInput.delete(input);
  };

  installedByInput.set(input, cleanup);
  return cleanup;
}

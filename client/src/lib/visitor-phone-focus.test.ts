import { describe, expect, it } from "vitest";
import { installVisitorPhoneFocus } from "./visitor-phone-focus";

type FakeClick = { target: FakeElement };
type Listener = (event: FakeClick) => void;

class FakeElement {
  readonly children: FakeElement[] = [];
  readonly listeners = new Map<string, Set<Listener>>();
  parent: FakeElement | null = null;

  constructor(readonly className = "") {}

  append(child: FakeElement): FakeElement {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  contains(candidate: FakeElement): boolean {
    for (
      let current: FakeElement | null = candidate;
      current;
      current = current.parent
    )
      if (current === this) return true;
    return false;
  }

  querySelector<T extends FakeElement = FakeElement>(
    selector: string
  ): T | null {
    const match = this.children.find(child =>
      selector === ".ds-country-select"
        ? child.className.split(/\s+/).includes("ds-country-select")
        : false
    );
    if (match) return match as T;
    for (const child of this.children) {
      const nested = child.querySelector<T>(selector);
      if (nested) return nested;
    }
    return null;
  }

  addEventListener(type: string, listener: Listener): void {
    const listeners = this.listeners.get(type) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.get(type)?.delete(listener);
  }

  click(target: FakeElement): void {
    this.listeners.get("click")?.forEach(listener => listener({ target }));
  }
}

class FakeInput extends FakeElement {
  focusCount = 0;
  lastFocusOptions: FocusOptions | undefined;

  focus(options?: FocusOptions): void {
    this.focusCount += 1;
    this.lastFocusOptions = options;
  }
}

function fixture() {
  const wrapper = new FakeElement("ds-base-input__wrapper");
  const input = new FakeInput("ds-base-input__field");
  const placeholder = new FakeElement("ds-base-input__input-placeholder");
  const placeholderDigit = new FakeElement(
    "ds-base-input__input-placeholder-letter"
  );
  const countrySelector = new FakeElement("ds-country-select");
  const countryFlag = new FakeElement("ds-country-flag");
  wrapper.append(input);
  wrapper.append(placeholder);
  wrapper.append(countrySelector);
  placeholder.append(placeholderDigit);
  countrySelector.append(countryFlag);
  return {
    wrapper,
    input,
    placeholder,
    placeholderDigit,
    countrySelector,
    countryFlag,
  };
}

function install(input: FakeInput, wrapper: FakeElement): () => void {
  return installVisitorPhoneFocus(
    input as unknown as HTMLInputElement,
    wrapper as unknown as HTMLElement
  );
}

describe("visitor phone wrapper focus", () => {
  it("focuses the real input from the visible placeholder and wrapper", () => {
    const { wrapper, input, placeholder, placeholderDigit } = fixture();
    const cleanup = install(input, wrapper);

    wrapper.click(placeholderDigit);
    wrapper.click(wrapper);

    expect(input.focusCount).toBe(2);
    expect(input.lastFocusOptions).toEqual({ preventScroll: true });
    cleanup();
  });

  it("does not refocus direct input clicks, preserving native caret handling", () => {
    const { wrapper, input } = fixture();
    const cleanup = install(input, wrapper);

    wrapper.click(input);

    expect(input.focusCount).toBe(0);
    cleanup();
  });

  it("leaves the country selector and its children to the country picker", () => {
    const { wrapper, input, countrySelector, countryFlag } = fixture();
    const cleanup = install(input, wrapper);

    wrapper.click(countrySelector);
    wrapper.click(countryFlag);

    expect(input.focusCount).toBe(0);
    cleanup();
  });

  it("cleans up and does not install duplicate wrapper listeners", () => {
    const { wrapper, input, placeholder } = fixture();
    const firstCleanup = install(input, wrapper);
    const secondCleanup = install(input, wrapper);

    wrapper.click(placeholder);
    expect(input.focusCount).toBe(1);

    firstCleanup();
    wrapper.click(placeholder);
    expect(input.focusCount).toBe(2);

    secondCleanup();
    wrapper.click(placeholder);
    expect(input.focusCount).toBe(2);
  });
});

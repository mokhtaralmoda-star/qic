import {
  lifeClassicCoverageCopy,
  type LifeClassicCoverageLocale,
} from "./life-classic-coverage-markup";
import type { LifeClassicReferencePlan } from "./life-classic-reference-flow";

export type LifeClassicLimitCoverRow = {
  name: string;
  description: string;
  amount: number;
};

/**
 * Amounts and cover order read from the four original Arabic Plus More dialogs.
 * Arabic names/descriptions match the public QIC dictionary verbatim. English
 * uses its paired QIC dictionary entries, not a generated translation; the live
 * English flow failed to load, so its service copy has not been compared.
 * This is a static reference, never a quote, a calculator or a Classic dataset.
 */
const observedPlusAmounts: Readonly<Record<string, readonly number[]>> = {
  "652000": [150000, 2000, 100000, 100000, 300000],
  "1502500": [300000, 2500, 200000, 200000, 800000],
  "2503000": [400000, 3000, 300000, 300000, 1500000],
  "4553500": [750000, 3500, 400000, 400000, 3000000],
};

// The source More order is not the order of the public comparison table.
const observedCopyOrder = [0, 2, 3, 1, 4] as const;

export function lifeClassicLimitCoverRows(
  locale: LifeClassicCoverageLocale,
  maximum: string,
  plan: LifeClassicReferencePlan
): readonly LifeClassicLimitCoverRow[] | null {
  if (plan !== "plus") return null;
  if (!Object.prototype.hasOwnProperty.call(observedPlusAmounts, maximum))
    return null;
  const amounts = observedPlusAmounts[maximum];
  return observedCopyOrder.map((copyIndex, index) => {
    const copy = lifeClassicCoverageCopy[locale].rows[copyIndex];
    return {
      name: copy.title ?? "",
      description: copy.description,
      amount: amounts[index],
    };
  });
}

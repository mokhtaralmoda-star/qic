export type CarPlanKind = "tpl" | "tpl-plus" | "comprehensive";

export type CarQuoteState = {
  /** Index of the chosen option in the source vehicle-type dropdown (same in ar/en). */
  vehicleTypeIndex: number | null;
  /** Insured value typed in the car-value dialog (public number, RAM only). */
  carValue: number | null;
  plan: CarPlanKind | null;
  deductible: number | null;
  installments: boolean;
  tplNotCoveredShown: boolean;
};

function empty(): CarQuoteState {
  return {
    vehicleTypeIndex: null,
    carValue: null,
    plan: null,
    deductible: null,
    installments: false,
    tplNotCoveredShown: false,
  };
}

let state = empty();

/** Read the local quote choices; nothing here is stored or sent anywhere. */
export function getCarQuoteState(): CarQuoteState {
  return { ...state };
}

export function patchCarQuoteState(patch: Partial<CarQuoteState>): void {
  state = { ...state, ...patch };
}

export function clearCarQuoteState(): void {
  state = empty();
}

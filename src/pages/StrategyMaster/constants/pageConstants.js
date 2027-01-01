// Module: Strategy Master | Purpose: labels, limits and feature flags
export const SHOW_EXCLUSIVE_GROUP = true; // set false when the field is retired
export const LIMITS = { strategy: 100, group: 2 };
export const PAGE_SIZES = [10, 25, 50];
export const EMPTY_FORM = {
  strategy: "", beCode: "", costType: "", group: "", isCapital: false, isActive: true,
};
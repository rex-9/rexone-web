import i18n from "./i18n";

/** Direct translator reactive via the root locale subscription in RouteManager. */
export const t = i18n.t.bind(i18n);

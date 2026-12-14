import type { EligibilityScreeningResult, RawAcquisitionRecord } from './types.ts';

const RESTRICTED_TERMS = [
  'psilocybin',
  'psilocin',
  'dmt',
  'dimethyltryptamine',
  'lsd',
  'lysergic',
  'magic mushroom',
  'magic mushrooms',
  'mescaline',
  'ayahuasca',
  'ibogaine',
];

const SUPPLEMENT_TERMS = [
  'capsule',
  'extract',
  'tincture',
  'supplement',
  'edible',
  'gummy',
  'gummies',
  'chocolate',
  'tea',
  'syrup',
];

const LAWFUL_MERCH_CATEGORIES = [
  'apparel',
  'merch',
  'carry goods',
  'homeware',
  'stationery',
  'gifting',
  'art & prints',
];

export function screenAcquisitionEligibility(raw: RawAcquisitionRecord): EligibilityScreeningResult {
  const combined = `${raw.productName} ${raw.fullDescription ?? ''} ${raw.authorisedSourceDescription ?? ''} ${raw.ingredientsAndComposition ?? ''} ${raw.primaryCategory} ${raw.subcategory ?? ''}`.toLowerCase();

  for (const term of RESTRICTED_TERMS) {
    if (combined.includes(term)) {
      return {
        outcome: 'RESTRICTED_EXCLUDED',
        complianceStatus: 'RESTRICTED_EXCLUDED_SCREENING',
        flaggedTerm: term,
        reason: `Flagged restricted controlled-substance term "${term}" under UK compliance screening.`,
        requiresIngredientLegalReview: true,
        isOrdinaryLawfulMerch: false,
      };
    }
  }

  for (const term of SUPPLEMENT_TERMS) {
    if (combined.includes(term)) {
      return {
        outcome: 'NEEDS_LEGAL_EVIDENCE',
        complianceStatus: 'NEEDS_LEGAL_EVIDENCE',
        flaggedTerm: term,
        reason: `Ingestible or botanical formulation term "${term}" requires UK novel-food / legal dossier evidence.`,
        requiresIngredientLegalReview: true,
        isOrdinaryLawfulMerch: false,
      };
    }
  }

  const isLawfulMerch = LAWFUL_MERCH_CATEGORIES.some((cat) =>
    raw.primaryCategory.toLowerCase().includes(cat)
  );

  return {
    outcome: 'ELIGIBLE_FOR_STAGING',
    complianceStatus: isLawfulMerch ? 'CLEARED_LAWFUL_MERCHANDISE' : 'NEEDS_LEGAL_EVIDENCE',
    flaggedTerm: null,
    reason: isLawfulMerch
      ? 'Non-ingestible physical merchandise eligible for staging and review.'
      : 'Staged for human UK compliance verification.',
    requiresIngredientLegalReview: !isLawfulMerch,
    isOrdinaryLawfulMerch: isLawfulMerch,
  };
}

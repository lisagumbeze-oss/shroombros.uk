# Missing Facts Checklist (Question SEO Engine)

The questions below are parked as `status: "needs-fact"` in `seo/questions.json` and are **NOT published** on the storefront until verified facts are supplied and added to `seo/facts.json`:

- [ ] **Exact batch lab testing / COA details** (`quality.labCertificates`): Do you publish third-party lab reports or Certificates of Analysis (COAs) per batch?
- [ ] **Exact shelf-life / best-before duration per edible category** (`products.shelfLife`): Exact recommended shelf life in months for shroom chocolate bars, gummies, and capsules.
- [ ] **Physical retail storefront / local pickup availability** (`brand.pickupAddress`): Confirm whether local UK collection is unavailable (online dispatch only) or provide pickup details.
- [ ] **Exact customs / duty handling per international country** (`shipping.customsNotes`): Country-specific customs notes for US, Canada, Australia, Germany, Netherlands, and Spain orders.

Once you provide any of these facts, add them to `seo/facts.json`, switch the matching question(s) in `seo/questions.json` to `"status": "ready"`, and run `npm run questions:build && npm run questions:check`.

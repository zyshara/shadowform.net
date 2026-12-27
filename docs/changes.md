# Change notes

Use Git history for exact diffs. Record why behavior changed here. Keep proposals separate from shipped behavior.

## 2026-12-27 — Retire the old reset page

The wedding site was already absent from the tenant registry. Its remaining password reset page sent users to a retired subdomain and called an unmounted API. Remove the page and route. Leave shared auth disabled pending a new identity design. The companion CMS change retires the wedding collections.

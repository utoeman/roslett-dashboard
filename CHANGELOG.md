# Changelog

Alle Releases des Roslett-Dashboards, neueste zuerst.

## v0.28.1 (2027-01-01)

### Neu

- branded layout for withdrawal mails (#88)

## v0.28.0 (2027-01-01)

### Neu

- withdrawal endpoint for the shop (#87)

## v0.27.0 (2026-12-16)

### Neu

- editable variant size (#84)

## v0.26.1 (2026-12-14)

### Fehlerbehebungen

- keep shop metafields on product push (#83)

## v0.26.0 (2026-12-13)

### Neu

- internal product note (#81)

## v0.25.0 (2026-12-13)

### Neu

- discount per sale line (#80)

### Doku

- G39 table sets split into parts (#79)

## v0.24.0 (2026-12-12)

### Technik

- English file, component and route names (#77)

## v0.23.1 (2026-12-12)

### Fehlerbehebungen

- preview matches variants by Shopify ID (#76)

## v0.23.0 (2026-12-09)

### Neu

- change product category (#75)
- push all products to Shopify (#74)

## v0.22.0 (2026-11-22)

### Neu

- several photos per colour (#71)

## v0.21.0 (2026-11-22)

### Neu

- edit image colours and delete images (#68)

### Doku

- roadmap image editing (#70)
- portfolio readme and screenshots (#67)

## v0.20.0 (2026-11-15)

### Neu

- warn before leaving unsaved changes (#65)

### Fehlerbehebungen

- lock sale during refund and cancel (#63)
- actionable Shopify import errors (#62)

### Technik

- remove dead code (#64)

## v0.19.2 (2026-11-15)

### Fehlerbehebungen

- report partial stock pushes (#61)

## v0.19.1 (2026-11-15)

### Fehlerbehebungen

- warn about double-counted stock (#60)

## v0.19.0 (2026-11-15)

### Fehlerbehebungen

- skip unlinked variants in stock push (#59)

## v0.18.0 (2026-11-14)

### Fehlerbehebungen

- safer deletion of posted receipts (#58)

## v0.17.0 (2026-11-13)

### Neu

- delete posted goods receipts (#57)

### Fehlerbehebungen

- keep unsaved positions on reload (#56)

## v0.16.1 (2026-11-13)

### Fehlerbehebungen

- keep database url out of the bundle (#55)

## v0.16.0 (2026-11-13)

### Neu

- set prices after goods receipt (#53)
- price suggestion from target margin (#52)

### Fehlerbehebungen

- readable long dropdown labels (#54)

## v0.15.0 (2026-11-01)

### Neu

- delete unused suppliers (#49)

## v0.14.1 (2026-11-01)

### Fehlerbehebungen

- harden draft receipt deletion (#48)

## v0.14.0 (2026-11-01)

### Neu

- delete draft goods receipts (#47)

## v0.13.1 (2026-11-01)

### Neu

- test data reset workflow (#44)

### Fehlerbehebungen

- close receipt position editor after saving (#46)
- truncate long names in receipt positions (#45)

## v0.13.0 (2026-10-31)

### Neu

- German Shopify category search (#43)

## v0.12.0 (2026-10-31)

Keine nennenswerten Änderungen.

## v0.11.0 (2026-10-31)

### Neu

- weight, Shopify category and alt texts (#42)

## v0.10.1 (2026-10-31)

### Fehlerbehebungen

- archive and delete whole products (#41)

## v0.10.0 (2026-10-31)

### Neu

- delete unused master data (#40)

## v0.9.0 (2026-10-31)

### Neu

- push stock changes to Shopify (#39)
- upload product images to Shopify (#37)
- push products to Shopify (#36)

## v0.8.0 (2026-10-31)

### Neu

- push goods receipts to Shopify (#35)
- push prices to Shopify (#34)
- scheduled Shopify sync (#33)

## v0.7.0 (2026-10-31)

### Neu

- import Shopify orders (#32)
- shopify connection and sku linking (#31)

## v0.6.0 (2026-10-28)

### Neu

- refunds, returns and cancellation (#30)
- sales pages (#29)
- sales model (#28)

## v0.5.0 (2026-10-25)

### Neu

- shopify product csv export (#26)
- manufacturer and textile fields (#25)
- production receipts (#24)

### Doku

- add Shopify integration spec and step 9 decisions (#23)

## v0.4.1 (2026-10-24)

Keine nennenswerten Änderungen.

## v0.4.0 (2026-10-19)

### Neu

- price inputs and live margin (#21)
- stock journal and margins (#20)
- goods receipt pages (#18)
- goods receipts and stock journal API (#14)

### Technik

- skip TypeScript major updates (#16)

## v0.3.0 (2026-10-19)

### Neu

- settings pages for codes and VAT (#13)
- master data v2 with category/color codes, VAT rates and generat… (#12)

### Technik

- concise English comments and cleaned-up docs (#6)
- Dependabot für npm und GitHub Actions (wöchentlich, gebündelt) (#4)

## v0.2.0 (2026-10-19)

### Neu

- Zugangsschutz mit einem Passwort für die ganze App
- Block 1 – Design-Tokens, Produkte statt Artikel, neue Navigation

### Doku

- Abgleich mit dem Fachkonzept, Domain-Modell v2 und Screens

### Technik

- Vorschau-Datenbank nach jedem Push auf main migrieren
- Release-Workflow von Hand mit Changelog, Migration und production-Branch
- ESLint und GitHub Actions (Lint, Typecheck, Tests, Build)

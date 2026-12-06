# HoReCa Express: marque, pages légales et confidentialité

## Périmètre

Source en lecture seule : [RB-ZCode main, 96353cb](https://github.com/Maksym2025/RB-ZCode/commit/96353cb0c0263f467031feb169a40880599941b3). Adaptation des pages légales, de leur navigation, des traductions FR/DE/EN/RU, du fournisseur de préférences, du registre de services, des paramètres cookies et du formulaire d’exercice des droits. Les libellés existants de l’interface arabe restent présents ; les documents juridiques non traduits s’affichent en anglais. Le stockage Supabase, les notifications par e-mail, Google Consent Mode et les intégrations facultatives du site source ne sont pas repris.

La mise en production du code ne constitue pas l’ouverture commerciale de royal-baltic.com. La page d’attente, les domaines/DNS, la messagerie, les comptes, les commandes, les paiements, le catalogue, les prix et les intégrations restent inchangés. Le titre principal est « HoReCa Express - Royal Baltic Trade » et le nom de l’application installable est « HoReCa Express ».

## Fichiers et comportement

- Marque et shell : `app/layout.tsx`, `components/app-header.tsx`, `components/market-footer.tsx`, `lib/site-brand.ts`, les deux pages de recettes, `public/manifest.json`, `public/offline.html`, `public/sw.js`, `README.md`, `docs/IMPLEMENTATION.md`.
- Documents : `app/{legal,privacy,cookies,terms}/page.tsx`, `components/legal/legal-document{.tsx,.module.css}`, `lib/i18n/legal.ts`.
- Préférences locales : `app/privacy-consent.css`, `components/privacy/{privacy-provider,cookie-settings-button}.tsx`, `lib/privacy/{copy,preferences,service-registry}.ts`, `tests/privacy-preferences.test.mjs`. Aucun service d’analyse, de publicité ou de contenu tiers soumis au consentement n’est enregistré. Pas de bandeau intrusif ni de préférence écrite au premier chargement. Les paramètres restent accessibles depuis le pied de page et la page Cookies. L’acceptation, le refus par service et le retrait ont été testés uniquement avec des services synthétiques.
- Exercice des droits : `app/privacy/request/{layout,page,request-form}.tsx`, `app/api/privacy/request/route.ts`, `lib/server/privacy-request-{http,store}.ts`, `neon-migrations/0006_privacy_requests.sql`, `tests/privacy-request.test.mjs`, `docs/PRIVACY_REQUEST_OPERATIONS.md`. Le parcours en production indique le contact publié tant que la file n’est pas opérationnelle. Une référence n’est générée qu’après inscription en base lorsque la file est activée. La migration n’est pas exécutée automatiquement et ne nécessite aucune nouvelle base.
- En-têtes HTTP : `next.config.ts` (protection contre l’intégration en iframe et le sniffing, référent strict et permissions navigateur limitées). Le correctif de lint dans `components/storefront.tsx` conserve les filtres initialisés depuis l’URL, sans changer l’API du catalogue ni les opérations de commande.

## Contrôles et limites

Compiler et vérifier TypeScript/ESLint ; tester les cinq liens depuis le pied de page et les documents dans les quatre langues, à 1440 et 390 px ; vérifier le dialogue de paramètres, l’absence de bannière non nécessaire, le manifeste PWA, et le comportement de la demande de confidentialité. Ne pas confondre Chromium mobile émulé et un Android physique. Les tests de la file sont synthétiques ; le stockage en production et la prise en charge opérationnelle restent à confirmer avant l’activation (voir [procédure](PRIVACY_REQUEST_OPERATIONS.md)). Aucun test n’envoie de message à un client ni ne passe commande. Avant l’ouverture commerciale, faire valider les durées, les transferts effectifs et les conditions de confirmation de commande.

## Retour arrière

Réattribuer le déploiement Production précédent dans le projet Vercel HoReCa Express, après vérification de son SHA, puis inverser la modification dans `main` via un PR si nécessaire. Déploiement de référence : `7xgNxxjjnGcAmAfmsEVF1zFJ61HU`, SHA `350412bf6d22a50b67932c4cf3d4501c9589bffb`. Ne pas remplacer le domaine public ni toucher aux enregistrements DNS. Si l’intake a été activé après cette version, désactiver son flag ; ne pas effacer de données ni supprimer la table.

Pour les identifiants effectifs du Preview, du commit de merge et du déploiement final, voir les vérifications de la pull request de cette version.

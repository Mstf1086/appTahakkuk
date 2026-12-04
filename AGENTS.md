# AGENTS.md

## Project overview

This repository contains an **Angular 22** single-page application named **Tahakkuk**. Users sign in with **Firebase Authentication** (email/password) and then reach a protected area with an **anasayfa**, a **profile** page, an **ayarlar** module (Kurum Bilgileri), an admin-only **kullanıcı yönetimi** module, and a **logout** action.

The **Ayarlar** module (`/modules/ayarlar` with the **Kurum Bilgileri** (`/modules/ayarlar/kurum-bilgileri`) submodule) stays behind `authGuard` together with `profile`: only signed-in users see the menu entry, guests are redirected to `/login?returnUrl=...`. The **Kullanıcı Yönetimi** module (`/modules/kullanici-yonetimi`, component in `src/app/features/modules/kullanici-yonetimi/`) stays behind `authGuard` + `adminGuard` (`src/app/core/admin.guard.ts`): only `siteAdmin` and `orgAdmin` roles pass; guests go to `/login?returnUrl=...`, normal users are redirected to `/anasayfa`. Its anasayfa card (Yardımcı Modüller group) is rendered only for admins.

The **Damga Vergisi Hesaplama** module (`/modules/damga-vergisi-modulu`), the **Dosya Modülü** (`/modules/dosya`), the **Sözleşme Modülü** (`/modules/sozlesme/:recordNumber`) and the **HİKTB modülü** (`/modules/hiktb/:recordNumber/:contractId`) are intentionally public: guests can open them from the anasayfa module cards or by URL without signing in (the contracts module is reached through the Dosya Modülü "Sözleşme Aç" button, the hiktb module through the contracts module's "Belge Aç" button). Every other feature route stays behind `authGuard`.

The navigation adapts to the viewport: on desktop (≥ 900px) the menu sits in the top bar; on mobile the menu opens as a slide-in panel from the left.

The user-facing language is Turkish. Keep UI text and test names in Turkish unless the product scope changes.

## Runtime and toolchain

- **Node:** v24.22.3 LTS (pinned in `.nvmrc`; nvm default alias is `24`).
- **npm:** 11.19.1 (ships with Node 24.22.3).
- **Angular:** 22.2.5 with `@angular/build` 22.2.6 (the `application` builder; the legacy `@angular-devkit/build-angular` package is gone).
- **Angular CLI:** 22.2.6, installed globally with `npm install -g @angular/cli`.
- **Vite:** installed independently as a devDependency (`npm install -D vite`, currently 8.3.8) in addition to the Vite-based dev server and Vitest runner that `@angular/build` uses internally.
- **Unit tests:** Vitest 5 through the `@angular/build:unit-test` builder with the `vitest` runner and `jsdom` as the DOM environment. Karma and Jasmine have been removed.
- **Backend SDK:** Firebase 13 (`firebase/app`, `firebase/auth`, `firebase/firestore`, `firebase/storage`).

Use the Node 24 toolchain for every command:

```bash
export NVM_DIR=/usr/local/nvm
. "$NVM_DIR/nvm.sh"
nvm use 24
```

## Commands

- `npm install` — install dependencies.
- `npm run env:init` — create the local `.env` from `.env.example`.
- `npm run env:generate` — generate `src/environments/environment.ts` from `.env`.
- `npm start` — start the Angular dev server (Vite-based) on http://localhost:4200.
- `npm run build` — production build into `dist/tahakkuk/`.
- `npm run watch` — development build in watch mode.
- `npm run test:ci` — one-shot unit test run (Vitest + jsdom), standard CI command.
- `npm test` — unit tests in watch mode.

`prestart`, `prebuild`, and `pretest:ci` hooks regenerate the environment file automatically.

## Versioning rules

- **`package.json` `version` is the single source of truth.** The footer reads it through `src/app/core/app-info.ts` (`APP_VERSION`), so there is never a second hard-coded version string.
- **Every code change bumps the version by one in the last component only** (`0.0.1` → `0.0.2` → `0.0.3`). This is the "minor" increment the project owner asked for.
- **Never change the `0.0` major/minor part on your own.** `0.0.x` stays `0.0.x` until the user explicitly asks for a major/minor release; only then change `0.0.x` to `0.1.0`, `1.0.0`, etc.
- Bump the version in the same change as the code edit, and add a matching `## [x.y.z] - YYYY-MM-DD` section to `CHANGELOG.md` describing what changed.
- The version is displayed in the footer (`src/app/layout/footer.component.*`); never hide it behind a constant that is not connected to `package.json`.

## Documentation rules

- **`README.md` is the canonical setup and usage guide.** It must document installation, the `.env` variables, Firebase console setup, the available routes, the module list, the test/build commands, and troubleshooting. Update it in the same change whenever a command, route, module, environment variable, or setup step changes.
- **`CHANGELOG.md` follows the Keep a Changelog format.** Add every user-visible change under the `## [Güncellenmemiş]` heading using the `### Eklenen / ### Değiştirilen / ### Düzeltilen / ### Kaldırılan` sections (Turkish). Move entries to a version heading and bump `package.json` only when the user asks for a release.
- **Update `AGENTS.md` in the same change** whenever the stack, commands, directory layout, budgets, or the rules below change. Do not leave stale instructions behind.
- Document the *why* and the *how to use* in `README.md`; keep `AGENTS.md` limited to rules and structure. Never duplicate whole file contents between documents.
- Do not create unsolicited documentation files (summaries, reports, design notes) beyond `README.md` and `CHANGELOG.md` unless the user explicitly asks.

## Token efficiency rules

These rules exist to keep the context window small while still delivering verified work.

1. **Search first, read second.** Use `Grep`/`Glob` to locate code, then `Read` only the file (or line range) that matters. Do not read a whole directory tree or a large file to find one function.
2. **Read with bounds.** Pass `line_offset`/`n_lines` for large files. Never read `node_modules/`, `dist/`, `.angular/`, `package-lock.json`, or the generated `src/environments/environment.ts` unless the task is explicitly about them.
3. **Batch independent calls.** Put independent `Read`/`Grep`/`Bash` calls in a single message so they run in parallel instead of one round trip per file.
4. **Never re-read a file after `Edit`/`Write`.** The tool already confirms success; re-reading only to verify burns tokens.
5. **Use dedicated tools instead of shell.** `Read` instead of `cat`, `Grep` instead of `rg`, `Glob` instead of `find`; use `Bash` only for real shell semantics (package managers, git, pipelines, background processes).
6. **Prefer low-noise output modes.** Start with `files_with_matches` or `count_matches`, then read only the relevant hits. Filter command output (`| tail -n 30`) instead of dumping full logs.
7. **Reuse what you already know.** `AGENTS.md`, the manifest, and earlier tool results are the source of truth; do not re-derive the same facts by re-reading files.
8. **Test narrowly while iterating, fully at the end.** Run the single affected spec (`npm test -- --include='src/app/...spec.ts'`) during development and the full `npm run test:ci` plus `npm run build` once before declaring the work done.
9. **Group edits before verification.** Batch related edits into one change, then verify once; do not rebuild after every single-line change.
10. **Report, do not paste.** Summarize findings as short bullets with `path:line` references; do not echo build logs, diffs, or file contents into the final answer.
11. **Skip exploration that cannot change the outcome.** Do not inspect directories or generated output that the task does not touch.
12. **Ask one focused question instead of guessing.** When a rule (tax rate, rounding, access model) is ambiguous, a single structured question is cheaper than rework.

## MCP usage rules

### Angular CLI MCP

- Call `list_projects` **first** in every session before any project-specific action; take the workspace path, project name, and framework version from its output.
- Call `get_best_practices` (with the workspace path) before writing or modifying Angular code; it is the version-specific contract for standalone components, signals, and templates.
- Use `search_documentation` with the `frameworkVersion` from `list_projects` for API questions (pipe signatures, router APIs, new APIs) instead of guessing; verify the `searchedVersion` field.
- Use `run_target` for configured targets such as `build` and `test`; it requires a prior `list_projects` call.
- Use `devserver_start` → `devserver_wait_for_build` → `devserver_stop` for manual UI verification, and wait for the build after every file change while the server is alive.
- Use `onpush_zoneless_migration` only for an explicit migration request; it is read-only and must be driven one step at a time.
- Do not use the Angular MCP for things `npm` scripts already do (`npm run build`, `npm run test:ci`); use the local toolchain there to keep output small.

### Firebase MCP

- Check the CLI/MCP state with `firebase_get_environment` (and `firebase_login` when a project operation reports that authentication is required) before any project mutation.
- When `firebase_login` starts the browser flow, show **both** the login URL and the session ID to the user and tell them to verify that the session ID in the browser matches the one you display.
- Use `firebase_get_project`, `firebase_list_apps`, and `firebase_get_sdk_config` for project/app facts; use `firebase_get_security_rules` before touching rules.
- Use `firebase_init` to enable a service and `firebase_deploy` to publish. Deployments reach production: only run them when the user explicitly asks, and state exactly which targets (`only`) will be published.
- For Firebase/Google product questions, prefer `developerknowledge_answer_query`, or `developerknowledge_search_documents` followed by `developerknowledge_get_documents` for exact code or configuration; cite the returned `documents/...` sources in the answer instead of relying on memory.
- Never read, print, or transmit `.env`, tokens, or private keys through MCP calls; Firebase client config values stay in environment files.

### General

- Do not deploy, publish, or mutate remote resources without explicit user approval; local, reversible work is done freely.
- If an MCP tool fails, diagnose the cause from its output before retrying with the same arguments; do not loop on failing calls.

## Code organization

- `angular.json` — workspace and builder configuration, including bundle budgets (900 kB warning / 1.4 MB error for the initial bundle).
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json` — TypeScript configuration; `tsconfig.spec.json` registers `vitest/globals`.
- `src/main.ts` — bootstrap entry point.
- `src/index.html`, `src/styles.css` — app shell, global styles, and SEO meta tags (description, Open Graph, Twitter Card, JSON-LD, canonical).
- `public/` — static assets (`favicon.ico`, `robots.txt`).
- `src/app/app.component.*` — root component; renders the router outlet only.
- `src/app/app.config.ts`, `src/app/app.routes.ts` — providers and routing. The shell route is public and renders the top menu; `anasayfa` (the default page), `modules/damga-vergisi-modulu`, `modules/dosya`, `modules/sozlesmeler`, `modules/hiktb-liste`, `modules/tutanak-liste`, `modules/hakedis-liste`, `modules/sozlesme/:recordNumber`, `modules/hiktb/:recordNumber/:contractId`, `modules/tutanak/:recordNumber/:contractId/:belgeId`, `modules/hakedis/:recordNumber/:contractId/:belgeId/:tutanakId`, `policy` and `terms` are public child routes, while `profile` and `modules/ayarlar` (with its `kurum-bilgileri` child) stay behind `authGuard`, and `modules/kullanici-yonetimi` stays behind `authGuard` + `adminGuard` (site/org admins only). The app registers the `tr-TR` locale and provides `LOCALE_ID`.
- `src/app/core/firebase.ts` — Firebase initialization; exports `firebaseApp`, `auth`, `db`, `storage`, `firebaseConfig`, `isFirebaseConfigured`.
- `src/app/core/auth.service.ts` — Firebase Authentication wrapper (login, register, logout, profile update) with signal-based state. Calls `UserProfileService.ensureUser()` on every auth state change so email/password, Google and restored sessions are all persisted.
- `src/app/core/auth.guard.ts` — route guard that redirects unauthenticated users to `/login?returnUrl=...`.
- `src/app/core/auth-errors.ts` — maps Firebase error codes to Turkish messages.
- `src/app/core/error-handler.ts` — global `ErrorHandler`; yakalanmamış hataları `ErrorLogger` üzerinden konsola yazar.
- `src/app/core/error-logger.ts` — merkezi hata günlüğü (`ErrorLogger` servisi + `writeErrorLog`); tüm hatalar `[Tahakkuk] [HATA]/[UYARI] <bağlam> | <zaman damgası> | <hata>` biçiminde konsola yazılır, Firebase hata kodu ve ek ayrıntılar ayrı argüman olarak eklenir.
- `src/app/core/global-error-listeners.ts` — `window.onerror` ve `unhandledrejection` dinleyicileri; `main.ts` içinde bootstrap öncesinde kurulur.
- Every `catch` block that swallows an error must also log it through `ErrorLogger` (`error()` / `warn()`); raw `console.*` calls are only allowed inside `error-logger.ts`.
- `src/app/core/seo.service.ts` — sets the page title, meta description/keywords, Open Graph, Twitter Card, and the canonical link for the active page.
- `src/app/core/apps-script-db.service.ts` — the app's database layer over a deployed Apps Script Web App (`VITE_APPS_SCRIPT_URL` + `VITE_APPS_SCRIPT_SECRET`, injected through `APPS_SCRIPT_DB_CONFIG` whose factory reads `environment.appsScript`). Methods: `ping`, `list`, `ekle`, `guncelle`, `sil`, `sayfalar` (source workbook probe), `kopyala` (full copy with `hedefAdlar` sheet-name mapping), plus the module-facing `loadSheetRows(sheetName, headers)` / `writeSheet(sheetName, headers, rows)` full-rewrite API. GET for reads; POSTs send the JSON body as `text/plain;charset=utf-8` — `application/json` would trigger a CORS preflight that Apps Script does not answer, so browser writes fail with NetworkError. Every request carries the signed-in user's **Firebase ID token** (`AuthService.veriTasiyiciToken()`, cached 55 min; GET: `token` query param, POST: `token` body field — CORS preflight forbids an `Authorization` header); `Code.gs` validates it against Google's identitytoolkit and rejects requests whose origin is outside `CONFIG.ALLOWED_ORIGINS` (app domain + localhost); `ping` stays public, writes still require the shared secret. Apps Script returns errors as HTTP 200 HTML, so the service extracts the readable message and throws it (modules catch it via `ErrorLogger` + `toSyncErrorMessage`). `configured` gates mirroring/auto-load in modules. The service also carries per-user identity: `kullaniciId()` (auth uid), `organizationId()` (from `UserProfileService.getKurumId()`), `kimlikHazir()` (both loaded) — `loadSheetRows()` sends `kullaniciId`/`kurumId` based on the session role (site admin sends none and sees every row, org members send `kurumId`, users without an organization send `kullaniciId`) and `writeSheet()` stamps `KULLANICI ID`/`KURUM ID` columns plus a `korumaModu` ('tum'/'kurum'/'kullanici') so the script replaces the matching rows only; guests (no identity) get no rows and cannot write. Rows with an empty `KULLANICI ID` are adopted by the first writer when that user has no rows yet. Specs stub the service (or the config token) and `AuthService` (`veriTasiyiciToken`), never the real endpoint.
- `src/app/core/sheet-names.ts` — module table (sayfa) names in the Apps Script veritabanı: `DOCUMENTS_SHEET_NAME`, `CONTRACTS_SHEET_NAME`, `HIKTB_SHEET_NAME`, `TUTANAK_SHEET_NAME`, `HAKEDIS_SHEET_NAME`. `AppsScriptDbService.loadSheetRows()/writeSheet()` use these; module services never hard-code sheet names.
- `src/app/core/idle-timeout.service.ts` — 30-minute inactivity timeout: user interactions (pointer/keyboard/touch/wheel) reset the timer; on expiry the session is closed via `AuthService.logout()` and the user is sent to `/login?reason=idle`.
- `src/app/core/app-info.ts` — exports `APP_VERSION`, read from `package.json`; the footer renders it.
- `src/app/layout/shell.component.*` — responsive frame: flex column with `min-height: 100vh`, so the footer pins to the viewport bottom while content grows; top navigation on desktop, slide-in sidebar on mobile.
- `src/app/layout/footer.component.*` — application footer showing the app name, copyright, and the current version (no navigation links).
- `src/app/features/login/*` — login form (email/password **and** Google popup sign-in) and account creation (no module cards).
- `src/app/features/home/*` — public anasayfa (`/anasayfa`): two module-grid cards — **Ana Modüller** (Dosya Modülü, Sözleşmeler, HİKTB Belgeleri, Kabul Tutanakları, Hakediş Raporları) on top and **Yardımcı Modüller** (Damga Vergisi Hesaplama) below.
- `src/app/features/modules/shared/generic-liste.component.*` + `liste-bilesen-durumu.ts` — shared template/styles/state for the four public list modules: `GenericListRow { id, cells, openLabel }`, `GenericListColumn`, `filterRows()` (button-triggered, Turkish lowercase includes over all cells), `listeArama()` (`term`/`applied` signals). Host components define `title`, `columns`, `currentPath`, `arama`, `rows`, `visibleRows`, `loading`, `loadError`, `ara()`, `temizle()`, `onAramaInput()`, `open(row)`.
- `src/app/features/profile/*` — profile details and display name editing.
- `src/app/core/admin.guard.ts` — route guard for `/modules/kullanici-yonetimi`: requires a signed-in user whose `KimlikService.role()` is `siteAdmin` or `orgAdmin`; guests go to `/login?returnUrl=...`, other users to `/anasayfa`.
- `src/app/features/settings/*` — korumalı ayarlar modülü (`authGuard`; menüde yalnızca giriş yapmışlara görünür): `settings.component.*` (Kurum Bilgileri sekmesi ve alt `router-outlet`), `kurum-bilgileri.component.*` (kurum adı zorunlu, vergi no 10-11 hane, e-posta, adres, il/ilçe, telefon, yetkili; kurumu olmayan kullanıcıya atama mesajı; yalnızca kurum/site admini düzenler), `kurum-record.ts` (`KurumBilgileri` — `organizationId` ve `adminUid` dahil, `validateKurumInput` — Türkçe hata mesajları), `kurum.service.ts` (Firestore `organizations/{organizationId}`: `list()`, `yukle()`, `olustur()` (site admin), `kaydet()`, `adminAta()`). Spec'ler `UserProfileService` / `KurumService` / `KimlikService` için stub provider kullanır, Firestore'a gitmez.
- `src/app/features/modules/kullanici-yonetimi/*` — bağımsız kullanıcı yönetimi modülü (`/modules/kullanici-yonetimi`, `authGuard` + `adminGuard`; anasayfa Yardımcı Modüller kartı yalnızca yöneticilere görünür): `kullanici-yonetimi.component.*` (rol bazlı: site admin tüm kullanıcı ve organizationsı görür, kurum oluşturur, kullanıcıya rol/kurum atar; kurum admin yalnızca kendi kurumunun usersını görür ve `AuthService.kullaniciOlustur()` (ikincil app örneği) ile kullanıcı ekleyip kuruma atar; normal kullanıcı hiç göremez — adminGuard yönlendirir. Kullanıcı listesinde arama + **Yenile** düğmesi + liste sayacı; kullanıcı ekleme formunda e-posta biçimi ve ≥6 haneli şifre doğrulaması; başarı ve hata mesajları aynı anda gösterilir; site adminin kurum tablosunda arama, Yönetici sütunu ve kullanıcı sayısı). Kurum servisleri `../settings/` altından paylaşılır; spec'ler stub provider kullanır.
- `src/app/features/legal/*` — public legal pages: `policy.component.*` (`/policy`, privacy policy) and `terms.component.*` (`/terms`, terms of service); guest-accessible shell children used for OAuth consent screen verification links.
- `src/app/features/modules/documents/*` — public Dosya Modülü (`/modules/dosya`): record list, simple menu (Yeni kayıt / Düzenle / Sil), modal dialogs (record picker + record form), `document.schema.json` validation source, `documents.service.ts` (localStorage-backed records, cleared on sign-out, auto-mirrors every add/update/remove to the "dosyalar" sheet of the Apps Script database), unique `DOS-000001`-style record ids (`DOSYA ID` column, dedup/sort key; legacy `REC-` values still parse), "Sözleşme Aç" button per record that navigates to the contracts module, and an always-present status area (`.form-status` placeholder keeps the layout fixed; success/error messages render in place). The "dosyalar" sheet is written header-first as a full rewrite through `AppsScriptDbService.writeSheet()` and read back through `AppsScriptDbService.loadSheetRows()`; an effect triggers the load automatically when the module opens and the database is configured.
- `src/app/features/modules/contracts/*` — public Sözleşme Modülü (`/modules/sozlesme/:recordNumber`, reachable via the Dosya Modülü "Sözleşme Aç" button or the `/modules/sozlesmeler` list; the list component `contracts-liste.component.ts` opens hizmet-type records' contracts directly in the HİKTB module): record summary panel, contract list for the record, contract form modal (firma adı, vergi no 10–11 digits, Türkçe tutar, `YYYY-AA-GG` tarih), `SOZ-000001`-style contract ids, `contract-record.ts` (validation, `parseTutar`, sheet row mapping, sorting), `contracts.service.ts` (shared `contracts` signal consumed by this component and the HİKTB guard, `find()`, `set()`, `loadFromDb()` / `mirrorToDb()` helpers), contracts mirror to the "sözleşmeler" sheet with `writeSheet()` full rewrites on add/delete and auto-load on open (`loadFromDb()`). `contract-guard.service.ts` exports `hiktbContractGuard`. When `record().turu === 'hizmet'`, each contract row shows a "Belge Aç" button that navigates to the HİKTB module for that contract.
- `src/app/features/modules/hiktb/*` — public Hizmet İşleri Kabul Teklif Belgesi module (`/modules/hiktb/:recordNumber/:contractId`, guarded by `hiktbContractGuard` — record must exist, `turu` must be `hizmet`, contract must match): `hiktb-record.ts` (`HiktbRecord` interface mirroring the KİK056.0/H form fields, `HIKTB_SHEET_HEADERS` with BELGE ID / DOSYA ID / SÖZLEŞME ID columns, `HİKTB-000001`-style ids via `createBelgeId`, add/delete/sort/list/validation, sheet row mapping), `hiktb.component.*` (list with a per-row "Belge göster" button, belge modal (`modal--wide`) rendering the official KİK056.0/H form parsed from `docs/HİZMET İŞLERİ KABUL TEKLİF BELGESİ.doc` — title `HİZMET İŞLERİ KABUL TEKLİF BELGESİ(1)` with the `(1)` as a `<sup class="belge-doc__mark">` footnote marker (the form never numbers its field labels, so the nine fields use the exact Turkish labels with a trailing colon, no `(1)-(9)` prefixes, and render as a two-column `table.belge-doc__fields` label/value grid — label cell on the left, value cell beside it, empty optional table cells stay blank), one internal `Belge No / Dosya No / Sözleşme No` line above them, narrative sentence with `belgeMetni()`/`isimEki()` (dotted lines for empty optional fields), `Tarih :` line, "Görevli veya görevlilerin;" signature block (`.belge-doc__sign-value` keeps multi-line names with `white-space: pre-line`), (1) footnote, "Standart Form KİK056.0/H" footer; **Yazdır** lives in this modal (global `@page` + `@media print` rules in `src/styles.css` hide the shell chrome, the page, and the modal header/footer, show only `.belge-doc`, and print it as A4 portrait with 18/16 mm margins, black text/borders, 12 pt body, 13 pt title and `break-inside: avoid` on the field box and signature block), form modal for new/edit prefilled from the linked contract, delete confirm, toolbar with Yeni belge / Düzenle / Sil acting on the shown belge (disabled until "Belge göster" opens one; new belge auto-opens its modal), per-row "Tutanak Aç" button that navigates to the tutanak module for that belge, database sheet `hizmet işleri kabul teklif belgeleri` auto-load on open when configured, loading spinner; `updateHiktb()` in `hiktb-record.ts` powers editing).
- `src/app/features/modules/hiktb-tutanak/*` — public Hizmet İşleri Kabul Tutanağı module (`/modules/tutanak/:recordNumber/:contractId/:belgeId`, reached only through the HİKTB list's per-row "Tutanak Aç" button — not on the anasayfa and not in the menus): `tutanak-record.ts` (`TutanakRecord` mirroring the KİK057.0/H form fields, `TUTANAK_SHEET_NAME` (`src/app/core/sheet-names.ts`), `TUTANAK_SHEET_HEADERS`, `HİKTUT-000001`-style ids via `createTutanakId`, validation — başkan/muayene tarihleri/itibari bitiş/nüsha zorunlu, add/update/delete/sort/list-per-belge, sheet row mapping with `555.555,00` + `YYYY-AA-GG` normalization), `tutanak.service.ts` (shared signal, `loadFromDb()` full-sheet read of the tutanak sheet, `mirrorToDb()` full rewrite), `tutanak.component.*` (belge panel for the linked HİKTB record resolved from the database sheet, list with per-row "Tutanak göster", form modal prefilled from the linked belge, belge modal (`modal--wide`) rendering the official KİK057.0/H form — title `HİZMET İŞLERİ KABUL TUTANAĞI`, the same nine-field two-column `table.belge-doc__fields` label/value grid with the form's exact label spellings (e.g. `Sözleşmeye göre işin süresi(takvim günü):`), karşı taraf/makam oluru sentence, `MUAYENE VE KABUL KOMİSYONU` block (başkan + `uyelerMetni()`), "Yapılan işin sözleşme…" statement, `ANCAK(1)` block, `SONUÇ` paragraph (itibari tarihi, onay makamı, nüsha sayısı), `Tarih:` line, komisyon/yüklenici signature columns, komisyon görüşleri note box with the (1) footnote, and "Standart Form KİK057.0/H" footer; **Yazdır** inside the modal prints only the shown tutanak as one A4 page, `break-inside: avoid` on rows and komisyon/ANCAK/signature/note blocks), "Belgeye dön" navigation back to the HİKTB module, delete confirm, toolbar with Yeni tutanak / Düzenle / Sil acting on the shown tutanak, database auto-load on open when configured, loading spinner; `updateTutanak()` powers editing).
- `src/app/features/modules/hakedis/*` — public Hakediş Raporu module (`/modules/hakedis/:recordNumber/:contractId/:belgeId/:tutanakId`, reached only through the tutanak list's per-row "Hakediş Aç" button — not on the anasayfa and not in the menus): `hakedis-record.ts` (`HakedisRecord` mirroring the standard KİK hakediş düzeni fields, `HAKEDIS_SHEET_NAME` (`src/app/core/sheet-names.ts`), `HAKEDIS_SHEET_HEADERS`, `HKD-000001`-style ids via `createRaporId`, validation, add/update/delete/sort/list-per-tutanak, sheet row mapping with `555.555,00` + `YYYY-AA-GG`, and `computeHakedis()` — KDV tutarı, KDV dahil bedel, stopaj tutarı, bind 5 damga vergisi (`DAMGA_VERGISI_ORANI`), kümülatif iş bedeli and net ödenecek, all rounded to 2 decimals), `hakedis.service.ts` (shared signal, `loadFromDb()`, `mirrorToDb()` full rewrite), `hakedis.component.*` (tutanak panel resolved from the database sheet, list with per-row "Rapor göster" — columns HAKEDİŞ ID, hakediş no, dönem, bu hakediş bedeli, net ödenecek — form modal (KDV/stopaj default 20%, önceki hakedişler toplamı auto-suggested), rapor modal (`modal--wide`) rendering the HAKEDİŞ RAPORU: info table bound to the linked tutanak, `belge-doc__hesap` account table ending in the bold **ödenecek net tutar** row, signature columns and "Standart Form Hakediş Raporu" footer; **Yazdır** inside the modal prints only the shown report as one A4 page, hesap rows and signature columns `break-inside: avoid`), "Tutanağa dön" navigation, delete confirm, toolbar with Yeni rapor / Düzenle / Sil, database auto-load on open when configured, loading spinner; `updateHakedis()` powers editing).
- `src/app/features/modules/stamp-tax/*` — public damga vergisi hesaplama module (damga vergisi kesintisi, KDV dahil fatura bedeli, ödenecek tutar). Inputs start empty with `555.555,00` placeholders and fixed-height error slots (layout never shifts); parsed values keep the last valid number while editing.
- `src/app/features/modules/baglanti-kontrol.service.ts` — `BaglantiKontrolService` (providedIn root): module-chain delete guard for the dosya → sözleşme → HİKTB → tutanak → hakediş chain. A parent record cannot be deleted while a child record referencing it exists (e.g. a dosya with a sözleşme is blocked from deletion); editing stays free. Methods `silmeEngeliDosya/Sozlesme/Belge/Tutanak(...)` read the child sheet through `AppsScriptDbService.loadSheetRows()` and return a Turkish block message or `null`; a database read failure logs a warning via `ErrorLogger` and lets the delete proceed. Delete confirm flows in documents/contracts/hiktb/tutanak components await this check before removing.
- `src/app/core/format.ts` — shared money/date helpers: `parseTutar` (Turkish `555.555,00` / `555555.00`), `formatTutar` (no `₺` symbol, two decimals), `tutarToSheetValue`, `formatTarih` (`2026-12-31` → `31.12.2026`), `TUTAR_PATTERN`. Use these instead of ad-hoc `Intl.NumberFormat` formatting; every visible amount uses `555.555,00` without `₺`, every visible date uses `gg.aa.yyyy`.
- `src/environments/environment.ts` — generated from `.env`; never edit or commit it.
- `scripts/generate-env.mjs` — reads `.env` and writes `src/environments/environment.ts`.
- `README.md` — setup and usage guide. `CHANGELOG.md` — change log.

## Development conventions

- TypeScript with strict typing; Angular standalone components (no NgModules).
- Component styles are scoped CSS files; global styles live in `src/styles.css`.
- Angular's default formatting is two-space indentation and single quotes.
- Prefer signals and standalone services over class-field state as the app grows.
- Keep Firebase access behind `src/app/core/firebase.ts`; do not call `initializeApp` elsewhere.
- Route components are lazy-loaded with `loadComponent`; keep new feature routes lazy as well.
- The responsive breakpoint is 900px: desktop shows the top navigation, mobile shows the hamburger button and the slide-in sidebar.
- Angular CLI schematics generate new components, services, and guards; use them instead of hand-rolling boilerplate.
- Major Angular upgrades must be applied one major version at a time (`ng update @angular/cli@20`, then `@21`, then `@22`); multi-major jumps are rejected by the CLI.
- Format money with `formatTutar` from `src/app/core/format.ts` (`555.555,00`, no `₺` symbol). Do not use a `currency` pipe or ad-hoc `Intl.NumberFormat` with a currency style; if `Intl.NumberFormat` is unavoidable, use `{ style: 'decimal', minimumFractionDigits: 2, maximumFractionDigits: 2 }` so the output stays symbol-free. Format dates with `formatTarih` from the same file (`31.12.2026`); store as `YYYY-AA-GG`.
- The loading indicator lives once in `src/styles.css` as `.loading-state` / `.spinner` (keyframes `loading-spin`); do not re-declare it inside component styles — component style budget is 4 kB warning / 8 kB error.

## Feature and access rules

- **The anasayfa is the default page for everyone.** `/` redirects to `/anasayfa`, and the anasayfa route is public: guests see the module grids. Only `/profile` and `/modules/ayarlar` stay behind `authGuard`.
- **Profile is invisible to guests.** The "Profil" entry exists only in the top menu and the mobile sidebar for signed-in users; the footer contains no navigation links at all (brand, copyright, version only). The "Ayarlar" entry follows the same rule and links to `/modules/ayarlar`, which opens on the Kurum Bilgileri tab. There is no menu entry for Kullanıcı Yönetimi; it is reachable only from the anasayfa card (admins only) or by URL.
- **The damga vergisi module is a guest feature.** `/modules/damga-vergisi-modulu` is a child route of the shell, so the top menu and footer stay visible for both guests and signed-in users; it is linked from the anasayfa yardımcı modül card only.
- **The modules must not be listed in the top menu or the mobile sidebar.** They are reachable only from the anasayfa cards (never from the login screen or the menus).
- New public modules follow the same shape: a child route of the shell (so the frame stays consistent), a guest-friendly header with a "Giriş yap" entry, and a card on the anasayfa (main-module card for ana modules, helper card for yardımcı modules).
- **All module storage goes through the Apps Script database** (`AppsScriptDbService`; `VITE_APPS_SCRIPT_URL` + `VITE_APPS_SCRIPT_SECRET`). Every documents/contracts/hiktb/tutanak/hakedis change calls `writeSheet(sheetName, header, rows)` which rewrites the sheet header + rows in full; reads go through `loadSheetRows(sheetName, header)`. Mirroring is automatic on record change and loading is automatic on module open when `AppsScriptDbService.configured` is true; no manual "kaydet/yükle" buttons. When the database is not configured modules fall back to their in-memory/localStorage list without mirroring. The URL/secret are injected via `APPS_SCRIPT_DB_CONFIG`; specs stub the service, never the endpoint.
- The shell layout must keep the footer pinned to the bottom: `.shell` is a flex column with `min-height: 100vh`, `.content { flex: 1 0 auto; }`, `.footer { margin-top: auto; }`. Do not add fixed positioning to the footer.
- Calculation rules for the module: damga vergisi kesintisi = KDV hariç fatura bedeli × 9,48/1000; KDV dahil fatura bedeli = KDV hariç bedel + KDV bedeli; ödenecek tutar = KDV dahil fatura bedeli − damga vergisi kesintisi − tevkifat kesintisi. KDV bedeli and tevkifat kesintisi are manual inputs.
- Never invent modules, cards, or module entries for functionality that does not exist; show only implemented features. The anasayfa intentionally contains only real module cards — no placeholder summary cards or activity list.
- Every new route sets a Turkish `title` in `app.routes.ts` and calls `SeoService.setPage()` with a unique description.
- **Idle session timeout (30 minutes).** `IdleTimeoutService` (instantiated in `AppComponent`) watches pointer/keyboard/touch/wheel activity while a user is signed in; 30 minutes without activity closes the session via `AuthService.logout()` and redirects to `/login?reason=idle` (login page shows a Turkish notice). Sign-out clears every `tahakkuk.*` browser key, so local module lists are dropped at sign-out; the Apps Script database is the durable store.

## Environment variables

- The source of truth is the local `.env` file; it is git-ignored and must never be committed.
- `.env.example` is the committed template and uses the same `VITE_FIREBASE_*`, `VITE_APPS_SCRIPT_URL` and `VITE_APPS_SCRIPT_SECRET` keys.
- MariaDB (SkySQL serverless) bağlantı testi için `.env` içinde `MARIADB_HOST`, `MARIADB_PORT`, `MARIADB_USER`, `MARIADB_PASSWORD`, `MARIADB_CA_CHAIN` anahtarları tutulur; `scripts/generate-env.mjs` yalnızca `VITE_*` anahtarlarını okuduğu için bu değerler derlenen pakete girmez. Uygulama bu değerleri kullanmaz — yalnızca yerel MariaDB CLI testleri içindir.
- `scripts/generate-env.mjs` parses `.env` and generates the typed `environment.ts` consumed by the app.
- Angular does not read `.env` natively, so the generation step must run before any build, serve, or test command.

## Firebase Hosting

- The app deploys to the `tahakkuk` Hosting site of the `tahakkuk-bc03b` project (`firebase.json` → `hosting.target: "tahakkuk"`, applied via `firebase target:apply hosting tahakkuk tahakkuk`); the primary live URL is `https://tahakkuk.web.app`. A second site `https://tahakkuk-bc03b.web.app` exists in the same project.
- `firebase.json` → `hosting.public` is `dist/tahakkuk/browser` (the `@angular/build` application output). Pointing it anywhere else (e.g. `dist`) publishes Firebase's stock "Welcome to Firebase Hosting" page instead of the app.
- `hosting.rewrites` sends every path to `index.html` (SPA routing).
- The Firebase **Authorized domains** list must include `tahakkuk.web.app` for auth to work in production.

## Firebase Authentication

- The project is `tahakkuk-bc03b`. The **Email/Password** and **Google** providers must be enabled in the Firebase console (Authentication → Sign-in method) for the login form to work; the Google button uses `signInWithPopup` (Firebase's own OAuth flow, no Cloud Console client id needed).
- Firebase console → Authentication → Settings → **Authorized domains** must contain the deployment domain (localhost is allowed by default in development).
- `AuthService` owns every auth call; components never call the Firebase SDK directly.
- `authGuard` protects the shell route, so `/anasayfa` is public while `/profile` and `/modules/ayarlar` (dahil olmak üzere alt modülleri) redirect to `/login?returnUrl=...` when there is no session.
- Error codes from Firebase are translated to Turkish in `src/app/core/auth-errors.ts`; add new codes there instead of showing raw messages.
- `src/app/core/kimlik.service.ts` — watches `AuthService` and loads the signed-in user's profile (`AppUser`: organizationId, rol); exposes `profil` / `kullaniciId` / `organizationId` / `rol` / `hazir` signals. `AppsScriptDbService` and the settings module read identity from here; no cycle with `AuthService` (it injects `UserProfileService`, not vice versa).
- `src/app/core/user-profile.service.ts` persists users to the `users/{uid}` Firestore document (best-effort; new users get `organizationId` empty and rol `user`) and exposes `profil()`, `listUsers()`, `setDisplayName()`, `rolAta()`, `kurumAta()` (admin işlemleri; `setDoc` merge ile yeni kullanıcıya da yazılır). `firestore.rules`: kendi belgesi get/list; kendi update `rol`/`organizationId` değiştiremez; site admin her kullanıcıyı düzenler; kurum admini kendi kurumuna kullanıcı atar. `firebase.json` points Firestore at these rules.

## Testing instructions

- Tests use Vitest (Angular's `unit-test` builder) and live next to the source as `*.spec.ts`.
- Run the suite once with `npm run test:ci`; it needs no browser because `jsdom` provides the DOM.
- Run a single file with `npm test -- --include='src/app/app.component.spec.ts'`.
- The `pretest:ci` hook regenerates `src/environments/environment.ts` before the run.
- Assertions should target rendered output, not private component internals.
- Components that inject `AuthService` must be tested with a stub provider (`{ user: signal(null) }`), not the real Firebase service.
- Route-level access rules belong in `src/app/app.routes.spec.ts` using `RouterTestingHarness`.
- Components that inject `AppsScriptDbService` must be tested with a stub provider (`{ configured: true, loadSheetRows: vi.fn(), writeSheet: vi.fn() }`), not the real endpoint. Components that inject `ContractsService` must be tested with a stub whose `set()` writes to the backing `contracts` signal (a no-op `vi.fn()` leaves the list empty and breaks render assertions). Service specs that need Firestore must stub `UserProfileService` instead of calling Firestore.

## Security considerations

- Never commit `.env`, `.env.local`, credentials, tokens, or private keys.
- Keep secrets in environment variables and document required variables in `.env.example`.
- Firebase web configuration values are client-visible identifiers; still keep them out of version control.
- Keep `package-lock.json` current and review dependency changes before merging.
- Validate and encode untrusted input at system boundaries.

## Guidance for future agents

1. Inspect the current manifests and source before making architectural assumptions.
2. Run commands with Node 24 LTS; older or newer major versions are not the pinned toolchain.
3. Run `npm run test:ci` and `npm run build` before considering a change complete.
4. Update this file when the stack, commands, budgets, or directory layout changes.
5. Update `README.md` and `CHANGELOG.md` together with the behavior change they describe.
6. Follow the token efficiency rules above: search before reading, batch parallel calls, verify once.
7. If a nested directory later contains its own `AGENTS.md`, follow it for that subtree.

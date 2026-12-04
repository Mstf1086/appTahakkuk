- **Kullanıcı ayrımı**: tablolar tüm kullanıcılar arasında paylaşılır; bu yüzden her kayda
  `KULLANICI ID` (Firebase uid) ve `KURUM ID` kolonları yazılır. `list` istekleri
  `kullaniciId` ile filtrelenir (yalnızca kendi kayıtlarınız döner) ve `yaz` yalnızca sizin
  satırlarınızı değiştirir. Kimlik yüklenmeden (misafir veya kurumsuz kullanıcı) veritabanına
  yazma/okuma yapılmaz; kayıtlar cihazda kalır. Eski paylaşılan kayıtları kendinize atamak için
  `kimlikle` eylemi kullanılır (sayfa adıyla çağrılır).### Ayarlar (/modules/ayarlar)

Giriş yapmış kullanıcılara açık ayarlar modülü; üst menü ve mobil menüde **Ayarlar** bağlantısıyle
açılır (misafirler `/login?returnUrl=...` adresine yönlendirilir). Kurum bilgileri
burada düzenlenir:

- **Kurum Bilgileri** (`/modules/ayarlar/kurum-bilgileri`, varsayılan sekme): kurumunuzun bilgileri
  `organizations/{organizationId}` Firestore belgesinde tutulur (kurum adı, vergi no, e-posta, adres, il,
  ilçe, telefon ve yetkili kişi alanları); kurum/site yöneticisi düzenleyebilir, kurumu
  olmayan kullanıcıya atama mesajı gösterilir.

# Tahakkuk

Angular 22 ve Firebase Authentication ile geliştirilen **Tahakkuk** tek sayfa uygulaması.
Kullanıcılar e-posta/şifre ile giriş yaparak korumalı panoya ulaşır; **Damga Vergisi
Hesaplama** modülü ise misafirler tarafından da giriş yapılmadan kullanılabilir.

## İçindekiler

- [Özellikler](#özellikler)
- [Teknoloji](#teknoloji)
- [Kurulum](#kurulum)
- [Firebase yapılandırması](#firebase-yapılandırması)
- [Çalıştırma](#çalıştırma)
- [Test ve derleme](#test-ve-derleme)
- [Proje yapısı](#proje-yapısı)
- [Modüller](#modüller)
- [Apps Script veritabanı](#apps-script-veritabanı)
- [SEO](#seo)
- [MCP araçları](#mcp-araçları)
- [Sorun giderme](#sorun-giderme)

## Özellikler

- **Firebase Authentication**: e-posta/şifre ile giriş, **Google ile giriş**, hesap oluşturma ve çıkış.
  Her girişte (Google veya e-posta) kullanıcı Firestore `users` koleksiyonuna kaydedilir.
- **Korumalı alan**: `/profile` ve `/modules/ayarlar` rotaları `authGuard` ile korunur ve
  menülerde yalnızca giriş yapmış kullanıcılara gösterilir; oturum yoksa
  `/login?returnUrl=...` adresine yönlendirilir. `/modules/kullanici-yonetimi` rotası
  ek olarak `adminGuard` ile korunur: yalnızca site ve kurum yöneticileri açabilir,
  normal kullanıcılar anasayfaya yönlendirilir.
- **Misafir erişimi**: `/` (varsayılan sayfa) ve `/anasayfa` misafirlere açıktır; anasayfada
  modül kartları görünür, giriş bağlantısı üst menüde bulunur. `/modules/damga-vergisi-modulu`,
  `/modules/dosya`, `/modules/sozlesmeler`, `/modules/hiktb-liste`, `/modules/tutanak-liste`,
  `/modules/hakedis-liste`, `/modules/sozlesme/:recordNumber`,
  `/modules/hiktb/:recordNumber/:contractId`,
  `/modules/tutanak/:recordNumber/:contractId/:belgeId` ve
  `/modules/hakedis/:recordNumber/:contractId/:belgeId/:tutanakId` de herkese açıktır; modüller
  shell içinde
  açıldığı için üst menü ve footer
  misafirler için de görünür.
- **Modül kategorileri**: anasayfada **Ana Modüller** (Dosya Modülü, Sözleşmeler, HİKTB
  Belgeleri, Kabul Tutanakları, Hakediş Raporları) ve **Yardımcı Modüller** (Damga Vergisi
  Hesaplama) ayrı kartlarda listelenir. Liste modüllerinde tüm kayıtlar tabloda listelenir;
  satırın üzerindeki arama alanına yazıp **Ara** düğmesine basınca filtre uygulanır ve her
  satırda ilgili modülü açan **Aç** düğmesi bulunur.
- **Damga Vergisi Hesaplama modülü**: KDV hariç fatura bedelinden damga vergisi kesintisi,
  KDV dahil fatura bedeli, tevkifat kesintisi ve ödenecek tutar hesaplanır. Modül yalnızca
  anasayfadaki yardımcı modül kartı üzerinden açılır; menülerde ve giriş ekranında listelenmez.
- **Google Sheets tabanlı veritabanı**: modüllerin kayıtları (dosyalar, sözleşmeler, kabul
  teklif belgeleri, tutanaklar, hakediş raporları) Apps Script web app ile erişilen tek bir
  veritabanında tutulur; modül açılışında otomatik yüklenir, her değişiklikte sayfa baştan
  yazılır. Yapılandırma `.env` içindeki `VITE_APPS_SCRIPT_URL` ve
  `VITE_APPS_SCRIPT_SECRET` anahtarlarıyla yapılır.
- **Oturum güvenliği**: 30 dakika boyunca işlem yapılmazsa oturum güvenliğiniz için otomatik
  kapatılır; fare/klavye/dokunma etkileşimi süreyi baştan başlatır.
- **Hukuki sayfalar**: `/policy` (gizlilik politikası) ve `/terms` (kullanım koşulları) misafirler
  dahil herkese açıktır; OAuth consent screen doğrulamasında istenen herkese açık adresler
  uygulama içinde yayınlanır.
- **Responsive shell**: 900px üzerinde üst menü, altında açılır panel (hamburger).
- **Footer ve sürüm**: footer pencerenin en altında durur, içerik uzadıkça aşağı itilir; yalnızca
  uygulama adı, telif ve güncel sürüm (`package.json`) görünür; footer'da gezinme bağlantısı yoktur.
- **SEO**: sayfa başlıkları, meta description/keywords, Open Graph, Twitter Card, canonical
  bağlantısı ve `WebApplication` yapısal verisi.

## Teknoloji

| Katman | Teknoloji |
| --- | --- |
| Framework | Angular 22.2.5 (standalone, signals, `@angular/build`) |
| Test | Vitest 5 + jsdom (`@angular/build:unit-test`) |
| Backend SDK | Firebase 13 (Auth, Firestore, Storage) |
| Node | 24.22.3 LTS (`.nvmrc`) |
| Paket yöneticisi | npm 11 |

## Kurulum

### 1. Gereksinimler

- Node.js 24 LTS (`nvm install 24 && nvm use 24`)
- npm 11
- Firebase projesi: `tahakkuk-bc03b`

### 2. Bağımlılıkları kurun

```bash
npm install
```

### 3. Ortam dosyasını hazırlayın

```bash
npm run env:init          # .env.example dosyasını .env olarak kopyalar
```

`.env` dosyasını düzenleyip Firebase konsolundaki web uygulaması değerlerini girin:

```dotenv
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=tahakkuk-bc03b.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tahakkuk-bc03b
VITE_FIREBASE_STORAGE_BUCKET=tahakkuk-bc03b.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Google Sheets tabanlı Apps Script veritabanı için iki değişken eklenir
(ayrıntılar için **Apps Script veritabanı** bölümü):

```dotenv
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec
VITE_APPS_SCRIPT_SECRET=...
```

`.env` dosyası git-ignored’dır ve **asla commit edilmemelidir**.

### 4. Ortam dosyasını üretin

```bash
npm run env:generate
```

Bu komut `.env` içeriğinden `src/environments/environment.ts` dosyasını üretir. Angular `.env`
dosyasını doğrudan okumaz; bu yüzden `npm start`, `npm run build` ve `npm run test:ci`
komutlarından önce otomatik çalışır (`pre*` scriptleri).

## Firebase yapılandırması

1. [Firebase Console](https://console.firebase.google.com/) → proje `tahakkuk-bc03b`.
2. **Authentication → Sign-in method** → **Email/Password** → etkinleştirin.
3. **Authentication → Settings → Authorized domains** → yayın alan adınızı ekleyin (`localhost`
   geliştirme için varsayılan olarak izinlidir).
4. **Firestore Database** → **Create database** (yoksa) → kuralları şu dosyadaki ile değiştirin ve
   **Publish** yapın: `firestore.rules`. Kural yalnızca giriş yapmış kullanıcının kendi
   `users` koleksiyonunda kullanıcı kendi belgesini okur (rol ve kurum
   alanları değiştirilemez), site admin tüm kullanıcıları düzenler, kurum admin kendi kurumuna kullanıcı
   atar; `organizations` yazma hakkı site adminde/kendi kurumunun adminindedir.
Bu kural yayınlanmazsa profil kayıtları Firestore'a
   yazılamaz; uygulama yine çalışır, hata konsola `[Tahakkuk] [UYARI]` olarak yazılır.
5. **Project settings → Your apps → Web** uygulamasından yapılandırma değerlerini `.env`
   dosyasına kopyalayın.

## Kullanıcı profilleri ve kurumlar (Firestore)

Her girişte (e-posta/şifre, Google veya oturum geri yükleme) kullanıcı `users/{uid}`
belgesine yazılır: e-posta, görünen ad, giriş sağlayıcıları ve son giriş zamanı güncellenir;
ilk oluşturma zamanı korunur. Yeni kullanıcılar **kurumsuz ve `kullanici` rolüyle** oluşturulur.
Profildeki ad değişikliği de buraya işlenir. Tüm işlemler "en iyi çaba" ilkesiyledir:
Firestore hatası girişi engellemez, yalnızca konsola kaydedilir.

### Kurum ve rol modeli

- **Kurumlar** `organizations/{organizationId}` koleksiyonunda tutulur (kurum adı, vergi no, adres,
  iletişim bilgileri, `adminUid`). Kurum oluşturma **site yöneticisine** açıktır.
- **Kullanıcı ataması** site yöneticisi yapar; **kurum yöneticisi** kendi kurumuna kullanıcı
  ekler (Kullanıcı Yönetimi modülü → "Kullanıcı ekle"; hesap ikincil uygulama örneğiyle
  açılır ve otomatik olarak kuruma atanır).
- **Görünürlük** (Kullanıcı Yönetimi modülü): site yöneticisi tüm kullanıcı ve kurumları
  görür; kurum yöneticisi ve normal kullanıcı yalnızca **kendi kurumunun** kullanıcılarını
  görür (kurumsuz kullanıcılar listelenmez).
- **Roller**: `siteAdmin` (her şey), `orgAdmin` (kendi kurumu: kullanıcı ekleme, kurum
  yöneticisi atama, kurum bilgilerini düzenleme), `user` (salt okunur).
- **Kurum Bilgileri** formu `organizations/{organizationId}` belgesine yazar; kurumu olmayan kullanıcıya
  "kurum atanmadı" mesajı çıkar, yalnızca kurum/site yöneticisi düzenleyebilir.

## Google ile giriş

Login ekranındaki **Google ile giriş yap** düğmesi `signInWithPopup` ile Firebase'in kendi
OAuth akışını kullanır. Gereken tek yapılandırma:

1. [Firebase Console](https://console.firebase.google.com/) → **Authentication → Sign-in method** →
   **Google**'ı etkinleştirin (e-posta adresinizi "developer e-postası" olarak seçebilirsiniz).
2. Firebase Authentication → **Settings → Authorized domains** içinde yayın alan adınız
   (ör. `tahakkuk.web.app`) bulunmalı; `localhost` geliştirme için varsayılan olarak içerindedir.

Google ile giriş yapan kullanıcının Firebase hesabı otomatik oluşturulur.

## Çalıştırma

```bash
npm start          # http://localhost:4200 (Vite tabanlı geliştirme sunucusu)
npm run watch      # geliştirme derlemesi, watch modunda
```

Uygulamada:

- `/` ve `/anasayfa` → misafirler için de açık anasayfa (ana ve yardımcı modül kartları).
- `/login` → giriş (e-posta/şifre veya Google) ve hesap oluşturma ekranı.
- `/modules/damga-vergisi-modulu` → giriş gerektirmeyen damga vergisi hesaplama modülü (üst menü
  ve footer görünür, menülerde listelenmez).
- `/modules/dosya` → giriş gerektirmeyen dosya modülü (üst menü ve footer görünür, menülerde
  listelenmez).
- `/modules/sozlesmeler` → tüm sözleşmelerin herkese açık listesi; arama + "Aç"/"Belge Aç"
  düğmesi (türü hizmet olan kayıtların sözleşmelerinde düğme HİKTB modülünü açar).
- `/modules/hiktb-liste` → tüm kabul teklif belgelerinin (KİK056.0/H) herkese açık listesi;
  arama + "Aç" düğmesi ilgili belge modülünü açar.
- `/modules/tutanak-liste` → tüm kabul tutanaklarının (KİK057.0/H) herkese açık listesi;
  arama + "Aç" düğmesi ilgili tutanak modülünü açar.
- `/modules/hakedis-liste` → tüm hakediş raporlarının herkese açık listesi; arama + "Aç"
  düğmesi ilgili hakediş modülünü açar.
- `/modules/sozlesme/:recordNumber` → dosya kaydına bağlı sözleşme modülü; erişim Dosya
  Modülü'ndeki "Sözleşme Aç" düğmesi veya Sözleşmeler listesiyledir (menülerde listelenmez).
- `/modules/hiktb/:recordNumber/:contractId` → Hizmet İşleri Kabul Teklif Belgesi modülü; yalnızca
  türü "hizmet" olan dosya kaydının sözleşme listesindeki "Belge Aç" düğmesiyle açılır, ilgili
  sözleşmeye bağlıdır (adres ve guard üzerinden doğrulanır; menülerde listelenmez).
- `/modules/tutanak/:recordNumber/:contractId/:belgeId` → Hizmet İşleri Kabul Tutanağı modülü;
  bir kabul teklif belgesine bağlıdır, HİKTB listesindeki "Tutanak Aç" düğmesiyle açılır
  (menülerde listelenmez).
- `/modules/hakedis/:recordNumber/:contractId/:belgeId/:tutanakId` → Hakediş Raporu modülü;
  bir kabul tutanağına bağlıdır, Tutanak listesindeki "Hakediş Aç" düğmesiyle açılır
  (menülerde listelenmez).
- `/profile` → giriş yapmış kullanıcıların profil bilgileri (korumalı; menüde yalnızca giriş
  yapmışlara görünür).
- `/modules/ayarlar` → ayarlar modülü (korumalı; menüde yalnızca giriş yapmışlara görünür).
  Alt modül: `/modules/ayarlar/kurum-bilgileri` (varsayılan).
- `/modules/kullanici-yonetimi` → kullanıcı yönetimi modülü (`authGuard` + `adminGuard`;
  yalnızca site ve kurum yöneticileri açabilir, anasayfadaki Yardımcı Modüller kartından
  yöneticilere görünür).
- `/policy` → gizlilik politikası (herkese açık; OAuth doğrulamasında kullanılan adres).
- `/terms` → kullanım koşulları (herkese açık; OAuth doğrulamasında kullanılan adres).

## Sürümleme

- Uygulama sürümü `package.json` içindeki `version` alanından okunur ve footer’da gösterilir
  (`src/app/core/app-info.ts` → `src/app/layout/footer.component.*`).
- **Her kod değişikliğinde sürümün son bileşeni bir artırılır**: `0.0.1` → `0.0.2` → `0.0.3`.
- `0.0` (major.minor) kısmı **yalnızca proje sahibi istediğinde** değiştirilir (`0.1.0`, `1.0.0`).
- Her sürüm için `CHANGELOG.md` dosyasına `## [x.y.z] - YYYY-MM-DD` başlığı eklenir.

## Dağıtım (Firebase Hosting)

Uygulama `tahakkuk-bc03b` Firebase projesinin **`tahakkuk`** hosting sitesine dağıtılır; yayın
adresinin birincil adresi `https://tahakkuk.web.app` olur (ikinci site
`https://tahakkuk-bc03b.web.app` aynı projede kalır).

```bash
npm run build            # çıktı: dist/tahakkuk/browser
firebase deploy --only hosting
```

- `firebase.json` → `hosting.target`: `tahakkuk` (deploy hedefi; `firebase target:apply hosting
  tahakkuk tahakkuk` ile `.firebaserc` içine kaydedilir). `hosting.public`:
  `dist/tahakkuk/browser` (Angular `application` builder çıktısı). Yanlış dizin (ör. `dist`)
  dağıtılırsa Firebase'in hazır "Welcome to Firebase Hosting" sayfası görünür.
- `rewrites` tüm yolları `index.html`'e yönlendirir (SPA router); yeni rotalarda 404 alınmaz.
- Firebase Console → Authentication → **Authorized domains** ve Google Cloud Console →
  **Authorized JavaScript origins** listesine `tahakkuk.web.app` eklenmelidir.

## Test ve derleme

```bash
npm run test:ci                              # tüm birim testleri (Vitest + jsdom)
npm test -- --include='src/app/app.routes.spec.ts'   # tek dosya
npm run build                                # üretim derlemesi -> dist/tahakkuk/
```

Testler kaynak kodunun yanında `*.spec.ts` dosyalarında yaşar ve render edilen çıktıyı doğrular.

## Hata denetimi

Uygulamada tüm hatalar tek bir merkezden (`src/app/core/error-logger.ts`) konsola yazılır.
Çıktı biçimi her yerde aynıdır:

```text
[Tahakkuk] [HATA] Veritabanı "dosyalar" sayfasına yazma başarısız | 2026-11-24T09:00:00.000Z | Error: ...
```

- `[HATA]` / `[UYARI]` — kayıt seviyesi; ardından hata bağlamı, ISO zaman damgası ve hata adı/mesajı gelir.
- Kayıtların ardından hatanın kendisi (yığın iziyle) ve varsa ek ayrıntılar (Firebase hata kodu,
  kaynak dosya/satır, rota) konsola ayrı argüman olarak yazılır.

Hangi durumların kaydedildiği:

| Kaynak | Kapsam |
| --- | --- |
| `GlobalErrorHandler` (`core/error-handler.ts`) | Angular'ın yakaladığı tüm yakalanmamış hatalar |
| `global-error-listeners.ts` | `window.onerror` (çalışma zamanı hataları, yüklenemeyen kaynaklar) ve `unhandledrejection` (yakalanmamış Promise reddi) |
| `app.config.ts` → `withNavigationErrorHandler(...)` | Sayfa yönlendirme hataları |
| `ErrorLogger` (`core/error-logger.ts`) | Servis ve bileşenlerdeki `catch` blokları (her `catch` bir hata günlüğü yazar) |

`catch` bloğu hatayı yutmuyorsa bile kaydedilir; kullanıcıya gösterilen Türkçe mesaj ile konsol
kaydı birlikte çalışır. Tanılamak için geliştirici araçları → Console sekmesinde `[Tahakkuk]`
önekiyle filtreleme yapın.

## Proje yapısı

```text
src/
├── app/
│   ├── core/
│   │   ├── auth.service.ts        # Firebase Authentication sarmalayıcı
│   │   ├── auth.guard.ts          # Korumalı rota guard'ı
│   │   ├── auth-errors.ts         # Firebase hata kodları -> Türkçe mesaj
│   │   ├── error-handler.ts       # Global hata yakalayıcı (Angular ErrorHandler)
│   │   ├── error-logger.ts        # Merkezi hata günlüğü: [Tahakkuk] önekiyle konsola yazar
│   │   ├── global-error-listeners.ts # window.onerror / unhandledrejection dinleyicileri
│   │   ├── seo.service.ts         # Başlık, meta, Open Graph, canonical
│   │   ├── app-info.ts            # package.json'dan sürüm bilgisi
│   │   └── firebase.ts            # Firebase başlatma (tek nokta)
│   ├── layout/
│   │   ├── shell.component.*      # Üst menü / mobil panel (flex kolon, footer en altta)
│   │   └── footer.component.*     # Altbilgi ve sürüm bilgisi
│   ├── features/
│   │   ├── login/*                # Giriş ve hesap oluşturma
│   │   ├── home/*                 # Anasayfa: ana ve yardımcı modül kartları
│   │   ├── profile/*              # Profil (ad soyad) düzenleme
│   │   ├── legal/*                 # Gizlilik politikasi (/policy) ve kullanim koşullari (/terms)
│   │   ├── modules/stamp-tax/*    # Damga vergisi hesaplama (herkese açık)
│   │   ├── modules/documents/*    # Dosya modülü: kayıt listesi, popup menüler, veritabanı sayfası
│   │   ├── modules/contracts/*    # Sözleşme modülü: kayda bağlı sözleşmeler, veritabanı sayfası
│   │   ├── modules/hiktb/*        # HİKTB modülü: sözleşmeye bağlı kabul teklif belgeleri
│   ├── app.routes.ts              # Rotalar (public + korumalı)
│   └── app.config.ts              # Provider'lar, Türkçe locale
├── environments/environment.ts    # .env'den üretilir (commit edilmez)
└── index.html                     # SEO meta etiketleri, JSON-LD
```

## Modüller

Modüller zincir halinde birbirine bağlıdır: **dosya → sözleşme → HİKTB belgesi → tutanak →
hakediş**. Zincirdeki bir üst kayıt, alt modülde ona bağlı kayıt varken **silinemez**
(örneğin sözleşmesi olan dosya kaydı Dosya Modülünden silinemez); düzenleme ise serbesttir.
Silme denendiğinde bağlı kayıt varsa Türkçe bir uyarı gösterilir ve kayıt silinmez.

### Dosya Modülü (`/modules/dosya`)

İş kayıtlarını yönetmek için:

- **Kayıt listesi**: kayıtlar tablo halinde listelenir (işin adı, türü, usulü, usul detayı, alım
  tarihi, durum, DOSYA ID). Her kayıt, `DOS-000001` biçiminde benzersiz bir kimlik alır; her
  satırda **"Sözleşme Aç"** düğmesi o kaydın sözleşme listesini açar.
- **Menu**: `Yeni kayıt`, `Düzenle` ve `Sil` düğmeleri
  (bağlan düğmesi yalnızca oturum izni tazelenemediğinde görünür).
- **Popup akışı**: `Düzenle` ve `Sil` bir seçim penceresi açar; listeden kayıt seçilip onay
  verdiğinizde işlem uygulanır. `Yeni kayıt` ve düzenleme formu doğrulama şemasına
  (`src/app/features/modules/documents/document.schema.json`) göre kontrol edilir; hatalı alanlar
  form altında Türkçe olarak gösterilir.
- **Alanlar**: işin adı, türü (Mal/Hizmet/Yapım), usulü (İhale/Doğrudan Temin/Diğer) ve usule
  bağlı alt seçenekler (ihale: Açık İhale, Pazarlık 21-A/21-B/21-D; doğrudan temin:
  22A/22B/22C), alım tarihi ve isteğe bağlı açıklama.
- **Otomatik veritabanı senkronizasyonu**: Modül açıldığında **dosyalar** sayfasının
  veri satırları otomatik yüklenir (aynı kayıt iki kez eklenmez; erişim token'ı sayfa
  yenilemesiyle kaybolduğu için servis izni sessizce yeniler, `prompt: 'none'` — sessiz yenileme
  kayıtlar sayfa yenilemesinde yeniden kurulur). Kayıt
  eklendiğinde, düzenlendiğinde veya silindiğinde tablo **baştan yazılır**: `tahakkuk.web.app`
  klasöründe (yoksa oluşturulur) tablo içeriği temizlenir, başlık satırı ve tüm kayıtlar
  güncel haliyle yazılır — böylece silinen kayıtlar tabloda geride kalmaz. Sessiz yenileme
  olmazsa yazım atlanır ve bağlantı kurulup yüklenir.
- **Depolama**: kayıtlar cihazdaki `localStorage` alanında (`tahakkuk.documents.v1`) tutulur ve
  hesaptan çıkış yapıldığında silinir.

### Sözleşme Modülü (`/modules/sozlesme/:recordNumber`)

Dosya Modülü'ndeki bir kayda bağlı sözleşmeleri yönetmek için; **herkese açıktır** fakat
listeye girmek için dosya kaydına ihtiyaç duyduğunuzdan erişim Dosya Modülü'ndeki
**"Sözleşme Aç"** düğmesiyledir:

- **Kayıt paneli**: adresdeki DOSYA ID ile eşleşen dosya kaydının özeti (işin adı, türü, usulü,
  alım tarihi) gösterilir; adres bir kayda işaret etmiyorsa yönlendirme notu görünür.
- **Sözleşme listesi**: kayda bağlı sözleşmeler tablo halinde listelenir (Sözleşme ID, firma
  adı, vergi no, tutar, tarih). Sözleşmeler `SOZ-000001` biçiminde benzersiz kimlik alır ve
  DOSYA ID'ye göre artan sıralanır.
- **Menu**: `Yeni sözleşme` ve `Sil` düğmeleri.
- **Sözleşme formu**: firma adı, vergi no (10-11 haneli rakam), sözleşme tutarı (Türkçe sayı
  biçimi, örn. `12.500,75`) ve sözleşme tarihi (`YYYY-AA-GG`); hatalı alanlar form altında
  Türkçe gösterilir.
- **Otomatik veritabanı senkronizasyonu**: Modül açıldığında **sözleşmeler** sayfasının
  veri satırları (başlık satırı atlanarak) otomatik yüklenir; sözleşme eklendiğinde veya
  silindiğinde tablo, Dosya Modülü'ndeki gibi başlık satırıyla **baştan yazılır**.
- **Depolama**: sözleşmeler tarayıcıda kalıcı olarak tutulmaz; tablo okuması veritabanı
  üzerinden yapılır, yerel liste sayfa yenilemesinde oradan yeniden kurulur.
- **Tablolar okunurken "Yükleniyor…"**: kayıtlar gelene kadar listenin olduğu
  yerde hareketli bir gösterge belirir; yükleme bitince tablo yerini alır.

### Hizmet İşleri Kabul Teklif Belgesi (`/modules/hiktb/:recordNumber/:contractId`)

Türü **hizmet** olan dosya kayıtlarının sözleşmelerine bağlı kabul teklif belgesi (KİK056.0/H)
düzenlemek için; erişim yalnızca Sözleşme Modülü listesindeki **"Belge Aç"** düğmesiyledir:

- **Erişim kuralı**: adres doğrulanamazsa (kayıt yoksa Dosya Modülü'ne, türü hizmet değilse veya
  sözleşme eşleşmezse Sözleşme Modülü'ne) kullanıcı yönlendirilir; belge her zaman bir dosya
  kaydı ve bir sözleşmeye bağlıdır.
- **Belge listesi**: ilgili sözleşmeye kayıtlı belgeler tablo halinde listelenir (BELGE ID,
  yüklenici, tarihler, tutar).
- **Belge görüntüleme (resmî form düzeni)**: listedeki her satırdaki **"Belge göster"** düğmesi
  belgeyi ayrı pencerede, `docs/HİZMET İŞLERİ KABUL TEKLİF BELGESİ.doc` (Standart Form
  KİK056.0/H) düzenine uygun gösterir: başlık `HİZMET İŞLERİ KABUL TEKLİF BELGESİ(1)`
  (üst simgedeki `(1)` yalnızca dipnot göstergesidir), resmî formdaki iki sütunlu etiket/değer
  tablosu sırasıyla dokuz alanı
  (`İşin adı:`, `Yüklenicinin adı/ticari unvanı:`, `Sözleşme tarihi:`, `Sözleşme bedeli:`,
  `Sözleşmeye göre işin süresi (takvim günü):`, `Sözleşmeye göre işin bitirilmesi gereken tarih:`,
  `Varsa süre uzatımları:`, `Süre uzatımı dahil işin bitirilmesi gereken tarih:`,
  `İşin bitirildiği tarih:`), ardından formdaki bildirim cümlesi (yüklenici adı, dilekçe tarihi,
  talimat veren ve ön inceleme tarihi doldurulur; boş alanlar resmî formdaki gibi noktalı çizgiyle
  gösterilir), "Gereğinin yapılmasını arz ederim/ederiz.", `Tarih :` satırı, "Görevli veya
  görevlilerin;" imza bölümü, (1) dipnotu ve "Standart Form KİK056.0/H / Hizmet İşleri Kabul
  Teklif Belgesi" alt bilgisi. Alan adları belgede numaralandırılmadığı için pencerede de
  numara kullanılmaz; Belge No / Dosya No / Sözleşme No tek satırda gösterilir.
- **Yazdırma (A4 raporu)**: penceredeki **"Yazdır"** düğmesi yalnızca açık belgeyi yazdırır — üst
  menü, kenar çubuk, alt bilgi, düğme çubuğu ve pencerenin başlık/alt bilgi satırları yazdırmaya
  dahil edilmez. Yazdırma stili `src/styles.css` içindedir: A4 dikey sayfa ve 18/16 mm kenar
  boşluğu, siyah metin ve çizgiler, 12 pt gövde / 13 pt başlık, alan tablosunun her satırı ve
  imza bölümü
  sayfa sonunda bölünmez (`break-inside: avoid`). Belge penceresi kapalıyken sayfa normal
  şekilde yazdırılır.
- **Düzenle ve Sil**: "Yeni belge" düğmesiyle aynı düğme çubuğundadır ve "Belge göster" ile
  açılan belge üzerinde çalışır; açık belge yoksa devre dışıdır. **Düzenle** belgeyi form
  alanlarıyla açar, güncelleme veritabanındaki sayfaya yazılır. Yeni belge eklendikten sonra belge
  penceresi kendiliğinden açılır.
- **Belge ID**: `HİKTB-000001` biçiminde benzersiz kimlik alır ve tabloda BELGE ID sütununda
  görünür; sıralama ve tekilleştirme bu kimliğe göre yapılır.
- **Belge formu**: sözleşmeden yüklenici adı, sözleşme tarihi ve bedel öndoldurulur; işin
  süresi, bitirilme tarihleri, süre uzatımları, ön inceleme tarihi, dilekçe tarihi, talimat
  veren, günün tarihi, görevli bilgileri ve unvanları doldurulur. Zorunlu alanlar boşsa
  form altında Türkçe hata gösterilir.
- **Otomatik veritabanı senkronizasyonu**: modül açıldığında veritabanındaki
  **hizmet işleri kabul teklif belgeleri** tablosu otomatik yüklenir; belge eklendiğinde,
  güncellendiğinde veya silindiğinde tablo başlık satırıyla **baştan yazılır**. Tablolar
  okunurken liste yerinde "Yükleniyor…" göstergesi belirir.
- **Tutanak Aç**: her belge satırındaki **"Tutanak Aç"** düğmesi o belgeye bağlı kabul
  tutanağını açar (aşağıdaki modül).

### Hizmet İşleri Kabul Tutanağı (`/modules/tutanak/:recordNumber/:contractId/:belgeId`)

Bir kabul teklif belgesine bağlı kabul tutanağı (KİK057.0/H) düzenlemek için; erişim HİKTB
listesindeki **"Tutanak Aç"** düğmesiyledir:

- **Erişim kuralı**: dosya kaydı ve sözleşme teklif belgesiyle aynı kuralla doğrulanır; adres
  geçersizse kullanıcı yönlendirilir. Tutanağın bağlı olduğu teklif belgesi veritabanındaki
  **hizmet işleri kabul teklif belgeleri** tablosundan çözümlenir; bulunamazsa modül uyarı
  gösterir ve **"Belgeye dön"** düğmesi HİKTB modülüne geri götürür.
- **Tutanak listesi**: bağlı belgeye kayıtlı tutanaklar tablo halinde listelenir (TUTANAK ID,
  BELGE ID, komisyon başkanı, muayene tarihleri).
- **Tutanak görüntüleme (resmî form düzeni)**: **"Tutanak göster"** düğmesi tutanağı ayrı
  pencerede, `docs/HİZMET İŞLERİ KABUL TUTANAĞI.doc` (Standart Form KİK057.0/H) düzenine uygun
  gösterir: resmî formdaki iki sütunlu etiket/değer tablosu — alan adları formdan birebir
  alınmıştır (ör. `Sözleşmeye göre işin süresi(takvim günü):`) — sözleşme karşı tarafı,
  makam oluru tarihi, MUAYENE VE KABUL KOMİSYONU (başkan ve üyeler), bildirim cümlesi,
  "Yapılan işin sözleşme ve eklerine uygun…" tespiti, **ANCAK(1)** bloğu, **SONUÇ** paragrafı
  (itibari bitiş tarihi, onay makamı, nüsha sayısı), `Tarih:` satırı, komisyon ve yüklenici
  imza kolonları, komisyon görüşleri kutusu, (1) dipnotu ve "Standart Form KİK057.0/H / Hizmet
  İşleri Kabul Tutanağı" alt bilgisi. Belirlenemeyen alanlar resmî formdaki gibi noktalı
  çizgiyle gösterilir.
- **Yazdırma (A4 raporu)**: **"Yazdır"** düğmesi yalnızca açık tutanağı yazdırır; uygulama
  kabuğu ve pencere başlık/altlığı hariç tutulur, çıktı siyah metin/çizgiyle A4 dikey tek sayfa
  olarak yazdırılır (alan satırları, komisyon, ANCAK, imza blokları ve görüşler kutusu
  `break-inside: avoid` ile sayfa sonunda bölünmez).
- **Tutanak ID**: `HİKTUT-000001` biçiminde benzersiz kimlik alır; sıralama ve tekilleştirme bu
  kimliğe göre yapılır.
- **Tutanak formu**: teklif belgesinden işin adı, yüklenici, sözleşme tarihi/bedeli, süre ve
  bitirilme tarihleri öndoldurulur; sözleşme karşı tarafı, makam oluru tarihi, komisyon
  başkanı/üyeleri, muayene yeri ve tarih aralığı, ANCAK notu, itibari bitiş tarihi, onay
  makamı, nüsha sayısı, tarih ve komisyon görüşleri doldurulur. Zorunlu alanlar boşsa form
  altında Türkçe hata gösterilir.
- **Otomatik veritabanı senkronizasyonu**: modül açıldığında veritabanındaki
  **hizmet işleri kabul tutanakları** tablosu otomatik yüklenir; tutanak eklendiğinde,
  güncellendiğinde veya silindiğinde tablo başlık satırıyla **baştan yazılır**.
- **Hakediş Aç**: her tutanak satırındaki **"Hakediş Aç"** düğmesi o tutanağa bağlı hakediş
  raporunu açar (aşağıdaki modül).

### Hakediş Raporu (`/modules/hakedis/:recordNumber/:contractId/:belgeId/:tutanakId`)

Bir kabul tutanağına bağlı hakediş raporu (KİK hakediş düzeni) düzenlemek için; erişim Tutanak
modülü listesindeki **"Hakediş Aç"** düğmesiyledir:

- **Bağlantı**: tutanak veritabanındaki **hizmet işleri kabul tutanakları** sayfasından çözümlenir;
  bulunamazsa modül uyarı gösterir ve **"Tutanağa dön"** düğmesi Tutanak modülüne geri götürür.
  Raporun hakediş dönemi, belge adı, komisyon başkanı, bu hakediş bedeli ve net ödenecek tutarı
  listede görünür; yeni raporda tutanağın diğer raporlarının toplamı "önceki hakedişler"
  alanına otomatik önerilir.
- **Rapor görüntüleme (hakediş düzeni)**: **"Rapor göster"** düğmesi raporu ayrı pencerede
  standart KİK hakediş raporu düzeninde gösterir: tutanağa bağlı sözleşme/bilgi tablosu (işin
  adı, yüklenici, sözleşme tarihi/bedeli, iş bitirme tarihi, hakediş dönemi) ve hesap tablosu —
  bu hakediş bedeli (KDV hariç), önceki hakedişler toplamı, kümülatif iş bedeli, KDV (oranı ve
  tutarı), KDV dahil hakediş bedeli, stopaj (oranı ve tutarı), bind 5 (0,948%) damga vergisi,
  avans mahsubu ve **ödenecek net tutar**; ardından tarih, komisyon ve yüklenici imza kolonları
  ve "Standart Form Hakediş Raporu" alt bilgisi. Tutarlar `555.555,00` biçimindedir (₺ simgesi
  yok).
- **Yazdırma (A4 raporu)**: **"Yazdır"** düğmesi yalnızca açık raporu yazdırır; uygulama
  kabuğu ve pencere başlık/altlığı hariç tutulur, çıktı siyah metin/çizgiyle A4 dikey tek sayfa
  olarak yazdırılır (hesap tablosunun satırları ve imza kolonları `break-inside: avoid` ile
  bölünmez).
- **Hakediş ID**: `HKD-000001` biçiminde benzersiz kimlik alır; sıralama ve tekilleştirme bu
  kimliğe göre yapılır.
- **Rapor formu**: hakediş no, dönem başlangıç/bitiş, bu hakediş bedeli (zorunlu), önceki
  hakedişler toplamı, KDV oranı (%20 varsayılan), stopaj oranı (%20 varsayılan), avans mahsubu,
  rapor tarihi (tutanak tarihinden öndoldurulur) ve açıklama. Zorunlu alanlar boşsa form
  altında Türkçe hata gösterilir.
- **Otomatik veritabanı senkronizasyonu**: modül açıldığında veritabanındaki **hakediş raporları**
  tablosu otomatik yüklenir; rapor eklendiğinde, güncellendiğinde veya silindiğinde tablo
  başlık satırıyla **baştan yazılır**.

### Ayarlar (`/modules/ayarlar`)

Giriş yapmış kullanıcılara açık ayarlar modülü; üst menü ve mobil menüde **Ayarlar** bağlantısıyla
açılır (misafirler `/login?returnUrl=...` adresine yönlendirilir).

- **Kurum Bilgileri** (`/modules/ayarlar/kurum-bilgileri`, varsayılan sekme): kurumunuzun bilgileri Firestore
  `organizations/{organizationId}` belgesinde tutulur. Kurum adı (zorunlu),
  vergi no (10-11 hane), e-posta, adres, il, ilçe, telefon ve yetkili kişi alanları
  düzenlenir; **Kaydet** ile Firestore'a yazılır, modül açılışında mevcut bilgiler otomatik
  yüklenir.

### Kullanıcı Yönetimi (`/modules/kullanici-yonetimi`)

`authGuard` + `adminGuard` ile korunan bağımsız modül: yalnızca site yöneticisi (siteAdmin)
ve kurum yöneticisi (orgAdmin) açabilir; anasayfadaki Yardımcı Modüller kartı da yalnızca
yöneticilere görünür. Site yöneticisi tüm kullanıcı ve kurumları görür; kurum yöneticisi
kendi kurumunun kullanıcılarını görür ve kullanıcı ekler; Firestore `users` koleksiyonu
okunur; e-posta, ad soyad, giriş yöntemi (E-posta/Google), son giriş tarihi görünür.

Liste üzerinde kullanıcı arama alanı, **Yenile** düğmesi ve liste sayacı vardır. Kullanıcı
ekleme formunda e-posta biçimi ve en az 6 haneli şifre doğrulanır; işlem sonuçları (başarı ve
hata) aynı anda gösterilir. Site yöneticisi kurum tablosunda kurum adı/e-posta/vergi no ile
arama yapabilir; tabloda her kurumun yöneticisi ve kullanıcı sayısı görünür.

### Biçimler

- **Tutarlar**: `555.555,00` (binlik ayraç nokta, ondalık virgül, iki ondalık basamak);
  hiçbir yerde `₺` simgesi kullanılmaz. Rakam girilen inputlar `555.555,00`
  placeholder'ıyla aynı biçimi kabul eder.
- **Tarihler**: kullanıcıya `31.12.2026` (gg.aa.yyyy) olarak gösterilir; form ve veri katmanında
  `YYYY-AA-GG` tutulur.

### Damga Vergisi Hesaplama (`/modules/damga-vergisi-modulu`)

| Sıra | Alan | Nasıl hesaplanır |
| --- | --- | --- |
| 1 | KDV hariç fatura bedeli | Manuel giriş |
| 2 | KDV bedeli | Manuel giriş |
| 3 | KDV dahil fatura bedeli | `KDV hariç bedel + KDV bedeli` (sistemsel) |
| 4 | Damga vergisi kesintisi | `KDV hariç fatura bedeli × 9,48/1000` (sistemsel) |
| 5 | Tevkifat kesintisi | Manuel giriş |
| 6 | Ödenecek tutar | `KDV dahil fatura bedeli − damga vergisi kesintisi − tevkifat kesintisi` (sistemsel) |

Tutarlar kuruş hassasiyetinde yuvarlanır ve `555.555,00` biçiminde gösterilir (₺ simgesi
kullanılmaz). Girdiler boş açılır, `555.555,00` örneği placeholder olarak görünür ve hata
mesajı için ayrılan satır sabit yüksekliktedir (sayfa kaymaz). Modül giriş gerektirmez; yalnızca
anasayfadaki yardımcı modül kartı üzerinden erişilir (menülerde ve giriş ekranında listelenmez).

## Apps Script veritabanı

İsteğe bağlı, Google Sheets tabanlı bir veritabanı katmanı. Uygulama bu katmanı
`AppsScriptDbService` üzerinden kullanır (`src/app/core/apps-script-db.service.ts`):

- **Yapılandırma**: `.env` içindeki `VITE_APPS_SCRIPT_URL` (web app `/exec` adresi) ve
  `VITE_APPS_SCRIPT_SECRET` (yazma eylemleri için paylaşılan gizli anahtar) anahtarları;
  `scripts/generate-env.mjs` bunları `environment.appsScript` altına yazar.
- **Eylemler**: `ping`, `token` (gönderilen token'ın sahibini döner), `list`, `ekle`,
  `guncelle`, `sil`, `sayfalar` (kaynak keşfi) ve `kopyala` (kaynak e-tablodan tüm sayfaları
  kopyalama; `hedefAdlar` ile ad haritalama). Okuma çağrıları GET, yazma çağrıları saf JSON
  gövdeyle POST atar; script’in 302 yönlendirmesini `fetch` kendisi takip eder.
- **Kimlik doğrulama**: her istek giriş yapan kullanıcının **Firebase ID token'ını** taşır
  (GET'te `token` sorgu parametresi, POST'ta gövdedeki `token` alanı — Apps Script CORS'ta
  `Authorization` başlığını okuyamadığı için). `AuthService.veriTasiyiciToken()` token'ı
  üretir; `AppsScriptDbService` 55 dakika önbellekler ve sonra zorunlu yeniler. Apps Script
  tarafı (`Code.gs`) token'ı Google kimlik servisiyle doğrular, sonucu 55 dakika CacheService'te
  tutar; ayrıca `CONFIG.ALLOWED_ORIGINS` dışındaki kaynaklardan gelen istekleri reddeder
  (uygulama: `https://tahakkuk.web.app`, geliştirme: `http://localhost:4200`). `ping` hariç
  tüm eylemler geçerli token ister; yazma eylemleri ayrıca secret ister. Script'i dağıtırken
  `firebaseApiKey_()` içindeki yer tutucuyu gerçek Firebase Web API anahtarıyla değiştirin.
- **Hata davranışı**: Apps Script hataları HTTP 200 ile HTML sayfası döndürür; servis yanıtı
  ayrıştırıp içindeki okunabilir mesajı `ok: false` + `error` olarak döner, tüm hataları
  `ErrorLogger` ile kaydeder.
- **Script kaynağı**: `Code.gs` (repo kökü, `.gitignore`’da) — Google editörüne yapıştırılıp
  *Deploy → New deployment → Web app* (access: Anyone, execute as: Me) ile yayınlanır.
  Kapsamların güncellenmesi için mevcut dağıtımı düzenlemek yerine **yeni dağıtım** oluşturmak
  gerekir.
- **Kotalar/performans**: çağrı başına ~0,2–4 saniye (soğuk başlama dahil); consumer hesap
  günlük çalışma süresi kotası vardır — yüksek hacimli ekranlarda yerel önbellek kullanılması
  önerilir.
- **Kullanıcı ayrımı**: tablolar tüm kullanıcılar arasında paylaşılır; bu yüzden her kayda
  `KULLANICI ID` (Firebase uid) ve `KURUM ID` kolonları yazılır. `list` istekleri `kullaniciId`
  ile filtrelenir (yalnızca kendi kayıtlarınız döner) ve `yaz` yalnızca sizin satırlarınızı
  değiştirir. Kimlik yüklenmeden (misafir) veritabanına yazma/okuma yapılmaz; kayıtlar
  cihazda kalır. Eski paylaşılan kayıtları kendinize atamak için `kimlikle` eylemi
  kullanılır (sayfa adıyla çağrılır).

## SEO

- `src/index.html`: `lang="tr"`, description, keywords, robots, Open Graph, Twitter Card,
  `WebApplication` JSON-LD ve canonical etiketi.
- `src/app/core/seo.service.ts`: her sayfa kendi başlığını, açıklamasını ve paylaşım
  meta etiketlerini `SeoService.setPage()` ile günceller.
- `public/robots.txt`: arama motorlarına açık izin.
- Rotalar `title` alanıyla tanımlanır (`app.routes.ts`).

## MCP araçları

Bu proje için iki MCP sunucusu kullanılabilir:

- **Angular CLI MCP**: proje keşfi (`list_projects`), en iyi pratikalar
  (`get_best_practices`), dokümantasyon araması (`search_documentation`), hedef çalıştırma
  (`run_target`) ve geliştirme sunucusu (`devserver_start` / `devserver_wait_for_build`).
- **Firebase MCP**: proje ve uygulama bilgisi, SDK yapılandırması, güvenlik kuralları, dağıtım ve
  Firebase dokümantasyonu (`developerknowledge_*`).

Ayrıntılı kullanım kuralları için [AGENTS.md](AGENTS.md) dosyasındaki “MCP kullanım kuralları”
bölümüne bakın.

## Sorun giderme

| Belirti | Çözüm |
| --- | --- |
| “Firebase yapılandırması eksik” uyarısı | `.env` dosyasını oluşturup `npm run env:generate` çalıştırın. |
| Yayında “Firebase Hosting Setup Complete / Welcome to Firebase Hosting” sayfası görünüyor | `firebase.json` → `hosting.public` değeri `dist/tahakkuk/browser` olmalı; `npm run build` sonrası yeniden `firebase deploy --only hosting` çalıştırın. |
| Giriş yapılamıyor | Firebase Console → Authentication → Email/Password etkin mi? |
| `auth/operation-not-allowed` | Aynı ayar: Email/Password sağlayıcısı açık olmalı. |
| `auth/domain-not-authorized` | Authorized domains listesine alan adınızı ekleyin. |
| Değişiklikler görünmüyor | `npm start` çalışıyor mu? `npm run env:generate` sonrası yeniden başlatın. |
| “Google OAuth istemci kimliği yapılandırılmamış” | `.env` içine `VITE_GOOGLE_CLIENT_ID` ekleyip `npm run env:generate` çalıştırın. |
| Yetkilendirme 45 sn sonra “pencere yanıt vermedi” hatası veriyor | Pencere pop-up engelleyicide açıldıysa izne basın; yoksa bulundüğunuz adresin (ör. `http://localhost:4200`) **Authorized JavaScript origins** listesinde olduğunu ve OAuth consent ekranında hesabınızın **Test users** listesinde olduğunu kontrol edin. |
| Bir işlem hata veriyor ama sebebi belli değil | Tüm hatalar tarayıcı konsoluna `[Tahakkuk] [HATA] <bağlam> | <zaman> \| <hata>` biçiminde yazılır (hata ayrıntısı ve yığın iziyle birlikte); geliştirici araçları → Console sekmesinde `[Tahakkuk]` ile filtreleyin. |

## İlgili belgeler

- [CHANGELOG.md](CHANGELOG.md) — sürüm bazlı değişiklik kayıtları
- [AGENTS.md](AGENTS.md) — geliştirme kuralları, token verimliliği ve MCP kullanım kuralları

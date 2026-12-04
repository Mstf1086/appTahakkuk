# Changelog

Bu dosya [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/) biçimine göre tutulur ve
sürümler [Semantic Versioning](https://semver.org/lang/tr/) kurallarına uyar.

**Sürüm kuralı:** uygulama sürümü `package.json` içinde tutulur. Her kod değişikliğinde sürümün
son bileşeni bir artırılır (`0.0.1` → `0.0.2`); `0.0` (major.minor) kısmı yalnızca proje sahibi
istediğinde değiştirilir.

## [0.0.53] - 2026-12-04

### Düzeltilen

- **Kullanıcı Yönetimi sayfa stili onarıldı**: modül Ayarlar'dan bağımsız modüle taşınırken
  stil dosyası eksik kalmıştı; `form-panel`, `field`, `field-row`, `menu-bar`, `action`
  (birincil/küçük varyantlar dahil), `form-success` ve `role-select` sınıfları tanımsız olduğu
  için formlar, düğmeler ve tablodaki rol/kurum seçim kutuları bozuk görünüyordu. Tüm sınıflar
  Kurum Bilgileri sayfasıyla tutarlı biçimde tanımlandı; 900 px altı ekranlar için araç çubuğu
  ve tablo hücre boşlukları düzenlendi.

## [0.0.52] - 2026-12-04

### Değiştirilen

- **Kullanıcı Yönetimi görünüm ve işlev güncellemesi**: başarı ve hata mesajları artık aynı
  anda gösterilir (bir işlem hatası başarı mesajını silmez); kullanıcı ekleme formunda e-posta
  biçimi ve en az 6 haneli şifre doğrulaması eklendi; araç çubuğuna **Yenile** düğmesi eklendi;
  site yöneticisinin kurum tablosuna arama alanı (kurum adı, e-posta, vergi no), **Yönetici**
  sütunu ve liste sayacı eklendi.

## [0.0.51] - 2026-12-04

### Eklenen

- **Modül zinciri silme kuralı**: dosya → sözleşme → HİKTB belgesi → tutanak → hakediş
  zincirinde bir üst kayıt, alt modülde ona bağlı kayıt varken **silinemez** (örneğin
  sözleşmesi olan dosya kaydı Dosya Modülünden silinemez). Düzenleme serbest kalır.
  Yeni `BaglantiKontrolService` silme öncesinde veritabanındaki alt kayıtları kontrol eder
  ve engel varsa Türkçe bir uyarı gösterir; veritabanına ulaşılamazsa silme engellenmez.

## [0.0.50] - 2026-12-04

### Değiştirilen

- **Kullanıcı Yönetimi bağımsız modül oldu**: Ayarlar altından çıkarılıp
  `/modules/kullanici-yonetimi` yoluna taşındı. Yeni `adminGuard` yalnızca site
  yöneticisi (siteAdmin) ve kurum yöneticisi (orgAdmin) geçerine izin verir; misafirler
  giriş sayfasına, normal kullanıcılar anasayfaya yönlendirilir. Anasayfadaki kart
  Yardımcı Modüller altında yalnızca yöneticilere görünür; Ayarlar sayfasında artık
  yalnızca Kurum Bilgileri sekmesi vardır.

## [0.0.49] - 2026-12-04

### Eklenen

- **`appsscript.json` manifest referansı**: Apps Script projesinin OAuth yetki kapsamları
  (`script.external_request`, `spreadsheets`, `script.scriptapp`) depoda belgelendi;
  Firebase token doğrulaması için gereken harici istek izninin editörde onaylanması
  gerektiği kullanıcıya bildirildi.

## [0.0.48] - 2026-12-04

### Eklenen

- **Apps Script veritabanına token tabanlı erişim**: artık her istek giriş yapan kullanıcının
  Firebase ID token'ını taşır. Kullanıcı giriş yaptıktan sonra `AppsScriptDbService` token'ı
  üretir (55 dakika önbellekli, Firebase SDK 1 saatlik token üretir), isteklerle gönderir;
  Apps Script token'ı Google kimlik servisiyle (`identitytoolkit accounts:lookup`) doğrular
  ve sonucu 55 dakika önbelleğe alır.
- **Origin kısıtı**: Apps Script artık yalnızca `https://tahakkuk.web.app` (ve yerel
  geliştirme için `http://localhost:4200`) kaynaklı istekleri kabul eder; doğrudan
  tarayıcıdan/postman'dan script'e erişim engellenir.

### Değiştirilen

- `Code.gs`'te `list` eylemi dahil tüm veri eylemleri için oturum (Firebase token) zorunlu;
  yalnızca `ping` kimliksiz kalır. Yazma eylemlerinde paylaşılan secret ikinci savunma
  hattı olarak korunur.

## [0.0.47] - 2026-12-04

### Düzeltilen

- **Liste modüllerinde Enter ile arama**: Sözleşmeler, HİKTB, Tutanak ve Hakediş listelerinde
  arama alanında Enter'a basıldığında form tarayıcıya gönderilip sayfa yeniden yükleniyor
  (`?q=...` adresine dönüyor), filtre uygulanmıyordu. Form gönderimi artık engelleniyor ve
  "Ara" düğmesiyle aynı filtre uygulanıyor.

## [0.0.46] - 2026-12-04

### Eklenen

- **Anasayfada asıl modül kartları**: Sözleşmeler, Hizmet İşleri Kabul Teklif Belgeleri
  (HİKTB), Hizmet İşleri Kabul Tutanakları ve Hakediş Raporları için ayrı liste modülleri
  eklendi ve anasayfa "Ana Modüller" kartına eklendi. Her liste tüm kayıtları veritabanından
  okur, satırın üzerinde arama alanı vardır; "Ara" düğmesine basılınca tüm sütunlarda filtre
  uygulanır, her satırda ilgili modülü açan "Aç" / "Belge Aç" düğmesi bulunur.
  Yeni yollar: `/modules/sozlesmeler`, `/modules/hiktb-liste`, `/modules/tutanak-liste`,
  `/modules/hakedis-liste` (herkese açık; ortak `generic-liste` şablonu kullanılır).
- **Kullanıcı Yönetimi arama alanı**: ayarlardaki kullanıcı tablosunda e-posta, ad soyad,
  kurum ve role göre anlık filtreleme; tablonun altında kaç kullanıcının listelendiğini
  gösteren not eklendi.
- **Site yöneticisi kullanıcı eklerken kurum seçebilir**: yeni kullanıcı ilk kuruma değil,
  seçilen kuruma atanır (kurum admini için davranış değişmedi — kendi kurumuna atar).

### Düzeltilen

- Kullanıcı tablosunun boş durum satırındaki hatalı sütun sayısı (`colspan`) yönetici/
  normal kullanıcı görünümüne göre düzeltildi.

### Kaldırılan

- Firestore'daki eski `kullanıcılar` ve `sistem` koleksiyonları silindi; veritabanında
  yalnızca `users` ve `organizations` kaldı.

## [0.0.45] - 2026-12-04

### Değiştirilen

- **Firestore'da tek kullanıcı koleksiyonu**: uygulama artık yalnızca `users/{uid}`
  koleksiyonunu kullanır; eski `kullanıcılar`, `sistem` ve `kurum` koleksiyonlarına referans
  kalmadı (bunlar koddan hiçbir yerde okunmuyor/yazılmıyor). README'deki eski koleksiyon
  anlatımları `users` / `organizations` şemasına göre güncellendi.

## [0.0.44] - 2026-12-04

### Değiştirilen

- **Modül kayıtları kurum bazlı paylaşıldı**: Dosya, Sözleşme, HİKTB, Tutanak ve Hakediş
  kayıtları artık yalnızca kaydı yazan kullanıcıya değil, kurumun tamamına görünür. Site
  yöneticisi **tüm kullanıcıların tüm kayıtlarını** görür; kurum yöneticisi ve normal kullanıcı
  kendi kurumunun kayıtlarını görür (kurumu olmayan kullanıcı yalnızca kendi kayıtlarını).
- **Yazma koruması rol bazlı**: site yöneticisi tabloyu tümüyle yeniden yazabilir; kurum
  yöneticisinin yazması yalnızca kendi kurumunun satırlarını değiştirir; normal kullanıcının
  yazması yalnızca kendi satırlarını değiştirir — diğer kurumların/kullanıcıların satırları
  korunur.
- **Sahipsiz eski kayıtlar ilk yazıda sahiplenilir**: `KULLANICI ID` sütunu boş olan satırlar,
  ilk veri yazan kullanıcının (ve kurumunun) kaydı olarak işaretlenir; böylece eski kayıtlar
  bir daha kaybolmaz.

## [0.0.43] - 2026-12-03

### Değiştirilen

- **Firestore tamamen İngilizce**: koleksiyonlar `users` ve `organizations`; alanlar
  `organizationId`, `role` (`siteAdmin` / `orgAdmin` / `user`), kurum alanları `name`, `taxNo`,
  `address`, `city`, `district`, `phone`, `email`, `authorizedPerson`, `adminUid`. Geçici
  koleksiyonlar (`kullanıcılar`, `kurumlar`, `kurum`) silindi; veriler yeni şemaya taşındı.
  Firestore kuralları ASCII yollarla yeniden yazıldı (Türkçe kaçış gereği kalmadı).

## [0.0.42] - 2026-12-03

### Değiştirilen

- **Kurum/rol modeli kuruldu**: kurum artık kullanıcı bazlı değil **kurum bazlı**. Kullanıcı
  belgelerine `kurumId` ve `rol` (`siteAdmin` / `kurumAdmin` / `kullanici`) alanları eklendi;
  kurum bilgileri `kurumlar/{kurumId}` koleksiyonunda tutulur (kurum adı, vergi no, adres,
  iletişim, `adminUid`). Kurum oluşturma ve kullanıcı-kurum ataması site yöneticisine açıktır.
- **Kullanıcı Yönetimi rol bazlı**: site admini tüm kullanıcı ve kurumları görür (kurum
  oluşturma, kurum yöneticisi atama, rol/kurum değiştirme); kurum admini yalnızca kendi
  kurumunun kullanıcılarını görür ve **kullanıcı ekleyebilir** (`AuthService.kullaniciOlustur`
  ikincil uygulama örneğiyle hesap açar, kullanıcıyı kuruma atar); normal kullanıcı kendi
  kurumunu ve kullanıcılarını salt okunur görür.
- **`driveLink` alanı kaldırıldı** ve yanlışlıkla oluşan `kullanicilar` (ASCII) koleksiyonu
  Firestore'dan silindi.
- **Firestore kuralları**: kullanıcı belgelerinde rol/kurum alanlarını kullanıcının kendi
  kendine değiştirmesi engellendi; site admin tüm kullanıcıları düzenler, kurum admini kendi
  kurumuna kullanıcı atar; `kurumlar` yazma hakkı site adminde/kendi kurumunun admininde.

## [0.0.41] - 2026-12-03

### Eklenen

- **Paylaşılan veritabanında kullanıcı ayrımı**: tüm modül kayıtlarına `KULLANICI ID` ve
  `KURUM ID` kolonları eklendi. `list` artık `kullaniciId` parametresiyle yalnızca o kullanıcının
  satırlarını döner (sunucu tarafında filtreleme; başka kullanıcıların verisi istemciye hiç
  çıkmaz), `yaz` yalnızca o kullanıcının satırlarını değiştirip diğerlerini korur (paylaşılan
  tabloyu tamamen silme riski yok). Yazma işlemleri için `UserProfileService.getKurumId()` ile
  kullanıcıya ait kurum kimliği üretilip Firestore'a yazılır.
- `AppsScriptDbService.kimlikHazir()` geçidi: modüller yalnızca kimlik yüklendiğinde veritabanına
  yazar/okur; misafir kullanımda kayıtlar cihazda kalır. `kimlikle` eylemi paylaşılan eski
  kayıtları oturum açan kullanıcıya atar (KULLANICI ID / KURUM ID doldurma).

## [0.0.40] - 2026-12-03

### Düzeltilen

- **Apps Script yazma isteklerindeki CORS hatası düzeltildi**: veritabanına yazan POST çağrıları
  `Content-Type: application/json` gönderdiği için tarayıcı CORS ön uçuşu (OPTIONS) başlatıyor,
  Apps Script web app ise OPTIONS'i yanıtlamadığından istek "NetworkError" ile düşüyordu.
  Gövde artık saf JSON metni olarak `text/plain;charset=utf-8` ile gönderiliyor (ön uçuş
  tetiklenmez); sunucu tarafında `JSON.parse(e.postData.contents)` değişmedi.

## [0.0.39] - 2026-12-03

### Değiştirilen

- **Google Drive entegrasyonu kaldırıldı ve beş modül Apps Script veritabanına taşındı**:
  Dosya, Sözleşme, HİKTB, Tutanak ve Hakediş modüllerinin kayıtları artık Google Drive
  sayfaları yerine Apps Script web app ile erişilen Google Sheets veritabanında tutuluyor.
  `AppsScriptDbService` modüllerin kullandığı `loadSheetRows()` / `writeSheet()` (tam yeniden
  yazma) arayüzünü sağlıyor; otomatik yükleme ve aynalama `configured` durumuna bağlandı.
  Hizmet metotları `loadFromDb()` / `mirrorToDb()` olarak yeniden adlandırıldı.
- **Servis tarafına `yaz` eylemi eklendi** (`Code.gs`): başlık satırı + satırlarla tabloyu
  baştan yazan tam yeniden yazma eylemi (secret korumalı); `kopyala` yanıtı artık gerçek hedef
  sayfa adını döndürüyor.
- **Kaldırılanlar**: `google-drive.service.ts` (+ spec), GIS script etiketi, girişte otomatik
  Drive bağlantısı, profil sayfasındaki "Bağlı hesaplar" paneli, `tahakkuk.driveLink` çıkış
  istisnası, `VITE_GOOGLE_CLIENT_ID` ortam değişkeni, Drive düğmeleri ve metinleri (profil,
  hukuki sayfalar ve modül açıklamaları dahil).

## [0.0.38] - 2026-12-03

### Eklenen

- **Apps Script veritabanı katmanı** (`src/app/core/apps-script-db.service.ts`): Google Sheets
  üzerinde çalışan,Apps Script web app (`/exec`) ile konuşan isteğe bağlı veri servisi.
  `ping`, `list`, `ekle`, `guncelle`, `sil`, `sayfalar` ve `kopyala` (kaynak e-tablodan tüm
  sayfaları `hedefAdlar` ile ad haritalayarak kopyalama) eylemleri; okumalar GET, yazmalar saf
  JSON gövdeyle POST. Apps Script hata sayfalarını (HTTP 200 + HTML) okunabilir `ok: false`
  yanıtlarına çevirir; tüm istek ve hatalar `ErrorLogger` ile kaydedilir. Yapılandırma
  `.env` içindeki `VITE_APPS_SCRIPT_URL` / `VITE_APPS_SCRIPT_SECRET` anahtarlarından okunur
  (`APPS_SCRIPT_DB_CONFIG` injection token'ı; testlerde stub'lanır). Servisin konuştuğu Apps
  Script kaynağı repo kökündeki `Code.gs` dosyasında tutulur (git-ignored).

## [0.0.37] - 2026-12-03

### Eklenen

- **Ayarlar modülü** (`/modules/ayarlar`): giriş yapmış kullanıcılara açık yeni modül; üst menü
  ve mobil menüde **Ayarlar** bağlantısıyla açılır (misafirler `/login?returnUrl=...` adresine
  yönlendirilir). İki alt modülden oluşur:
  - **Kullanıcı Yönetimi** (`/modules/ayarlar/kullanici-yonetimi`, varsayılan sekme):
    Firestore `kullanıcılar` koleksiyonundan okunan **salt okunur** kullanıcı listesi —
    e-posta, ad soyad, giriş yöntemi (E-posta/Google), son giriş tarihi ve Google Drive
    bağlantı durumu görünür. Firestore kuralında oturum açmış kullanıcılar için koleksiyon
    okumasına (`list`) izin verilir.
  - **Kurum Bilgileri** (`/modules/ayarlar/kurum-bilgileri`): kurum adı (zorunlu), vergi no
    (10-11 hane, opsiyonel), e-posta, adres, il, ilçe, telefon ve yetkili kişi alanları;
    veriler kullanıcıya ait Firestore `kurum/{uid}` belgesinde tutulur, kaydetme ve açılışta
    otomatik yükleme yapılır.

## [0.0.36] - 2026-12-02

### Eklenen

- **Hakediş raporu modülü** (`/modules/hakedis/:recordNumber/:contractId/:belgeId/:tutanakId`):
  bir kabul tutanağına bağlı hakediş raporu düzenlemek için; erişim Tutanak modülü
  listesindeki **"Hakediş Aç"** düğmesiyledir. Rapor, standart KİK hakediş düzenini izler:
  sözleşme/bilgi alanları tutanağa bağlı gelir (işin adı, yüklenici, sözleşme tarihi/bedeli,
  iş bitirme tarihi, hakediş dönemi); hesap tablosunda bu hakediş bedeli (KDV hariç), önceki
  hakedişler toplamı, kümülatif iş bedeli, KDV (oranı ve tutarı), KDV dahil bedel,
  stopaj (oranı ve tutarı), bind 5 (0,948%) damga vergisi, avans mahsubu ve **ödenecek net
  tutar**; tutarlar `555.555,00` biçiminde, `₺` yok. Kayıtlar Drive'daki
  **hakediş raporları** tablosuna başlık satırıyla baştan yazılır, modül açılışında otomatik
  yüklenir; `HKD-000001` kimlikler. **"Yazdır"** yalnızca açık raporu A4 dikey tek sayfa
  yazdırır (siyah metin/çizgi, hesap satırları ve imza blokları bölünmez), bol olan önceki
  hakediş toplamı yeni raporda otomatik önerilir.

## [0.0.35] - 2026-12-02

### Değiştirilen

- **Ctrl+F5 sonrası açılan Google yetkilendirme penceresi kaldırıldı**: giriş sonrası
  `connectAfterSignIn()` bağlantı kaydı varsa artık yalnızca sessiz token yenileme
  (`prompt: 'none'`) dener; sessiz yenileme olmazsa (Google oturumu yok/izin kaldırılmış)
  onay penceresi açılmaz — kullanıcı modüllerdeki **"Google Drive'a bağlan"** düğmesiyle
  bağlantıyı kendi isteğiyle kurar. Etkileşimli onay penceresi yalnızca ilk bağlantıda
  (bağlantı kaydı yoksa) açılır. Firebase oturumu zaten tarayıcıda kalıcı olduğundan
  sayfa yenilemede tekrar giriş istenmez.

## [0.0.34] - 2026-12-02

### Eklenen

- **Hizmet İşleri Kabul Tutanağı modülü** (`/modules/tutanak/:recordNumber/:contractId/:belgeId`,
  `hiktb-contractGuard` ile korumalı, herkese açık): kabul teklif belgesine bağlı tutanak
  düzenlemek için; `docs/HİZMET İŞLERİ KABUL TUTANAĞI.doc` (Standart Form KİK057.0/H) düzenine
  uygun belge görünümü. Resmî formdaki 9 alanlı etiket/değer tablosu, sözleşme karşı tarafı,
  makam oluru, MUAYENE VE KABUL KOMİSYONU (başkan + 3 üye), ANCAK(1) bloğu, SONUÇ paragrafı,
  nüsha sayısı, tarih ve imza alanları resmî metinle birebir; tutanaklar Drive'daki
  "hizmet işleri kabul tutanakları" tablosuna tam yeniden yazma ile aynalanır, modül açılışında
  otomatik yüklenir. HİKTB listesindeki **"Tutanak Aç"** düğmesi bir belgenin tutanağına gider.
  **"Yazdır"** yalnızca açık tutanağı A4 dikey tek sayfa olarak yazdırır (siyah metin/çizgiler,
  alan satırları ve komisyon/imza blokları sayfa sonunda bölünmez).
- **`.env.example`** şablonuna MariaDB (SkySQL serverless) bağlantı anahtarları eklendi:
  `MARIADB_HOST`, `MARIADB_PORT`, `MARIADB_USER`, `MARIADB_PASSWORD`, `MARIADB_CA_CHAIN`
  (değerler yalnızca yereldeki `.env` dosyasında tutulur, depoya işlenmez).

## [0.0.31] - 2026-11-27

### Eklenen

- **Firestore kullanıcı profilleri**: her girişte (e-posta/şifre, Google veya oturum geri
  yükleme) kullanıcı `kullanıcılar/{uid}` belgesine kaydedilir; e-posta, görünen ad, giriş
  sağlayıcıları ve son giriş zamanı güncellenir, ilk oluşturma zamanı korunur. Profildeki ad
  değişikliği de Firestore'a işlenir. Firestore hataları girişi engellemez, konsola kaydedilir.
- **Drive bağlantısı artık cihazlar arası**: bağlantı metadata'sı (e-posta, klasör kimliği,
  bağlantı tarihi; token değil) kullanıcı belgesindeki `driveLink` alanına yazılır. Yeni
  cihazda giriş yapıldığında kayıt Firestore'dan okunur ve izin sessizce yenilenir; eski
  `localStorage` kaydı Firestore'a taşınır. **Bağlantıyı kaldır** hem yerel kaydı hem Firestore
  alanını siler. Erişim token'ı yalnızca bellekte kalır; Google oturumu/izni olmayan yeni
  tarayıcılarda onay penceresi gerekebilir.
- **Firestore güvenlik kuralları**: `firestore.rules` dosyası eklendi ve `firebase.json` içinde
  tanımlandı; yalnızca giriş yapmış kullanıcı kendi belgesini okuyup yazabilir.

## [0.0.30] - 2026-11-27

### Değiştirilen

- **HİKTB "Belge göster" artık pencerede açılıyor**: belge listesindeki "Belge göster" düğmesi
  belgeyi ayrı pencerede, `docs/HİZMET İŞLERİ KABUL TEKLİF BELGESİ.doc` (Standart Form
  KİK056.0/H) düzenine uygun gösterir — kutu içinde numaralı (1)-(9) alanlar, formdaki bildirim
  cümlesi (boş alanlar noktalı çizgiyle), "Gereğinin yapılmasını arz ederim/ederiz.", tarih
  satırı, görevli/imza bölümü, (1) dipnotu ve "Standart Form KİK056.0/H" alt bilgisi.
  **"Yazdır"** düğmesi de bu pencerenin içine taşındı ve yalnızca açık belgeyi yazdırır (üst
  menü, kenar çubuk, alt bilgi ve sayfanın geri kalanı yazdırmaya dahil edilmez). Düzenle/Sil
  düğmeleri "Yeni belge" ile aynı çubukta kalmaya devam eder.

## [0.0.29] - 2026-11-27

### Eklenen

- **HİKTB modülünde belge görüntüleme ve yazdırma**: belge listesindeki her satırda
  **"Belge göster"** düğmesi bulunur; belge açıldığında KİK056.0/H formundaki tüm alanların
  (DOSYA ID, SÖZLEŞME ID, işin adı, yüklenici, sözleşme tarihi/bedeli, işin süresi, bitirilme
  tarihleri, süre uzatımları, ön inceleme tarihi, dilekçe tarihi, talimat veren, günün tarihi,
  görevli bilgileri ve unvanları) yer aldığı belge görünümü gösterilir. **"Yazdır"** düğmesi
  yalnızca açık belgeyi yazdırır; üst menü, kenar çubuk, alt bilgi ve sayfanın geri kalanı
  yazdırmaya dahil edilmez.
- **HİKTB belge düzenleme**: açık belge, form alanlarıyla düzenlenip kaydedilebilir; güncelleme
  Drive'daki "hizmet işleri kabul teklif belgeleri" tablosuna baştan yazılır.

### Değiştirilen

- **HİKTB modülünde işlem düğmeleri**: **Düzenle** ve **Sil** düğmeleri tablo satırından
  çıkarılıp **"Yeni belge"** düğmesinin bulunduğu düğme çubuğuna taşındı; bu düğmeler (ve
  **Yazdır**) "Belge göster" ile açılan belge üzerinde çalışır, açık belge yoksa devre
  dışıdır. Listede açık olan satır vurgulanır ve yeni belge eklendikten sonra belge görünümü
  kendiliğinden açılır.

## [0.0.28] - 2026-11-26

### Eklenen

- **Hizmet İşleri Kabul Teklif Belgesi (HİKTB) modülü** (`/modules/hiktb/:recordNumber/:contractId`):
  Türü **hizmet** olan dosya kayıtlarının sözleşme listesinde **"Belge Aç"** düğmesi görünür;
  modül yalnızca ilgili sözleşmenin kaydından açılır ve o sözleşmeye bağlıdır (adres ile
  koruma guard'ı üzerinden doğrulanır). Belge, `docs/HİZMET İŞLERİ KABUL TEKLİF BELGESİ.doc`
  (KİK056.0/H) formundaki verileri içerir: işin adı, yüklenici, sözleşme tarihi/bedeli, işin
  süresi, sözleşme bitiş tarihi, süre uzatmaları, uzatımlı bitiş tarihi, işin bitirildiği tarih,
  ön inceleme tarihi, talep tarihi, talimat veren, günün tarihi, görevli bilgileri ve unvanları.
  Belgeler `HİKTB-000001` biçiminde benzersiz kimlik alır ve Drive'daki
  **"hizmet işleri kabul teklif belgeleri"** tablosuna (başlık satırıyla) yazılır; modül
  açıldığında tablodaki mevcut belgeler otomatik yüklenir. Listede belge başına silme onayı vardır.
- **Yükleme göstergesi**: Dosya Modülü, Sözleşme Modülü ve HİKTB modülünde Drive kayıtları
  yüklenene kadar listenin olduğu yerde hareketli "Yükleniyor…" göstergesi görünür.

### Değiştirilen

- **Tutar biçimi `555.555,00` (₺ yok)**: Rakam girilen tüm inputlar (damga vergisi modülündeki
  üç alan ve sözleşme tutarı) artık boş açılır, `555.555,00` placeholder'ı gösterir ve Türkçe
  tutar yazımı doğrulanır; tüm tutar gösterimleri (sonuç paneli, sözleşme listesi, Drive
  tabloları) binlik ayraçlı, iki ondalıklı ve **₺ simgesiz** biçimdedir. Hatalı yazımda alanın
  altında sabit yükseklikte hata satırı göründüğünden sayfa kaymaz.
- **Tarih biçimi `31.12.2026`**: Tüm tarih görüntülemeleri (dosya listesi ve panel, sözleşme
  listesi ve panel, HİKTB belgeleri) `gg.aa.yyyy` biçimindedir; kayıt/giriş alanları YYYY-AA-GG
  olarak çalışmaya devam eder.

## [0.0.27] - 2026-11-25

### Eklenen

- **Sabit bilgi/uyarı alanı**: Dosya Modülü ve Sözleşme Modülü'nde mesaj alanı artık her zaman
  görünür; mesaj yokken soluk "Bilgi mesajı burada görünür." yer tutucusu gösterilir, başarı
  veya hata mesajı geldiğinde aynı alan yerinde güncellenir (düzen kayması olmaz).

### Değiştirilen

- **Benzersiz kimlik biçimi `DOS-000001`**: Dosya kayıtlarının benzersiz kimliği `REC-000001`
  yerine `DOS-000001` biçiminde üretilir; tablolardaki ve listelerdeki sütun başlığı
  **"Sıra No"** yerine **"DOSYA ID"** oldu (Dosya Modülü listesi, sözleşme modülü paneli ve
  Drive'daki "dosyalar"/"sözleşmeler" tablolarının ikinci sütunu). Eski `REC-` kimlikli
  kayıtlar okunmaya ve tekilleştirmeye devam eder; tabloya bir sonraki yazımda yeni kimlikler
  olduğu gibi korunur.

## [0.0.26] - 2026-11-25

### Eklenen

- **Sözleşme Modülü** (`/modules/sozlesme/:recordNumber`): Dosya Modülü listesindeki her
  kayıtta **"Sözleşme Aç"** düğmesi; kayda bağlı sözleşmelerin (firma adı, vergi no, sözleşme
  tutarı, sözleşme tarihi) yönetildiği yeni herkese açık modül. Sözleşmeler `SOZ-000001`
  biçiminde benzersiz kimlik alır, kaydın Sıra No'suyla ilişkilendirilir ve Drive'daki
  **"sözleşmeler"** tablosuna (başlık satırıyla) otomatik yazılır; modül açıldığında tablodaki
  mevcut sözleşmeler otomatik yüklenir. Anasayfada Dosya Modülü kartının altında tanıtım
  metni yer alır.
- **Google Drive otomatik bağlantı**: Kullanıcı giriş yaptığında Drive bağlantısı kendiliğinden
  kurulur — daha önce izin verilmişse pencere açılmadan (sessiz yenileme), ilk kezse tek
  seferlik onay penceresiyle. Profil sayfasındaki bağlan düğmesi de çalışmaya devam eder.

### Değiştirilen

- **Drive senkronizasyonu otomatikleşti**: Dosya Modülü'ndeki **"Drive'a Kaydet"** ve
  **"Drive'dan Yükle"** düğmeleri kaldırıldı. Kayıtlar eklendiğinde/düzenlendiğinde/silindiğinde
  "dosyalar" tablosu **baştan yazılarak** güncellenir (ekleme yerine tüm tablonun yeniden
  yazımı, böylece silinen kayıtlar tabloda geride kalmaz); bağlantı kurulduğunda tablo
  içeriği otomatik yüklenir. "Google Drive'a bağlan" düğmesi yalnızca oturum izni
  tazelenemediğinde görünür.

## [0.0.25] - 2026-11-24

### Eklenen

- **Benzersiz Sıra No**: Her kayıt `REC-000001` biçiminde kalıcı ve benzersiz bir numara alır;
  hem uygulama listesinde hem de Drive'daki "dosyalar" tablosunda **Sıra No** sütunu olarak
  gösterilir. Listeler ve tablo okuması bu numaraya göre artan sıralanır.
- "dosyalar" tablosu artık başlık satırıyla yazılır; okumada başlık satırı otomatik atlanır.

### Değiştirilen

- **Eksik veri sorunu giderildi**: Önceki sürümde "test" ve "TEST" gibi ad/tarih/tür değeri
  aynı olan satırlar tekilleştirmede karışıp atlanıyordu; tekilleştirme artık benzersiz
  Sıra No üzerinden yapılır. Başlıksız eski satırlar (Sıra No sütunu olmadan) da okunur;
  numarasız yerel kayıt, numaralı Drive satırıyla eşleştiğinde numara geriye dönük doldurulur.

## [0.0.24] - 2026-11-24

### Değiştirilen

- **Google Drive bağlantısı oturum boyunca korunur**: Çıkış yapıldığında (veya oturum düştüğünde)
  `tahakkuk.driveLink` kaydı artık tarayıcıdan silinmez; yalnızca bellek içi erişim token'ı ve
  bağlantı durumu sıfırlanır. Aynı kullanıcı yeniden giriş yaptığında bağlantı otomatik olarak
  geri yüklenir, yeniden "Google Drive'a bağlan" izni istenmez. Kayıt yalnızca "Bağlantıyı kes"
  ile veya farklı bir kullanıcı aynı hesapta bağlantı kurduğunda silinir.
- **Modül geri bağlantıları tamamen kaldırıldı**: Dosya Modülü ve Damga Vergisi Hesaplama
  sayfalarındaki "← Anasayfa'ya dön" bağlantısı kaldırıldı; gezinme anasayfadaki modül
  kartlarıyla yapılır.

### Düzeltilen

- `GoogleDriveService.info` artık düzgün bir readonly signal; oturum düşmesi durumunda yalnızca
  bellek içi durum (token, bilgi, durum) sıfırlanıyor.

## [0.0.23] - 2026-11-24

### Değiştirilen

- **Modül geri bağlantısı sadeleştirildi**: Dosya Modülü ve Damga Vergisi Hesaplama sayfalarındaki
  "← Giriş sayfasına dön" bağlantısı kaldırıldı; her iki modülde de tek bağlantı
  ("← Anasayfa'ya dön") gösteriliyor.

## [0.0.22] - 2026-11-24

### Eklenen

- **Merkezi hata günlüğü** (`src/app/core/error-logger.ts`): tüm hatalar tek biçimde konsola
  yazılır — `[Tahakkuk] [HATA]/[UYARI] <bağlam> | <zaman damgası> | <hata adı>: <mesaj>`; hata
  nesnesi (yığın iziyle) ve varsa Firebase hata kodu/ek ayrıntılar ayrı argüman olarak kaydedilir.
- **Global hata dinleyicileri** (`src/app/core/global-error-listeners.ts`): `window.onerror`
  (çalışma zamanı hataları ve yüklenemeyen kaynaklar) ile `unhandledrejection` (yakalanmamış
  Promise reddi) dinleyicileri `main.ts` içinde bootstrap öncesinde kurulur; böylece Angular'ın
  hata denetimine girmeyen hatalar da kaydedilir.
- **Yönlendirme hatası kaydı**: `app.config.ts` → `withNavigationErrorHandler(...)` ile sayfa
  yönlendirme hataları da konsola yazılır.
- **Hata denetimi testleri**: `error-logger.spec.ts`, `error-handler.spec.ts` ve
  `global-error-listeners.spec.ts` (9 test).

### Değiştirilen

- **Tüm hata yakalama blokları tek noktadan yazıyor**: Giriş/kayıt, Google giriş, profil
  güncelleme, Drive bağlantısı, sessiz token yenileme, GIS script yükleme, Drive'dan yükleme,
  Drive'a kaydetme, tarayıcı deposu ve kayıt saklama bloklarındaki doğrudan `console.*` çağrıları
  `ErrorLogger` servisine taşındı. Daha önce sessizce yutulan hatalar (kayıt okuma, bozuk
  bağlantı bilgisi, depolama erişimi, okunamayan Drive yanıt gövdesi) de kaydediliyor.
- **Global hata yakalayıcı** (`src/app/core/error-handler.ts`) artık `ErrorHandler` provider'ı
  olarak bağlıdır ve yakalanmamış hataları merkezi günlüğe yazar.

## [0.0.21] - 2026-11-24

### Düzeltilen

- **Dosya Modülü otomatik yükleme**: Dosya Modülü açıldığında Drive'daki "dosyalar" tablosuna
  kaydedilen kayıtlar listelenmiyordu. Otomatik yükleme, bellekteki erişim token'ına
  (`hasSessionToken`) koşullu olduğu için sayfa yenilemesinden sonra (token bellek içinde
  tutulduğu için kayboluyordu) hiç çalışmıyordu. Artık modül açılışında Drive bağlantı kaydı
  geri yüklendiğinde (restore) satırlar otomatik okunur.
- **Sessiz token yenileme**: `GoogleDriveService` sayfa yenilemesi sonrası token olmadan da
  daha önce verilen izinle sessizce yeni token alıyor (`prompt: 'none`, 15 sn zaman aşımı);
  "dosyalar" tablosu okuma bu sessiz token ile yapılıyor. Sessiz yenileme olmazsa kullanıcıya
  Türkçe bir hata gösteriliyor ve `Google Drive'a bağlan` düğmesi (oturumu tazelemek için)
  görünür kalıyor.
- **Bağlantı kurulan akış**: `Drive'dan Yükle` düğmesi bağlantı kurduğunda satırlar tekrar
  okunuyor (çift yüklenme engellendi).

## [0.0.20] - 2026-11-13

### Düzeltilen

- **Drive'dan yükleme**: Dosya Modülü'ne `Drive'dan Yükle` (veya bağlantı sonrası otomatik
  yükleme) tablo verilerini okurken `values/A1` aralığı istiyordu. A1 notasyonunda bu yalnızca
  A1 hücresini (başlık hücresini) döndürdüğü için kayıtlar listelenmiyordu; okuma
  `values/A1` yerine açık uçlu `values/A:ZZ` aralığına çevrildi ve başlık satırı çağıran
  tarafa bildirilen başlık listesiyle karşılaştırılarak atlanıyor.
- **Drive'a kaydetme**: satır ekleme isteğindeki `valueInputOption=USER_ENTERED` yerine
  `RAW` kullanılıyor. Böylece alım tarihi gibi değerler Sheets'te ayrıştırılıp yerel biçime
  (örn. `1/15/2026`) dönüşmüyor; yazılan biçim birebir korunarak geri okunuyor.
- **Tarih biçimi**: `RAW`'a geçmeden önce yazılmış eski satırların tarihleri okunurken
  tablonun yerel biçiminden (`15.01.2026`, `1/15/2026`) `YYYY-AA-GG` biçimine çevriliyor.
  Gün/ay sırası belirsiz olan değerler (örn. `05/06/2026`) olduğu gibi bırakılır.

## [0.0.19] - 2026-11-12

### Değiştirilen

- **Anasayfa**: `dashboard` → `anasayfa` oldu. `/` yönlendirmesi, menü bağlantıları, modül
  geri dönüş linkleri ve giriş sonrası varsayılan hedef `anasayfa` olacak şekilde
  güncellendi; sayfa başlığı ve SEO bilgisi "Anasayfa | Tahakkuk".
- **Modül kategorileri**: anasayfada artık iki ayrı kart var — **Ana Modüller** (Dosya Modülü)
  ve **Yardımcı Modüller** (Damga Vergisi Hesaplama). Dosya modülü ana modül, damga vergisi
  hesaplama yardımcı modül olarak gruplandırıldı.

## [0.0.18] - 2026-11-12

### Eklenen

- **30 dakikalık oturum zaman aşımı**: `IdleTimeoutService` — kullanıcı giriş yaptığında
  fare/klavye/dokunma etkileşimlerini izler, 30 dakika işlem yapılmazsa oturumu kapatır ve
  `/login?reason=idle` adresine yönlendirir; giriş ekranında bunu açıklayan bir not görünür.

### Değiştirilen

- **Google Drive bağlantısı oturum boyunca açık kalıyor**: bağlantı bilgisi (hesap e-postası,
  klasör kimliği/tarihi — token değil) artık `localStorage` üzerinde tutuluyor; sayfa
  yenilemede ve yeni sekmede bağlantı korunur. Çıkışta (elle veya otomatik) `tahakkuk.*`
  anahtarları silindiği için bağlantı kapanır. Erişim token'ı yalnızca bellekte tutulur.

### Düzeltilen

- **Drive "dosyalar" tablosuna yazma hatası**: Sheets API'nin projede kapalı olmasından kaynaklı
  403 (`has not been used ... or it is disabled`) artık ayrı hata kodu ve çözüm adımlı Türkçe
  mesaj üretiyor; Hizmet Sheets API projede etkinleştirildi.

## [0.0.17] - 2026-11-12

### Eklenen

- **Dosya Modülü (`/modules/dosya`)**: iş kayıtları listesi, basit menü (`Yeni kayıt`,
  `Düzenle`, `Sil`, `Drive'a Kaydet`) ve popup akışları (düzenle/sil için kayıt seçim penceresi).
- **JSON doğrulama şeması**: `src/app/features/modules/documents/document.schema.json`
  (işin adı, türü, usulü, ihale/doğrudan temin usul detayları, alım tarihi, açıklama); form
  doğrulaması bu şemadan türetilen kurallarla yapılır ve hatalar Türkçe gösterilir.
- **Drive'a Kaydet**: `tahakkuk.web.app` klasörü içindeki **dosyalar** tablosuna (Google Sheets)
  kayıtlar eklenir; tablo yoksa oluşturulur ve başlık satırı yazılır, varsa satırlar eklenir.
  Kaydedilen kayıtlar listede "Kaydedildi" olarak işaretlenir.

### Değiştirilen

- **Damga vergisi modülü URL'si** `/modules/stamp-tax` → `/modules/damga-vergisi-modulu`
  olarak değiştirildi (rota, dashboard kartı, canonical/SEO adresi ve giriş yönlendirmesi
  güncellendi).

### Düzeltilen

- Drive klasörü/liste sorgusu hata verirse (oturum düşmesi, ağ hatası) artık körü körüne yeni
  klasör/sheet oluşturulmuyor; `FOLDER_LOOKUP_ERROR` ile işlem güvenli şekilde durduruluyor.
- `GoogleDriveService` erişim token'ını yalnızca bellekte saklıyor; çıkışta temizleniyor.

## [0.0.16] - 2026-11-12

### Düzeltilen

- **Çıkışta tarayıcı verileri temizleniyor**: `AuthService.logout()` artık Firebase çıkışının
  ardından uygulamaya ait tarayıcı kayıtlarını (`tahakkuk.` ile başlayan
  `sessionStorage`/`localStorage` anahtarları — Drive bağlantı bilgisi dahil) siliyor.
  `GoogleDriveService` ayrıca oturum kapandığında (çıkış veya oturum düşmesi) bağlantı durumu
  sinyallerini de sıfırlıyor; yeni kullanıcı aynı sekmede giriş yaptığında eski Drive bağlantısı
  görünmüyor.

## [0.0.15] - 2026-11-12

### Eklenen

- **Gizlilik Politikası (`/policy`) ve Kullanım Koşulları (`/terms`) sayfaları**: misafirler dahil
  herkese açık, shell şablonu içinde açılan iki hukuki sayfa; her ikisi de Türkçe başlığa ve
  `SeoService.setPage()` çağrısına sahip. OAuth consent screen doğrulamasında istenen herkese
  açık adresler artık `https://tahakkuk.web.app/policy` ve `https://tahakkuk.web.app/terms`
  olarak uygulama içinde yayınlanıyor.

## [0.0.32] - 2026-12-01

### Değiştirilen

- **HİKTB belgesi artık resmî KİK056.0/H formunun birebir düzeninde yazdırılıyor**: "Belge
  göster" penceresindeki alan etiketlerinden resmî belgede bulunmayan `(1)-(9)` numaralandırma
  kaldırıldı; alanlar belgedeki adlarıyla ve sırasıyla (`İşin adı:` … `İşin bitirildiği tarih:`)
  gösteriliyor. Başlık `HİZMET İŞLERİ KABUL TEKLİF BELGESİ(1)` olarak basılıyor — `(1)` üst
  simge ve yalnızca dipnot göstergesi. İmza bölümü resmî metne çevrildi ("Görevli veya
  görevlilerin;" başlığı, `Adı Soyadı ve İmzaları :` ve `Görev ünvanları :` etiketleri değerler
  alt satırda), tarih satırı `Tarih :` biçimine çekildi, Belge/Dosya/Sözleşme numaraları tek
  satırda `Belge No — Dosya No — Sözleşme No` olarak veriliyor.

### Eklenen

- **Yazdırma için A4 rapor stilleri** (`src/styles.css`): `@page { size: A4 portrait; margin:
  18mm 16mm }`, yazdırmada siyah metin ve çizgiler, 12 pt gövde / 13 pt başlık / 9 pt dipnot ve
  alt bilgi, alan kutusu ile imza bölümünde `break-inside: avoid` — belge tek sayfada, resmî
  form görünümünde çıkar.

## [0.0.33] - 2026-12-01

### Değiştirilen

- **HİKTB yazdırma çıktısı resmî forma sadakatle güncellendi**: alan kutusu `dl` yerine resmî
  belgedeki gibi iki sütunlu `table.belge-doc__fields` etiket/değer tablosuna dönüştü — etiket
  solda, değer etiketin hizasında (sağa yaslı değerler kaldırıldı). Yazdırmada `break-inside:
  avoid` artık tüm kutuya değil satır bazında uygulanır, böylece uzun alan adlarında belge sayfa
  sonunda düzgün bölünür ve her satır tam çizgili kalır. Boş isteğe bağlı alanlar (ör. süre
  uzatımları) artık uydurma noktalı çizgi yerine resmî form gibi boş bırakılır; noktalı çizgi
  yalnızca bildirim cümlesinde ve `Tarih :` satırında kullanılır.

## [Güncellenmemiş]

### Değiştirilen

- **README** → Google Drive bölümünde OAuth consent screen "Testing" durumunun etkisi
  netleştirildi: listede olmayan hesaplar "Error 403: access_denied" ile reddedilir; Test
  users ekleme ve Production yayınlama adımları ile hata mesajı belgelendi.

## [0.0.14] - 2026-11-12

### Düzeltilen

- **Google Drive bağlantısı "GIS scripti yüklenemedi" hatasını kaldırdı**: servis GIS API'sını
  yanlış yoldan (`window.google.oauth2`) arıyordu; `accounts.google.com/gsi/client` scripti API'yi
  `window.google.accounts.oauth2` olarak yayınladığı için script doğru şekilde yüklenmesine rağmen
  her seferinde 20 sn zaman aşımına uğranıyordu (toplam 2 deneme). Kontrol ve token istemcisi
  oluşturma artık `window.google.accounts.oauth2` üzerinden yapılıyor.

## [0.0.13] - 2026-11-12

### Eklenen

- **Login ekranına Google ile giriş**: "Giriş yap" modunda formun altında "Google ile giriş yap"
  düğmesi (hesap oluşturma modunda görünmez). Giriş Firebase'in kendi OAuth akışıyla
  (`signInWithPopup`) yapılır; bu akış Cloud Console origins veya `VITE_GOOGLE_CLIENT_ID`
  gerektirmez — yalnızca Firebase Console'da Google sağlayıcısının etkin olması yeterlidir.

### Değiştirilen

- Google Drive yetkilendirmesi artık **Firebase e-postasına bağlı değil**: `login_hint` kaldırıldı,
  `ACCOUNT_MISMATCH` kontrolü atıldı. Kullanıcı Google penceresinde serbestçe hesap seçer veya
  yeni bir Google hesabı oluşturur; bağlantı seçilen Google hesabına yapılır (ör.
  `asd@asd.com` ile Firebase'de giriş yapan biri Drive'ına ait herhangi bir Google hesabını
  seçebilir).
- GIS scripti yüklemesi dayanıklı hale getirildi: timeout 15 sn'den 20 sn'ye çıkarıldı ve
  ilk denemede yüklenmeyen script sayfadan sökülüp **2 kez** denenir (zayıf ağda yarıda
  kalan script'in üstüne yazılmaz).

### Düzeltilen

- "GIS scripti yüklenemedi (8 sn...)" hata metni gerçek süreyi (20 sn x 2 deneme) yansıtacak
  şekilde ve tarayıcı Network sekmesini işaret ederek güncellendi.
- `fetchAccount` artık e-posta alınamazsa Firebase e-postasıyla kapatmak yerine
  `USERINFO_ERROR` üretir; bağlı hesap her zaman gerçek Google hesabıdır.
- Google giriş hataları (`popup-blocked`, `popup-closed-by-user`, `unauthorized-domain`,
  `operation-not-allowed`) Türkçe çözüm önerileriyle `auth-errors.ts`'e taşındı.

## [0.0.11] - 2026-11-12

### Eklenen

- Google Drive yetkilendirmesi **Firebase Auth oturumuna bağlı**: Google penceresi, giriş
  yapılan e-posta adresi `login_hint` olarak geçirilerek açılır (doğru hesapla başlar) ve
  token'daki Google hesabı Firebase hesabıyla farklıysa bağlantı `ACCOUNT_MISMATCH` hatası
  ile reddedilir; Drive'a farklı bir hesapla bağlanılamaz.

### Değiştirilen

- Profil sayfasındaki "Bağlı hesaplar" akışı artık Firebase oturumu + Google hesabı
  eşleşmesini doğrular; hata mesajları Türkçedir.

## [0.0.10] - 2026-11-12

### Değiştirilen

- Deploy hedefi Firebase Hosting sitesinden seçildi: `firebase target:apply hosting tahakkuk
  tahakkuk` + `firebase.json` → `hosting.target: "tahakkuk"`. Birincil yayın adresi artık
  **`https://tahakkuk.web.app`** (`tahakkuk-bc03b.web.app` sitesinde aynı proje kalır).
- README ve AGENTS.md deploy bölümü yeni hedefe ve adrese göre güncellendi.

## [0.0.9] - 2026-11-12

### Düzeltilen

- `.firebase/` (CLI deploy cache'i) `.gitignore`'a eklendi ve repodan kaldırıldı; proje
  yapılandırması (`.firebaserc`, `firebase.json`) versiyon kontrolünde kalır, geçici cache
  dosyaları commit edilmez.

## [0.0.8] - 2026-11-12

### Düzeltilen

- `firebase.json` → `hosting.public` değeri `dist` yerine **`dist/tahakkuk/browser`** yapıldı;
  yanlış dizin yüzünden yayında Firebase'in "Welcome to Firebase Hosting / Setup Complete"
  hazır sayfası görünüyordu.
- `.firebaserc` → `default` projesi `tahakkuk-bc03b` olarak düzeltildi.

### Değiştirilen

- README'ye **Dağıtım (Firebase Hosting)** bölümü ve sorun giderme satırları eklendi;
  `tahakkuk-bc03b.web.app` adresi artık dokümante edildi (Authorized domains / JavaScript
  origins hatırlatmasıyla).

## [0.0.7] - 2026-11-12

### Değiştirilen

- Google Identity Services scripti artık `src/index.html` içinde sayfa yüklenirken çalışır
  (`async defer`) ve uygulama içi dinamik yükleme yedeği olarak kalır; butona basıldığında
  script'in hazır olup olmadığına kalmadan yetkilendirme akışı başlar.
- Script yüklenme zaman aşımı 8 sn'den 15 sn'ye çıkarıldı (yavaş/engelli ağlarda erken
  hata yerine makul bekleme).

## [0.0.6] - 2026-11-12

### Düzeltilen

- `GIS_TIMEOUT` (script yüklenemedi) artık orijin/pop-up hatası olarak yanlış gösterilmiyor; ağ/Google
  erişim sorunu olarak doğru mesaj veriliyor. Pencere yanıt vermezse `TOKEN_WAIT_TIMEOUT`, script
  yüklenemezse `GIS_SCRIPT_ERROR` / `GIS_TIMEOUT` kodlarıyla ayrı mesajlar gösteriliyor.
- Google Drive bağlantısı başarısız olduğunda gösterilen hata mesajı artık **hata kodunu ve
  çözüm adımını** içeriyor: orijin/Authorized JavaScript origins uyarısı (yetkilendirme
  zaman aşımı), Google Drive API etkinliği uyarısı (klasör oluşturma hatası).
- Hata mesajları, bağlantı akışının hangi adımında (token / hesap bilgisi / klasör oluşturma)
  takıldığını gösteriyor.
- Yetkilendirme penceresi hiç yanıt vermediğinde (pop-up engellendi, pencere kapatıldı, orijin
  kayıtlı değil) arayüz 45 sn sonra **"Bağlanıyor..."** durumunda asılı kalmaz, hata kodu
  `TOKEN_WAIT_TIMEOUT` ile çözüm adımlarını gösterir.



### Eklenen

- **Google Drive bağlama modülü** (`src/app/core/google-drive.service.ts`): giriş yapmış kullanıcı
  Google hesabıyla yetki verir; `drive.file` kapsamı sayesinde kullanıcının Drive'ında
  `tahakkuk.web.app` adlı klasör otomatik oluşturulur (varsa mevcut klasör bulunur, tekrar
  oluşturulmaz).
- Profil sayfasında **Bağlı hesaplar** paneli: bağlantı durumu (Bağlı değil / Bağlanıyor / Bağlı /
  Hata), bağlı Google hesabı e-postası, klasör adı, klasör kimliği, Drive bağlantısı, bağlantı
  tarihi ve "Bağlantıyı kaldır" eylemi.
- `VITE_GOOGLE_CLIENT_ID` ortam değişkeni (`.env.example` + `scripts/generate-env.mjs` →
  `environment.google.clientId`).

### Değiştirilen

- Footer artık pencerenin en altında: shell flex kolon düzenine geçti, içerik uzadıkça footer aşağı
  doğru itiliyor (`.content { flex: 1 0 auto; }`, `.footer { margin-top: auto; }`).

### Kaldırılan

- Giriş ekranındaki damga vergisi modülü kartı ve ilişkili stiller/importlar; modüle yalnızca
  dashboard üzerinden erişiliyor.



### Kaldırılan

- Dashboard başlığı (karşılama metni, “Giriş yap” bağlantısı ve “Profili görüntüle” bağlantısı).
- Özet kartları (Toplam tahakkuk, Bekleyen ödeme, Bu ay).
- “Son hareketler” paneli (hesap oluşturuldu, oturum başlatıldı, profil güncellendi).

### Değiştirilen

- Dashboard artık yalnızca **Modüller** bölümünden oluşuyor; kullanılmayan kart/panel stilleri ve
  veri alanları kaldırıldı.

## [0.0.3] - 2026-11-11

### Eklenen

- Sürüm bilgisi `package.json` içinden okunarak footer'da gösteriliyor (`src/app/core/app-info.ts`).

### Değiştirilen

- **Profil bağlantısı yalnızca giriş yapmış kullanıcılara gösteriliyor.** Giriş yapmamış kullanıcılar
  üst menüde ve mobil menüde "Profil" bağlantısını görmez; `/profile` rotası `authGuard` ile
  korunmaya devam eder.
- **Footer sadeleştirildi:** yalnızca uygulama adı, telif bilgisi ve sürüm gösteriliyor; Dashboard,
  Profil ve Giriş bağlantıları kaldırıldı.
- Dashboard başlığındaki misafir "Giriş yap" butonu kaldırıldı; giriş bağlantısı artık yalnızca
  üst menüde bulunuyor.

### Düzeltilen

- Giriş yapmamış kullanıcının profil sayfasına erişmesi engellendi (rota koruması + menü
  gizleme).

## [0.0.2] - 2026-11-11

### Eklenen

- Misafirler için dashboard başlangıç sayfası: `/` ve `/dashboard` artık giriş gerektirmiyor,
  misafirler modül kartlarını ve “Giriş yap” butonunu görerek uygulamayı kullanabiliyor.
- Dashboard başlığında misafirler için **“Giriş yap”** butonu (`returnUrl=/dashboard` ile) ve
  giriş yapmış kullanıcılar için “Profili görüntüle” bağlantısı ayrımı.

### Değiştirilen

- `authGuard` yalnızca `/profile` rotasında korumalı; `dashboard` ve `modules/stamp-tax`
  misafirlere açık.

## [0.0.1] - 2026-11-11

### Eklenen

- Uygulama sürümü (`0.0.1`) `package.json` içine eklendi ve `src/app/core/app-info.ts` ile tek
  kaynaktan okunuyor.
- `src/app/layout/footer.component.*`: uygulama adı, telif bilgisi ve güncel sürümü gösteren
  altbilgi; shell içinde her sayfada görünüyor.
- `tsconfig.json` içine `resolveJsonModule` eklendi (`package.json` içe aktarımı için).

### Değiştirilen

- Damga vergisi modülü artık shell'in alt rotası: modül açıldığında **üst menü ve footer görünür**
  (misafirler için de aynı çerçeve; üst menüde “Giriş yap” gösterilir).
- `authGuard` shell rotasından çocuk rotalara taşındı: `dashboard` ve `profile` korumalı,
  `modules/stamp-tax` herkese açık kaldı.
- Damga vergisi modülü üst menüden ve mobil menüden **kaldırıldı**; yalnızca dashboard'daki modül
  kartı ve giriş ekranındaki kart üzerinden açılıyor.
- `tsconfig.json` içindeki `outDir` değeri `./dist/out-tsc` yerine `./out-tsc` yapıldı; app/spec
  config'leri ve `.gitignore` ile tutarlı hale geldi.

### Düzeltilen

- Damga vergisi modülü açıldığında üst menünün görünmemesi sorunu giderildi.

## [0.0.0] - 2026-11-11

### Eklenen

- Dashboard üzerinde **modül kartları** bölümü; masaüstünde her satırda 5 modül gösteren grid
  düzeni (`src/app/features/dashboard/`).
- **Damga Vergisi Hesaplama** modülü (`src/app/features/modules/stamp-tax/`): KDV hariç fatura
  bedeli, KDV bedeli, KDV dahil fatura bedeli, damga vergisi kesintisi (9,48/1000), tevkifat
  kesintisi ve ödenecek tutar hesaplaması.
- `SeoService` (`src/app/core/seo.service.ts`): sayfa başlığı, description, keywords, Open Graph,
  Twitter Card ve canonical bağlantısı yönetimi.
- `src/index.html` içinde SEO meta etiketleri, `WebApplication` JSON-LD yapısal verisi ve
  `lang="tr"` ayarı.
- `public/robots.txt` dosyası.
- `README.md` (kurulum ve kullanım), `CHANGELOG.md` ve `AGENTS.md` kuralları (token verimliliği,
  MCP kullanımı).

### Değiştirilen

- Para tutarları Türkçe biçimde gösteriliyor (`₺1.000,00`); uygulamada `tr-TR` locale'i
  kaydedildi ve `LOCALE_ID` `tr-TR` olarak ayarlandı.
- Dashboard’daki özet kartları korunurken modüller ayrı bir kart bölümü olarak sunuluyor.

### Düzeltilen

- `currency` pipe’inde Türkçe locale parametresinin yanlış konumda verilmesi sonucu oluşan
  `tr-TR1,000.00` görünümü giderildi.

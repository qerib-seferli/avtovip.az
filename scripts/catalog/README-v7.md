# VelozaGo Studio — Kataloq idxalı v7.0

## Quraşdırma
1. Supabase SQL Editor-də ayrıca verilən **01_catalog_v7.sql** faylını bütöv RUN edin.
   Quraşdırma nəticəsində 3 yoxlama `true` olmalıdır. Say və uyğunsuzluq sorğuları
   faylın sonundadır; ilk idxaldan əvvəl boş nəticə normaldır.
2. ZIP-i açın. `admin/` və `scripts/catalog/` qovluqlarını GitHub repozitoriyasının
   kökünə eyni yollarla köçürün. Mövcud olmayan qovluqları yaradın.
3. GitHub Pages deploy tamamlandıqdan sonra admin səhifəsini Ctrl+F5 ilə yeniləyin.
   VelozaGo Studio → Kataloq idxalı → başlıqda **v7.0** görünür.
4. “50 model · axtarış planı” düyməsi dərhal işləyir. İlkin plan 20 avtomobil,
   12 motosiklet və qalan 6 kateqoriyada hərəsinə 3 modeldir. Bunlar bazara
   yazılmır və satış elanı deyil; CSV-də 3 mənbənin axtarış linki var.

## Həqiqi elan idxalı
- “Yayım hesabları” tabında yalnız həqiqi satıcının icazəli hesabını aktiv edin.
  Yeni hesablar da sonradan eyni qaydada avtomatik siyahıya düşür.
- Ölkə / hesab / şəhər seçin. Region, dil, valyuta və boş limit hesabdan alınır.
  `users` cədvəlində ayrıca district sahəsi yoxdur: rayon elanın JSON sahəsidir.
  Standart/VIP/Premium/Diler limitləri mövcud `vg_listing_cap` funksiyasından gəlir.
- Kateqoriya, marka, model və 1–50 sayını seçin. “JSON nümunəsi” düyməsini vurun.
  Şablonun boş sahələrini real məlumatlarla doldurun. Çox elan üçün JSON siyahısında
  hər birinin unikal UUID-si və fərqli foto fayl adları olmalıdır. Satıcı adı və
  mövcud profilin telefon/şəhər/regionu uyğun olmalıdır. JSON-a real satış mənbə linki,
  razılıq tarixi/sübutu, real foto hüququ və aktiv satış təsdiqi daxil edilir.
  Mətnləri seçilmiş dildə yazın; sistem dili kodla yoxlayır, mətnin mənasını avtomatik
  tərcümə etmir. Boş sahələrə uydurma qiymət, telefon, yürüş və s. yazılmır.
- JSON və hər elanın **özünə aid** 3–15 real foto faylını birlikdə seçin.
  “Yoxla və önizlə” -> paketi təsdiqlə -> “Təsdiqli elanları yayımla”.
  50 elan yalnız uyğun hesabların toplam boş yeri kifayət etdikdə mümkündür.
  Uyğun satıcı və eyni məkanla bağlı icazəli hesablar arasında round-robin bölgü edilir.
- R2 Worker mövcud media yolundan istifadə edir:
  `media/listing/<upload edən admin UUID>/<media UUID>.webp`.
  `media_objects` və `media_links` əlaqələri saxlanılır; R2 obyektləri yenidən
  adlandırılmır. `elanlar.status=approved` mövcud ictimai yayım qaydasına uyğundur.
  Admin üçün paket izi və razılıq qeyd olunur; yeni “demo/test” etiketi əlavə edilmir.
- Tarixçədən istənilən idxal paketini seçin; arxiv düyməsi yalnız bu modulun
  idxal etdiyi elanlara tətbiq olunur. Əvvəlki elanlar və media silinmir.
  Arxiv edilmiş elanlar aktiv limitdə sayılmır. Başqa modullar dəyişdirilmir.

## Sxem xəritəsi
- `users` + `vg_studio_publishers`: satıcının UUID-si, ölkəsi, şəhəri/state_name,
  dil/valyutası və yayım icazəsi.
- `elanlar`: faktiki satış və `image_urls`, `vehicle_specs`, `country_code` və status.
- `media_objects`, `media_links`: Worker-in real media UUID-ləri, sırası və əlaqəsi.
- `vg_studio_consent`: sahibin name/source/evidence/consent_at qeydi.
- `vg_catalog_v7_imports`: yalnız yeni modulun batch ID-si və dil; RLS aktivdir, birbaşa
  public giriş yoxdur. RPC-lər aktiv admin rolu tələb edir.
- SQL mövcud cədvəllərə ALTER/DROP/DELETE tətbiq etmir. Yeni, özəl tarixçə cədvəlinə
  RLS qurur və yeni RPC-lər yaradır; arxiv mövcud status sütununda UPDATE əməliyyatıdır.

## İstəyə bağlı illüstrasiya aləti (real satış elanı deyil)
`vg-search-links.csv` Pexels, Unsplash, Pixabay axtarış ünvanlarıdır.
`vg_catalog_media.py` Pexels və Pixabay API ilə namizədləri yükləyir.
API nəticəsində uyğun olmayan foto ola bilər. Modeli, lisenziyanı, markaların/tanınan
şəxslərin hüquqlarını hər foto üçün əl ilə yoxlayın. Stock foto konkret satışda olan
nəqliyyatın həqiqi fotosunu əvəz etmir. Alət satış elanlarına şəkil bağlamır.

Python 3.10+:
    python -m pip install -r requirements.txt
    python vg_catalog_media.py download --provider pexels --models 5 --per-model 2 --out vg-media

PowerShell-də API açarını sessiyanın environment dəyişəni kimi verin:
    $env:PEXELS_API_KEY = "öz_açarınız"
Pixabay seçilirsə `PIXABAY_API_KEY` və `--provider pixabay`. İlk sınaq üçün 5 model,
sonra 50-yə qədər. Hər əməliyyat üçün yeni --out qovluğu seçin.
Yalnız lisenziya və uyğunluğu əl ilə təsdiqlənən fayllar üçün manifest.json-da
`reviewed: true` yazın. Manifest müəllif, mənbə səhifəsi və lisenziya URL-ni saxlayır.

R2 S3 credentials alın və yalnız `catalog/` illüstrasiya arxivinə aid səlahiyyətli
açarı istifadə edin. Açarları GitHub-a və brauzer JS-ə qoymayın:
    $env:R2_ACCOUNT_ID = "..."
    $env:R2_ACCESS_KEY_ID = "..."
    $env:R2_SECRET_ACCESS_KEY = "..."
    $env:R2_BUCKET = "avtovip-media"
    python vg_catalog_media.py upload-reviewed --out vg-media

Qovluq nümunəsi: `catalog/car/mercedes-benz/e-class/pexels-<real-id>.webp`.
Bu açar nümunədir, birbaşa şəkil URL-i deyil. İllüstrasiya faylları ayrıca R2 yolundadır,
media_objects cədvəlinə və elanlara avtomatik bağlanmır; R2-in giriş ayarlarını dəyişmir.

## Sınaq nəticəsi
- JS sintaksisi və 50 modelin real kataloqdakı hərf-hərf uyğunluğu yoxlanıb.
- Yerli süni in-memory test: yanlış hesab/dil/razılıq, limit, növbəli bölgü,
  50 model planı, önizləmə, 3 media yükləmə çağırışı, commit və arxiv.
- Canlı Supabase/Worker API, PostgreSQL icrası və Chromium vizual sınağı
  bu mühitdə mümkün olmadı. İlk canlı idxalı 1 həqiqi elanla sınaqdan keçirin.

// Yeni dil üçün kodu, yerli adı, ölkə kodunu və istiqaməti qeyd edin.
window.VG = (() => {
  const languages = {
 "en": [
  "English",
  "GB"
 ],
 "es": [
  "Español",
  "ES"
 ],
 "fr": [
  "Français",
  "FR"
 ],
 "ar": [
  "العربية",
  "SA",
  "rtl"
 ],
 "pt": [
  "Português",
  "PT"
 ],
 "ru": [
  "Русский",
  "RU"
 ],
 "zh-Hans": [
  "简体中文",
  "CN"
 ],
 "zh-Hant": [
  "繁體中文",
  "TW"
 ],
 "de": [
  "Deutsch",
  "DE"
 ],
 "it": [
  "Italiano",
  "IT"
 ],
 "nl": [
  "Nederlands",
  "NL"
 ],
 "uk": [
  "Українська",
  "UA"
 ],
 "be": [
  "Беларуская",
  "BY"
 ],
 "pl": [
  "Polski",
  "PL"
 ],
 "ro": [
  "Română",
  "RO"
 ],
 "el": [
  "Ελληνικά",
  "GR"
 ],
 "cs": [
  "Čeština",
  "CZ"
 ],
 "sk": [
  "Slovenčina",
  "SK"
 ],
 "hu": [
  "Magyar",
  "HU"
 ],
 "bg": [
  "Български",
  "BG"
 ],
 "sr": [
  "Српски",
  "RS"
 ],
 "hr": [
  "Hrvatski",
  "HR"
 ],
 "bs": [
  "Bosanski",
  "BA"
 ],
 "sl": [
  "Slovenščina",
  "SI"
 ],
 "mk": [
  "Македонски",
  "MK"
 ],
 "sq": [
  "Shqip",
  "AL"
 ],
 "lt": [
  "Lietuvių",
  "LT"
 ],
 "lv": [
  "Latviešu",
  "LV"
 ],
 "et": [
  "Eesti",
  "EE"
 ],
 "sv": [
  "Svenska",
  "SE"
 ],
 "no": [
  "Norsk",
  "NO"
 ],
 "fi": [
  "Suomi",
  "FI"
 ],
 "da": [
  "Dansk",
  "DK"
 ],
 "is": [
  "Íslenska",
  "IS"
 ],
 "ga": [
  "Gaeilge",
  "IE"
 ],
 "cy": [
  "Cymraeg",
  "GB"
 ],
 "gd": [
  "Gàidhlig",
  "GB"
 ],
 "ca": [
  "Català",
  "ES"
 ],
 "eu": [
  "Euskara",
  "ES"
 ],
 "gl": [
  "Galego",
  "ES"
 ],
 "mt": [
  "Malti",
  "MT"
 ],
 "lb": [
  "Lëtzebuergesch",
  "LU"
 ],
 "tt": [
  "Татарча",
  "RU"
 ],
 "az": [
  "Azərbaycanca",
  "AZ"
 ],
 "tr": [
  "Türkçe",
  "TR"
 ],
 "ka": [
  "ქართული",
  "GE"
 ],
 "kk": [
  "Қазақша",
  "KZ"
 ],
 "uz": [
  "O‘zbekcha",
  "UZ"
 ],
 "tk": [
  "Türkmençe",
  "TM"
 ],
 "ky": [
  "Кыргызча",
  "KG"
 ],
 "tg": [
  "Тоҷикӣ",
  "TJ"
 ],
 "mn": [
  "Монгол",
  "MN"
 ],
 "ug": [
  "ئۇيغۇرچە",
  "CN",
  "rtl"
 ],
 "fa": [
  "فارسی",
  "IR",
  "rtl"
 ],
 "ps": [
  "پښتو",
  "AF",
  "rtl"
 ],
 "he": [
  "עברית",
  "IL",
  "rtl"
 ],
 "ku": [
  "Kurdî",
  "IQ"
 ],
 "hi": [
  "हिन्दी",
  "IN"
 ],
 "ur": [
  "اردو",
  "PK",
  "rtl"
 ],
 "bn": [
  "বাংলা",
  "BD"
 ],
 "pa": [
  "ਪੰਜਾਬੀ",
  "IN"
 ],
 "mr": [
  "मराठी",
  "IN"
 ],
 "te": [
  "తెలుగు",
  "IN"
 ],
 "ta": [
  "தமிழ்",
  "IN"
 ],
 "gu": [
  "ગુજરાતી",
  "IN"
 ],
 "kn": [
  "ಕನ್ನಡ",
  "IN"
 ],
 "ml": [
  "മലയാളം",
  "IN"
 ],
 "or": [
  "ଓଡ଼ିଆ",
  "IN"
 ],
 "as": [
  "অসমীয়া",
  "IN"
 ],
 "sd": [
  "سنڌي",
  "PK",
  "rtl"
 ],
 "ne": [
  "नेपाली",
  "NP"
 ],
 "si": [
  "සිංහල",
  "LK"
 ],
 "dv": [
  "ދިވެހި",
  "MV",
  "rtl"
 ],
 "dz": [
  "རྫོང་ཁ",
  "BT"
 ],
 "ja": [
  "日本語",
  "JP"
 ],
 "ko": [
  "한국어",
  "KR"
 ],
 "vi": [
  "Tiếng Việt",
  "VN"
 ],
 "id": [
  "Bahasa Indonesia",
  "ID"
 ],
 "ms": [
  "Bahasa Melayu",
  "MY"
 ],
 "th": [
  "ไทย",
  "TH"
 ],
 "tl": [
  "Tagalog",
  "PH"
 ],
 "my": [
  "မြန်မာဘာသာ",
  "MM"
 ],
 "km": [
  "ខ្មែរ",
  "KH"
 ],
 "lo": [
  "ລາວ",
  "LA"
 ],
 "sw": [
  "Kiswahili",
  "KE"
 ],
 "am": [
  "አማርኛ",
  "ET"
 ],
 "so": [
  "Soomaali",
  "SO"
 ],
 "om": [
  "Afaan Oromoo",
  "ET"
 ],
 "mg": [
  "Malagasy",
  "MG"
 ],
 "yo": [
  "Yorùbá",
  "NG"
 ],
 "ig": [
  "Igbo",
  "NG"
 ],
 "ha": [
  "Hausa",
  "NG"
 ],
 "zu": [
  "isiZulu",
  "ZA"
 ],
 "xh": [
  "isiXhosa",
  "ZA"
 ],
 "af": [
  "Afrikaans",
  "ZA"
 ],
 "rw": [
  "Ikinyarwanda",
  "RW"
 ],
 "sm": [
  "Gagana Samoa",
  "WS"
 ],
 "mi": [
  "Te reo Māori",
  "NZ"
 ],
 "fj": [
  "Na Vosa Vakaviti",
  "FJ"
 ],
 "ht": [
  "Kreyòl ayisyen",
  "HT"
 ]
};

  const all=Object.keys(languages),basic=['az','en','ru','tr','ka','ar'];
  const keys=["VelozaGo","Xəta","Uğurlu","Məlumat","indi","dəq","saat","Şifrə yenilə","Nəqliyyat və sosial platforma","Oxunmamış mesajlar","Kopyala","Kod kopyalandı.","Şəkilləri seç","Videonu seç","Şəkil/video seç","Fayl seçilməyib","elan","Hekayə","VIP elan","Premium elan","Balans artırma","Mavi tik","VIP üzvlük","Premium üzvlük","Gözləyir","Təsdiqlənib","Rədd edilib","Uyğun nəticə yoxdur.","Bu hesaba mesaj göndərmək mümkün deyil.","Davam et","Məkanlar","İfadələr","Daha çox göstər","Elanlar","Mesajlaşmaq üçün istifadəçi seçin.","Bu istifadəçi ilə mesajlaşma mümkün deyil.","Təsdiqlənmiş hesab","Takipçilər","Takip etdikləri","Bloklananlar","Hazırda göstəriləcək elan yoxdur.","Takip et","Takip edilir","Blokla","Blokdan çıxar","Mesaj","Hamısını oxunmuş et","Mesaj göndərmək mümkün deyil.","SATILDI","Onlayn statusumu və son görülmə vaxtımı göstər","Şərhlər","Şərh yaz...","Hələ şərh yoxdur.","Məsələn","Rayon, bölgə...","Seçimlər yadda saxlanıldı.","Formadakı məlumatlar bu cihazda avtomatik saxlanılır.","Bəyən","Sizi takip etməyə başladı.","Elanınızı bəyəndi.","Elanınıza şərh yazdı.","İstifadəçilər","Nəticə tapılmadı.","Sevimli elanınız yoxdur.","İstifadəçi tapılmadı.","Bağla","hekayənizi bəyəndi.","hekayənizə şərh yazdı.","sizi izləməyə başladı.","elanınızı bəyəndi.","elanınıza şərh yazdı.","Qarşılıqlı izlə","Əməliyyat davam edir. Zəhmət olmasa gözləyin.","Məndən bəhs etməyə icazə ver","Oxundu statusunu paylaş","Profili paylaş","VelozaGo-ya qoşul","Bağlantını kopyala","QR kodu yüklə","QR kodu oxut","Hesabı dəyiş","Hesab əlavə et","Alınmadı. Yenidən cəhd et","Kopyalandı","Seçilib","Nəticə yoxdur","Kameranı profil koduna yönəlt","Silinir…","Daxil ol","Yüklə","Oxut","@ İstifadəçi  ·  & Mənim elanım","Oxunmamış","Alıcılar","Satıcılar","Mesajlarda axtar...","Populyar markalar","Son axtarışlar","Kateqoriyalar","Tənzimləmələr","Saxlanılanlar","Tarixçə","Xidmətlər","Elan","Bəyənilən","Google ilə davam et","və ya","Lent","Tema","Dil","Takipçi","Takip","Yeniləmək üçün burax","Növ","Elanlar yüklənir...","VIP","İşlənmiş","Məkan əlavə et","Reels","Yaxın məkanlar","Yeni məkan","Məkan / şirkət adı *","Əsas kateqoriya *","Alt kateqoriya *","Region / ştat *","Şəhər / rayon *","Tam ünvan *","Sayt","İş rejimi","Açılış","Bağlanış","Çatdırılma","Biznes loqosu","Şəkillər (maks. 8)","Ödəniş et və məkanı əlavə et","Mən buradayam","Ünvanı xəritədə tap","Giriş nöqtəsi","Məkan, ünvan, şəhər, rayon və ya kateqoriya","Kataloq","Mənbə","Nəqliyyat və texnika elanları, alqı-satqı və sosial paylaşımlar platforması.","Açıq tema","Qara tema","Əgər bu ünvanla hesab varsa, bərpa linki göndərildi. Spam qovluğunu da yoxlayın.","Link etibarsızdır və ya vaxtı bitib. Yeni link alın.","Yeni şifrəni iki dəfə daxil edin.","Şifrə yeniləndi. Yeni şifrə ilə daxil olun.","Bir qədər sonra yenidən cəhd edin.","Əməliyyat alınmadı. Bağlantını yoxlayıb yenidən cəhd edin.","Fərqli və daha güclü şifrə seçin.","Link yoxlanılır…","VelozaGo SMART MARKETPLACE","Pulsuz ağıllı axtarış","Elan yerləşdir","Avtomobil tap","Markalar","Bir toxunuşla filtr","Məkan","Qiymət və il","Texniki göstəricilər","Əlavə şərtlər","Avtomobilin təchizatı","Premium və VIP elanlar ön sırada","Aktiv elan","Sevimli","WhatsApp əlaqəsi","Ölkə","Ölkə *","Region / Ştat","Rayon / Bölgə","Hamısı","Seçin","Qiymət min","Qiymət max","İl min","İl max","Vəziyyət","Yeni","Sürülmüş","Yürüş min","Yürüş max","Mühərrik min, L","Mühərrik max, L","Güc min, a.g.","Güc max, a.g.","Oturacaq min","Oturacaq max","Sahib sayı max","Sırala","Ən yeni","Sıfırla","Yürüş ↑","Avtomobil elanı yerləşdir","Məlumatları dəqiq doldurun. Yeni elan əvvəlcə moderasiyaya göndərilir.","Əsas məlumatlar","Marka *","Model *","Nəsil","Komplektasiya","Buraxılış ili *","Qiymət *","Valyuta","Texniki məlumatlar","Ban növü","Rəng","Yanacaq","Sürətlər qutusu","Ötürücü","Mühərrik, L","Güc, a.g.","Yürüş, km *","Oturacaq sayı","Sahib sayı","Bazar mənşəyi","Yeni avtomobil","Kredit mümkündür","Barter mümkündür","Vuruğu var","Rənglənib","Təchizat","Şəkillər","Minimum 3, maksimum 15 şəkil. Hər fayl maksimum 10 MB.","Satıcı və açıqlama","Telefon *","WhatsApp nömrəsi","Açıqlama","Moderasiyaya göndər","Avtomobilin vəziyyəti, servis tarixi və digər vacib məlumatları yazın.","Mesajlar","Satıcı və alıcı arasında real-time yazışma.","Söhbət","VelozaGo mesajlaşma","Sevimlilər","Bəyəndiyiniz avtomobillər və qiymət endirimi bildirişləri.","Müqayisə","Avtomobilləri müqayisə et","Maksimum 4 elanı yan-yana müqayisə edin.","Elan seç","Profil məlumatları","Mənim elanlarım","Ödəniş sorğuları","Bildirişlər","Etibar","Ad","Soyad","Telefon","Ünvan","Haqqında","Yadda saxla","Çıxış","Yeni elan","VelozaGo hesabı","Elan, mesaj, sevimlilər və premium xidmətlər bir hesabda.","Giriş","Qeydiyyat","Email","Şifrə","Şifrə təkrar","Giriş et","Hesab yarat","Şifrəni unutmusunuz?","Əsas səhifə","Şifrəni yenilə","Hesabınıza yenidən giriş üçün təhlükəsiz link alın.","Link göndər","Yeni şifrə","Təkrar","Şifrəni dəyiş","Giriş səhifəsinə qayıt","24 saatlıq Avto Hekayə","Instagram/WhatsApp status tipli premium vitrin. Admin ödənişi təsdiqləyəndən sonra 24 saat aktiv qalır.","Şəkil və ya video *","Elana bağla","Elana bağlama","Qısa mətn","Aktivləşdirmə","İlk mərhələdə manual təsdiq","Ödəniş üsulu","Kartdan karta","Digər/manual","Ödəniş qeydi","Hekayə sorğusu göndər","Yüklənir...","Elan yüklənir...","Mesaj yoxdur.","İstifadəçi","Satıldı","Sil","baxış","Tətbiqi yüklə","VelozaGo-nu telefona tətbiq kimi əlavə edin.","Premium avtomobil bazarı","Avtomobil bazarının ağıllı tərəfi.","Al, sat, müqayisə et, qiyməti analiz et və satıcı ilə birbaşa əlaqə saxla.","Sevimlilərdən çıxarıldı","Sevimlilərə əlavə edildi","Maksimum 4 avtomobil müqayisə oluna bilər.","Müqayisəyə əlavə edildi","Müqayisədən çıxarıldı","Bu brauzerdə səsli axtarış dəstəklənmir","Səs tanınmadı. Yenidən cəhd edin.","Elan tapılmadı.","Satıcı","Şəxsi satıcı","Açıqlama əlavə edilməyib.","Mesaj yaz","Təhlükəsiz alış","Link kopyalandı.","Şəkillər yüklənir...","Minimum 3 avtomobil şəkli əlavə edin.","Vacib sahələri doldurun.","Bu ölkə/valyuta bazarda aktiv deyil.","Elan moderasiyaya göndərildi.","Elan yaradıldı və admin yoxlamasına göndərildi.","Şəkil və ya video seçin.","Video maksimum 30 MB ola bilər.","Hekayə yaradıldı. Ödəniş sorğusu admin təsdiqini gözləyir.","Admin ödənişi təsdiqlədikdən sonra hekayə 24 saatlıq aktiv olacaq.","Profil yeniləndi.","Profil şəkli yeniləndi.","Hələ elan yerləşdirməmisiniz.","Giriş edilir...","Şifrələr eyni deyil.","Qeydiyyat tamamlandı.","Email ünvanınıza təsdiq linki göndərildi.","Bəli","Xeyr","Gözlənilməz xəta baş verdi.","Axtarış","Axtar","Ətraflı filtr","Filtri aç","Filtri bağla","Müqayisə üçün elan kartlarında “Müqayisə” düyməsinə toxunun.","Mesaj yazın...","Şəhər","Ödəniş sorğusu yoxdur.","Yeni bildiriş yoxdur.","Qiymət ↑","Qiymət ↓","İl ↓","Hekayə yerləşdir","Avto Hekayələr","24 saatlıq premium vitrin","Model","Marka","Məs: 25 minə qədər ailə üçün avtomat SUV...","Rayon, county, district...","Rəsmi diler / ABŞ / Koreya...","Diler","Ödəniş etməzdən əvvəl avtomobili və sənədləri yerində yoxlayın. Şübhəli elanları bizə bildirin.","Elana bax","Median","İl","Ban","Mühərrik","Güc","Yürüş","Bazar","iPhone/iPad: Safari → Paylaş → Add to Home Screen.","Ödəniş sorğusu göndərildi.","Şikayət admin yoxlamasına göndərildi.","Elanı “Satılıb” statusuna keçirək?","Bu elanı silmək istəyirsiniz?","Şifrə yeniləmə linki emailə göndərildi.","Şifrə yeniləndi. Giriş edə bilərsiniz.","Balans və ödənişlər","Xidmətlər, balans artırmaları və ödəniş tarixçəsi.","Balans","Balansı artır","Ödənişlər","Balans əməliyyatları","Balans əməliyyatı yoxdur.","Balans əməliyyatı","Balansa əlavə etmək istədiyiniz məbləği yazın","Sorğu yarat","Balans artırma sorğusu yaradıldı.","Bu istifadəçini blokdan çıxarmadan mesaj yaza bilməzsiniz.","Bu istifadəçi sizi bloklayıb. Mesaj göndərmək mümkün deyil.","Kəşfet","Sizin üçün seçilən elanlar və profillər.","Marka, model, insan adı...","Baxış","0 elan","Kredit","Barter","Məs: Camry","Məs: XSE","Məs: XV70","Şəhər *","Avtomobil haqqında qısa premium təqdimat","Əməliyyat/telefon qeydi","Təhlükəsiz ödəniş və balans dəstəyi","Ödəniş sorğusu","Ödəniş üsulu ölkədən asılı olmayaraq universal göstərilir. Onlayn merchant inteqrasiyası aktiv edilənədək sorğular təhlükəsiz şəkildə yoxlanılır.","ABŞ / Koreya / Rəsmi diler...","Məs: G30 / XV70","Məs: XSE / AMG","Səslə axtar","Təmizlə","Benzin","Dizel","Qaz","Elektro","Hibrid","Plug-in Hibrid","Hidrogen","Dizel-Hibrid","Avtomat (AT)","Avtomat (DHT)","Avtomat (Robot)","Avtomat (Variator)","Avtomat (Reduktor)","Mexaniki (MT)","Ön","Arxa","Tam","Video seçilməyib.","Mövcud video saxlanılır.","Elan üçün valyuta seçin.","Bu valyuta elan bazasında qəbul edilmədi.","Avtobus","Avtokran","Dartqı","Fastbek","Fayton","Furqon","Hetçbek (3 qapı)","Hetçbek (4 qapı)","Hetçbek (5 qapı)","Kabriolet","Karvan","Kompakt-Van","Kupe","Kvadrosikl","Liftbek","Limuzin","Mikroavtobus","Mikrovan","Minivan","Moped","Motosiklet","Offroader / SUV (3 qapı)","Offroader / SUV (5 qapı)","Offroader / SUV (açıq)","Pikap (bir yarım kabin)","Pikap (ikiqat kabin)","Pikap (tək kabin)","Qolfkar","Rodster","Sedan","Skuter","Spidster","SUV Kupe","Tarqa","Trisikl","Universal (3 qapı)","Universal (5 qapı)","Van","Yük maşını","Digər","Qaranlıq tema","Bildiriş və səslər","VelozaGo mesaj və bildiriş səsləri","Səs brauzerin icazə və enerji qaydalarına uyğun işləyir.","Məxfilik və təhlükəsizlik","Hesabdan çıx","Nəqliyyat kateqoriyası *","Avtomobil","Su nəqliyyatı","Hava nəqliyyatı","Kənd təsərrüfatı texnikası","Tikinti texnikası","Kommersiya nəqliyyatı","Karavan və digər","Vəziyyət *","Nəqliyyat növü","Video (istəyə bağlı)","Bir video, maksimum 50 MB. MP4 və ya WebM.","Mövcud videonu sil","Elanı yerləşdir","Kəşfet ölkə filtri","🌍 Bütün dünya","Şəkil və ya video ilə 24 saatlıq hekayə paylaşın.","Qısa mətn *","Hekayəniz üçün qısa başlıq yazın","Hekayəni paylaş","Premium nəqliyyat bazarı","Nəqliyyat kateqoriyaları","Məxfilik siyasəti","İstifadə şərtləri","Smayl","Qalereya","Kamera","Məlumatları dəqiq yazın və giriş nöqtəsini xəritədə düzgün yerləşdirin.","Saatla","Yoxdur","Var","Çatdırılma radiusu (km)","Açıqlama / xidmətlər / çatdırılma qeydləri","Loqo seç","Şəkil seçilməyib","Upload progress","Aylıq qiymət hesablanır...","Aktiv məkan hər ay ölkə üzrə təyin edilmiş qiymətlə yenilənir.","Xəritəni sürüşdürərək pini obyektin girişinə gətirin.","Mənim konumum","Xəritədən yer seç","Təmiz xəritə","Saxlanılan məkanlar","Konum gözlənilir...","Marşrut","Təxmini vaxt","Başla","Xəritədə aç","Yeni paylaşım","Paylaşım növü","Foto və ya video","Yalnız video","Mətn","Avtomobil dünyanızdan paylaşın...","Heşteqlər","Mətnə qarışmır. Yazdıqca mövcud heşteqlər və paylaşım sayı göstərilir.","Foto / video (maksimum 5 fayl)","Fayl əlavə et","Lentdə foto və video paylaşa bilərsiniz. Bir paylaşımda maksimum 5 media; şəkillər avtomatik WebP formatına optimallaşdırılır.","Admin panel","Profil statistikası","Takip etdiklərim","Elan sayı","Profil bölmələri","Məzmunlarım","Bəyənilənlər","Məkanlarım","Ödəniş tarixçəsi","Hekayələrim","hekayə","Paylaşımlarım","ümumi paylaşım","Saxlanılan elanlar","Saxlanılan paylaşımlar","Bəyəndiyim elanlar","Bəyəndiyim paylaşımlar","Mənim məkanlarım","Əlavə etdiyiniz ödənişli məkanları idarə edin.","Cari balans və balansa daxil olan/çıxan əməliyyatlar.","Xidmətlər, paketlər və balans artırma sorğularının tarixçəsi.","Əsas","Profil","Elan ver","Ətraflı","Qiymət","Son elanlar","Nə axtardığınızı adi cümlə ilə yazın","Məsələn: 30 minə qədər, 2018-dən yuxarı, avtomat ağ Toyota, kredit olsun.","Uyğun nəticə tapılmadı.","Moderasiya gözləyir","Aktiv","Rədd edildi","Satılıb","Ləğv et","Göndər","Zəng et","WhatsApp","Paylaş","Şikayət","Yaxşı qiymət","Bazar qiymətində","Bazardan yüksək","Paylaşım yarat","Kənd təsərrüfatı","İnşaat texnikası","Kommersiya","Bu gün","Dünən","Onlayn","Oflayn","Şərh yazın...","Davamını oxu","Daha az göstər","Foto / video əlavə et","Video əlavə et","Şəkil əlavə et","Düzəliş et","Redaktə et","Geri","Aç","Daha çox","Bütün dünya","Yeni elanlar","İzləyicilər","İzlə","Yazışmanı sil","Şəkil","Şəkilləri seçin","Profilin məxfiliyi","Gizli hesab","Telefon nömrəmi göstər","WhatsApp nömrəmi göstər","Şəxsi mesaj qəbul et","Məkanımı göstər","Haqqımda bölməsini göstər","Ünvanımı göstər","Video (1 fayl)","Reels yalnız video qəbul edir. MOV/HEVC videolar uyğun MP4 formatına avtomatik çevrilir. Video limiti 50 MB-dır.","Lentdə maksimum 5 foto/video paylaşa bilərsiniz. HEIC/HEIF şəkillər avtomatik WebP formatına çevrilir.","Etibar göstəricisi","Hələ elanınız yoxdur.","Aktiv və ya əvvəlki hekayə yoxdur.","Paylaşım yoxdur.","Qiymət / İl","Satıcı / Açıqlama","Hələ paylaşım yoxdur.","Gizlət","Texniki","Bəyəndiyiniz elan yoxdur.","Bəyəndiyiniz paylaşım yoxdur.","Saxlanılan elan yoxdur.","Saxlanılan paylaşım yoxdur.","Ödəniş tarixçəsi yoxdur.","Saxlanılan məkan yoxdur.","Xəritədə getmək istədiyiniz nöqtəyə toxunun.","Takibi dayandır","Siyahı boşdur.","Tərcümə et","Orijinalı göstər","Yenidən cəhd et","Avtomobil və nəqliyyat","Qida və içki","Mağazalar və alış-veriş","Səhiyyə","Gözəllik və şəxsi qulluq","Otel və yaşayış","Turizm və görməli yerlər","Əyləncə","İdman və fitness","Təhsil","Maliyyə","Dövlət və ictimai xidmət","Peşəkar xidmətlər","Texnologiya və rabitə","Daşınmaz əmlak","Tikinti və sənaye","Logistika və nəqliyyat","Enerji və infrastruktur","Dini məkanlar","Təbiət və açıq məkan","reset.status.0","reset.status.1","reset.status.2","reset.status.3","reset.status.4","reset.status.5","reset.status.6","reset.status.7","reset.status.8","Privacy policy","Privacy and personal data","VelozaGo uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.","Google sign-in","Your chosen provider supplies an account ID, email address and available profile details. VelozaGo uses these to identify your account and create your profile. Your Google photo may appear on your public profile.","Managing your information","You can edit your name, photo and country in your profile. Supabase stores account and authentication data. Cloudflare R2 stores uploaded media. Google profile photos may load directly from Google.","Terms of service","Home","Sign in","User agreement","VelozaGo is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.","Listing and community rules","Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.","Paid services","Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.","Reports and moderation","Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use."];
  const bundled={"az":["VelozaGo","Xəta","Uğurlu","Məlumat","indi","dəq","saat","Şifrə yenilə","Nəqliyyat və sosial platforma","Oxunmamış mesajlar","Kopyala","Kod kopyalandı.","Şəkilləri seç","Videonu seç","Şəkil/video seç","Fayl seçilməyib","elan","Hekayə","VIP elan","Premium elan","Balans artırma","Mavi tik","VIP üzvlük","Premium üzvlük","Gözləyir","Təsdiqlənib","Rədd edilib","Uyğun nəticə yoxdur.","Bu hesaba mesaj göndərmək mümkün deyil.","Davam et","Məkanlar","İfadələr","Daha çox göstər","Elanlar","Mesajlaşmaq üçün istifadəçi seçin.","Bu istifadəçi ilə mesajlaşma mümkün deyil.","Təsdiqlənmiş hesab","Takipçilər","Takip etdikləri","Bloklananlar","Hazırda göstəriləcək elan yoxdur.","Takip et","Takip edilir","Blokla","Blokdan çıxar","Mesaj","Hamısını oxunmuş et","Mesaj göndərmək mümkün deyil.","SATILDI","Onlayn statusumu və son görülmə vaxtımı göstər","Şərhlər","Şərh yaz...","Hələ şərh yoxdur.","Məsələn","Rayon, bölgə...","Seçimlər yadda saxlanıldı.","Formadakı məlumatlar bu cihazda avtomatik saxlanılır.","Bəyən","Sizi takip etməyə başladı.","Elanınızı bəyəndi.","Elanınıza şərh yazdı.","İstifadəçilər","Nəticə tapılmadı.","Sevimli elanınız yoxdur.","İstifadəçi tapılmadı.","Bağla","hekayənizi bəyəndi.","hekayənizə şərh yazdı.","sizi izləməyə başladı.","elanınızı bəyəndi.","elanınıza şərh yazdı.","Qarşılıqlı izlə","Əməliyyat davam edir. Zəhmət olmasa gözləyin.","Məndən bəhs etməyə icazə ver","Oxundu statusunu paylaş","Profili paylaş","VelozaGo-ya qoşul","Bağlantını kopyala","QR kodu yüklə","QR kodu oxut","Hesabı dəyiş","Hesab əlavə et","Alınmadı. Yenidən cəhd et","Kopyalandı","Seçilib","Nəticə yoxdur","Kameranı profil koduna yönəlt","Silinir…","Daxil ol","Yüklə","Oxut","@ İstifadəçi  ·  & Mənim elanım","Oxunmamış","Alıcılar","Satıcılar","Mesajlarda axtar...","Populyar markalar","Son axtarışlar","Kateqoriyalar","Tənzimləmələr","Saxlanılanlar","Tarixçə","Xidmətlər","Elan","Bəyənilən","Google ilə davam et","və ya","Lent","Tema","Dil","Takipçi","Takip","Yeniləmək üçün burax","Növ","Elanlar yüklənir...","VIP","İşlənmiş","Məkan əlavə et","Reels","Yaxın məkanlar","Yeni məkan","Məkan / şirkət adı *","Əsas kateqoriya *","Alt kateqoriya *","Region / ştat *","Şəhər / rayon *","Tam ünvan *","Sayt","İş rejimi","Açılış","Bağlanış","Çatdırılma","Biznes loqosu","Şəkillər (maks. 8)","Ödəniş et və məkanı əlavə et","Mən buradayam","Ünvanı xəritədə tap","Giriş nöqtəsi","Məkan, ünvan, şəhər, rayon və ya kateqoriya","Kataloq","Mənbə","Nəqliyyat və texnika elanları, alqı-satqı və sosial paylaşımlar platforması.","Açıq tema","Qara tema","Əgər bu ünvanla hesab varsa, bərpa linki göndərildi. Spam qovluğunu da yoxlayın.","Link etibarsızdır və ya vaxtı bitib. Yeni link alın.","Yeni şifrəni iki dəfə daxil edin.","Şifrə yeniləndi. Yeni şifrə ilə daxil olun.","Bir qədər sonra yenidən cəhd edin.","Əməliyyat alınmadı. Bağlantını yoxlayıb yenidən cəhd edin.","Fərqli və daha güclü şifrə seçin.","Link yoxlanılır…","VelozaGo SMART MARKETPLACE","Pulsuz ağıllı axtarış","Elan yerləşdir","Avtomobil tap","Markalar","Bir toxunuşla filtr","Məkan","Qiymət və il","Texniki göstəricilər","Əlavə şərtlər","Avtomobilin təchizatı","Premium və VIP elanlar ön sırada","Aktiv elan","Sevimli","WhatsApp əlaqəsi","Ölkə","Ölkə *","Region / Ştat","Rayon / Bölgə","Hamısı","Seçin","Qiymət min","Qiymət max","İl min","İl max","Vəziyyət","Yeni","Sürülmüş","Yürüş min","Yürüş max","Mühərrik min, L","Mühərrik max, L","Güc min, a.g.","Güc max, a.g.","Oturacaq min","Oturacaq max","Sahib sayı max","Sırala","Ən yeni","Sıfırla","Yürüş ↑","Avtomobil elanı yerləşdir","Məlumatları dəqiq doldurun. Yeni elan əvvəlcə moderasiyaya göndərilir.","Əsas məlumatlar","Marka *","Model *","Nəsil","Komplektasiya","Buraxılış ili *","Qiymət *","Valyuta","Texniki məlumatlar","Ban növü","Rəng","Yanacaq","Sürətlər qutusu","Ötürücü","Mühərrik, L","Güc, a.g.","Yürüş, km *","Oturacaq sayı","Sahib sayı","Bazar mənşəyi","Yeni avtomobil","Kredit mümkündür","Barter mümkündür","Vuruğu var","Rənglənib","Təchizat","Şəkillər","Minimum 3, maksimum 15 şəkil. Hər fayl maksimum 10 MB.","Satıcı və açıqlama","Telefon *","WhatsApp nömrəsi","Açıqlama","Moderasiyaya göndər","Avtomobilin vəziyyəti, servis tarixi və digər vacib məlumatları yazın.","Mesajlar","Satıcı və alıcı arasında real-time yazışma.","Söhbət","VelozaGo mesajlaşma","Sevimlilər","Bəyəndiyiniz avtomobillər və qiymət endirimi bildirişləri.","Müqayisə","Avtomobilləri müqayisə et","Maksimum 4 elanı yan-yana müqayisə edin.","Elan seç","Profil məlumatları","Mənim elanlarım","Ödəniş sorğuları","Bildirişlər","Etibar","Ad","Soyad","Telefon","Ünvan","Haqqında","Yadda saxla","Çıxış","Yeni elan","VelozaGo hesabı","Elan, mesaj, sevimlilər və premium xidmətlər bir hesabda.","Giriş","Qeydiyyat","Email","Şifrə","Şifrə təkrar","Giriş et","Hesab yarat","Şifrəni unutmusunuz?","Əsas səhifə","Şifrəni yenilə","Hesabınıza yenidən giriş üçün təhlükəsiz link alın.","Link göndər","Yeni şifrə","Təkrar","Şifrəni dəyiş","Giriş səhifəsinə qayıt","24 saatlıq Avto Hekayə","Instagram/WhatsApp status tipli premium vitrin. Admin ödənişi təsdiqləyəndən sonra 24 saat aktiv qalır.","Şəkil və ya video *","Elana bağla","Elana bağlama","Qısa mətn","Aktivləşdirmə","İlk mərhələdə manual təsdiq","Ödəniş üsulu","Kartdan karta","Digər/manual","Ödəniş qeydi","Hekayə sorğusu göndər","Yüklənir...","Elan yüklənir...","Mesaj yoxdur.","İstifadəçi","Satıldı","Sil","baxış","Tətbiqi yüklə","VelozaGo-nu telefona tətbiq kimi əlavə edin.","Premium avtomobil bazarı","Avtomobil bazarının ağıllı tərəfi.","Al, sat, müqayisə et, qiyməti analiz et və satıcı ilə birbaşa əlaqə saxla.","Sevimlilərdən çıxarıldı","Sevimlilərə əlavə edildi","Maksimum 4 avtomobil müqayisə oluna bilər.","Müqayisəyə əlavə edildi","Müqayisədən çıxarıldı","Bu brauzerdə səsli axtarış dəstəklənmir","Səs tanınmadı. Yenidən cəhd edin.","Elan tapılmadı.","Satıcı","Şəxsi satıcı","Açıqlama əlavə edilməyib.","Mesaj yaz","Təhlükəsiz alış","Link kopyalandı.","Şəkillər yüklənir...","Minimum 3 avtomobil şəkli əlavə edin.","Vacib sahələri doldurun.","Bu ölkə/valyuta bazarda aktiv deyil.","Elan moderasiyaya göndərildi.","Elan yaradıldı və admin yoxlamasına göndərildi.","Şəkil və ya video seçin.","Video maksimum 30 MB ola bilər.","Hekayə yaradıldı. Ödəniş sorğusu admin təsdiqini gözləyir.","Admin ödənişi təsdiqlədikdən sonra hekayə 24 saatlıq aktiv olacaq.","Profil yeniləndi.","Profil şəkli yeniləndi.","Hələ elan yerləşdirməmisiniz.","Giriş edilir...","Şifrələr eyni deyil.","Qeydiyyat tamamlandı.","Email ünvanınıza təsdiq linki göndərildi.","Bəli","Xeyr","Gözlənilməz xəta baş verdi.","Axtarış","Axtar","Ətraflı filtr","Filtri aç","Filtri bağla","Müqayisə üçün elan kartlarında “Müqayisə” düyməsinə toxunun.","Mesaj yazın...","Şəhər","Ödəniş sorğusu yoxdur.","Yeni bildiriş yoxdur.","Qiymət ↑","Qiymət ↓","İl ↓","Hekayə yerləşdir","Avto Hekayələr","24 saatlıq premium vitrin","Model","Marka","Məs: 25 minə qədər ailə üçün avtomat SUV...","Rayon, county, district...","Rəsmi diler / ABŞ / Koreya...","Diler","Ödəniş etməzdən əvvəl avtomobili və sənədləri yerində yoxlayın. Şübhəli elanları bizə bildirin.","Elana bax","Median","İl","Ban","Mühərrik","Güc","Yürüş","Bazar","iPhone/iPad: Safari → Paylaş → Add to Home Screen.","Ödəniş sorğusu göndərildi.","Şikayət admin yoxlamasına göndərildi.","Elanı “Satılıb” statusuna keçirək?","Bu elanı silmək istəyirsiniz?","Şifrə yeniləmə linki emailə göndərildi.","Şifrə yeniləndi. Giriş edə bilərsiniz.","Balans və ödənişlər","Xidmətlər, balans artırmaları və ödəniş tarixçəsi.","Balans","Balansı artır","Ödənişlər","Balans əməliyyatları","Balans əməliyyatı yoxdur.","Balans əməliyyatı","Balansa əlavə etmək istədiyiniz məbləği yazın","Sorğu yarat","Balans artırma sorğusu yaradıldı.","Bu istifadəçini blokdan çıxarmadan mesaj yaza bilməzsiniz.","Bu istifadəçi sizi bloklayıb. Mesaj göndərmək mümkün deyil.","Kəşfet","Sizin üçün seçilən elanlar və profillər.","Marka, model, insan adı...","Baxış","0 elan","Kredit","Barter","Məs: Camry","Məs: XSE","Məs: XV70","Şəhər *","Avtomobil haqqında qısa premium təqdimat","Əməliyyat/telefon qeydi","Təhlükəsiz ödəniş və balans dəstəyi","Ödəniş sorğusu","Ödəniş üsulu ölkədən asılı olmayaraq universal göstərilir. Onlayn merchant inteqrasiyası aktiv edilənədək sorğular təhlükəsiz şəkildə yoxlanılır.","ABŞ / Koreya / Rəsmi diler...","Məs: G30 / XV70","Məs: XSE / AMG","Səslə axtar","Təmizlə","Benzin","Dizel","Qaz","Elektro","Hibrid","Plug-in Hibrid","Hidrogen","Dizel-Hibrid","Avtomat (AT)","Avtomat (DHT)","Avtomat (Robot)","Avtomat (Variator)","Avtomat (Reduktor)","Mexaniki (MT)","Ön","Arxa","Tam","Video seçilməyib.","Mövcud video saxlanılır.","Elan üçün valyuta seçin.","Bu valyuta elan bazasında qəbul edilmədi.","Avtobus","Avtokran","Dartqı","Fastbek","Fayton","Furqon","Hetçbek (3 qapı)","Hetçbek (4 qapı)","Hetçbek (5 qapı)","Kabriolet","Karvan","Kompakt-Van","Kupe","Kvadrosikl","Liftbek","Limuzin","Mikroavtobus","Mikrovan","Minivan","Moped","Motosiklet","Offroader / SUV (3 qapı)","Offroader / SUV (5 qapı)","Offroader / SUV (açıq)","Pikap (bir yarım kabin)","Pikap (ikiqat kabin)","Pikap (tək kabin)","Qolfkar","Rodster","Sedan","Skuter","Spidster","SUV Kupe","Tarqa","Trisikl","Universal (3 qapı)","Universal (5 qapı)","Van","Yük maşını","Digər","Qaranlıq tema","Bildiriş və səslər","VelozaGo mesaj və bildiriş səsləri","Səs brauzerin icazə və enerji qaydalarına uyğun işləyir.","Məxfilik və təhlükəsizlik","Hesabdan çıx","Nəqliyyat kateqoriyası *","Avtomobil","Su nəqliyyatı","Hava nəqliyyatı","Kənd təsərrüfatı texnikası","Tikinti texnikası","Kommersiya nəqliyyatı","Karavan və digər","Vəziyyət *","Nəqliyyat növü","Video (istəyə bağlı)","Bir video, maksimum 50 MB. MP4 və ya WebM.","Mövcud videonu sil","Elanı yerləşdir","Kəşfet ölkə filtri","🌍 Bütün dünya","Şəkil və ya video ilə 24 saatlıq hekayə paylaşın.","Qısa mətn *","Hekayəniz üçün qısa başlıq yazın","Hekayəni paylaş","Premium nəqliyyat bazarı","Nəqliyyat kateqoriyaları","Məxfilik siyasəti","İstifadə şərtləri","Smayl","Qalereya","Kamera","Məlumatları dəqiq yazın və giriş nöqtəsini xəritədə düzgün yerləşdirin.","Saatla","Yoxdur","Var","Çatdırılma radiusu (km)","Açıqlama / xidmətlər / çatdırılma qeydləri","Loqo seç","Şəkil seçilməyib","Upload progress","Aylıq qiymət hesablanır...","Aktiv məkan hər ay ölkə üzrə təyin edilmiş qiymətlə yenilənir.","Xəritəni sürüşdürərək pini obyektin girişinə gətirin.","Mənim konumum","Xəritədən yer seç","Təmiz xəritə","Saxlanılan məkanlar","Konum gözlənilir...","Marşrut","Təxmini vaxt","Başla","Xəritədə aç","Yeni paylaşım","Paylaşım növü","Foto və ya video","Yalnız video","Mətn","Avtomobil dünyanızdan paylaşın...","Heşteqlər","Mətnə qarışmır. Yazdıqca mövcud heşteqlər və paylaşım sayı göstərilir.","Foto / video (maksimum 5 fayl)","Fayl əlavə et","Lentdə foto və video paylaşa bilərsiniz. Bir paylaşımda maksimum 5 media; şəkillər avtomatik WebP formatına optimallaşdırılır.","Admin panel","Profil statistikası","Takip etdiklərim","Elan sayı","Profil bölmələri","Məzmunlarım","Bəyənilənlər","Məkanlarım","Ödəniş tarixçəsi","Hekayələrim","hekayə","Paylaşımlarım","ümumi paylaşım","Saxlanılan elanlar","Saxlanılan paylaşımlar","Bəyəndiyim elanlar","Bəyəndiyim paylaşımlar","Mənim məkanlarım","Əlavə etdiyiniz ödənişli məkanları idarə edin.","Cari balans və balansa daxil olan/çıxan əməliyyatlar.","Xidmətlər, paketlər və balans artırma sorğularının tarixçəsi.","Əsas","Profil","Elan ver","Ətraflı","Qiymət","Son elanlar","Nə axtardığınızı adi cümlə ilə yazın","Məsələn: 30 minə qədər, 2018-dən yuxarı, avtomat ağ Toyota, kredit olsun.","Uyğun nəticə tapılmadı.","Moderasiya gözləyir","Aktiv","Rədd edildi","Satılıb","Ləğv et","Göndər","Zəng et","WhatsApp","Paylaş","Şikayət","Yaxşı qiymət","Bazar qiymətində","Bazardan yüksək","Paylaşım yarat","Kənd təsərrüfatı","İnşaat texnikası","Kommersiya","Bu gün","Dünən","Onlayn","Oflayn","Şərh yazın...","Davamını oxu","Daha az göstər","Foto / video əlavə et","Video əlavə et","Şəkil əlavə et","Düzəliş et","Redaktə et","Geri","Aç","Daha çox","Bütün dünya","Yeni elanlar","İzləyicilər","İzlə","Yazışmanı sil","Şəkil","Şəkilləri seçin","Profilin məxfiliyi","Gizli hesab","Telefon nömrəmi göstər","WhatsApp nömrəmi göstər","Şəxsi mesaj qəbul et","Məkanımı göstər","Haqqımda bölməsini göstər","Ünvanımı göstər","Video (1 fayl)","Reels yalnız video qəbul edir. MOV/HEVC videolar uyğun MP4 formatına avtomatik çevrilir. Video limiti 50 MB-dır.","Lentdə maksimum 5 foto/video paylaşa bilərsiniz. HEIC/HEIF şəkillər avtomatik WebP formatına çevrilir.","Etibar göstəricisi","Hələ elanınız yoxdur.","Aktiv və ya əvvəlki hekayə yoxdur.","Paylaşım yoxdur.","Qiymət / İl","Satıcı / Açıqlama","Hələ paylaşım yoxdur.","Gizlət","Texniki","Bəyəndiyiniz elan yoxdur.","Bəyəndiyiniz paylaşım yoxdur.","Saxlanılan elan yoxdur.","Saxlanılan paylaşım yoxdur.","Ödəniş tarixçəsi yoxdur.","Saxlanılan məkan yoxdur.","Xəritədə getmək istədiyiniz nöqtəyə toxunun.","Takibi dayandır","Siyahı boşdur.","Tərcümə et","Orijinalı göstər","Yenidən cəhd et","Avtomobil və nəqliyyat","Qida və içki","Mağazalar və alış-veriş","Səhiyyə","Gözəllik və şəxsi qulluq","Otel və yaşayış","Turizm və görməli yerlər","Əyləncə","İdman və fitness","Təhsil","Maliyyə","Dövlət və ictimai xidmət","Peşəkar xidmətlər","Texnologiya və rabitə","Daşınmaz əmlak","Tikinti və sənaye","Logistika və nəqliyyat","Enerji və infrastruktur","Dini məkanlar","Təbiət və açıq məkan","Əgər bu ünvanla hesab varsa, bərpa linki göndərildi. Spam qovluğunu da yoxlayın.","Link etibarsızdır və ya vaxtı bitib. Yeni link alın.","Yeni şifrəni iki dəfə daxil edin.","Şifrələr eyni deyil.","Şifrə yeniləndi. Yeni şifrə ilə daxil olun.","Bir qədər sonra yenidən cəhd edin.","Əməliyyat alınmadı. Bağlantını yoxlayıb yenidən cəhd edin.","Fərqli və daha güclü şifrə seçin.","Link yoxlanılır…","Privacy policy","Privacy and personal data","VelozaGo uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.","Google sign-in","Your chosen provider supplies an account ID, email address and available profile details. VelozaGo uses these to identify your account and create your profile. Your Google photo may appear on your public profile.","Managing your information","You can edit your name, photo and country in your profile. Supabase stores account and authentication data. Cloudflare R2 stores uploaded media. Google profile photos may load directly from Google.","Terms of service","Home","Sign in","User agreement","VelozaGo is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.","Listing and community rules","Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.","Paid services","Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.","Reports and moderation","Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use."],"en":["VelozaGo","Error","Success","Info","just now","min","h","Reset password","Transport and social platform","Unread messages","Copy","Code copied.","Choose photos","Choose video","Choose photo/video","No file selected","ads","Story","VIP listing","Premium listing","Balance top-up","Verified badge","VIP membership","Premium membership","Pending","Approved","Rejected","No matches.","Messaging is unavailable for this account.","Continue","Places","Emojis","Show more","Listings","Select a conversation to start messaging.","Messaging with this user is unavailable.","Verified account","Followers","Following","Blocked","No listings to show right now.","Follow","Following","Block","Unblock","Message","Mark all read","Messaging unavailable.","SOLD","Show my online status and last seen","Comments","Write a comment...","No comments yet.","Example","District, county...","Selections saved.","Form data is automatically saved on this device.","Like","started following you.","liked your listing.","commented on your listing.","People","No results found.","You have no favorite listings.","User not found.","Close","liked your story.","commented on your story.","started following you.","liked your listing.","commented on your listing.","Follow back","Operation in progress. Please wait.","Allow mentions","Share read receipts","Share profile","Join VelozaGo","Copy link","Download QR code","Scan QR code","Switch account","Add account","Try again","Copied","Selected","No results","Point the camera at a profile code","Deleting…","Sign in","Download","Scan","@ Person  ·  & My listing","Unread","Buyers","Sellers","Search messages...","Popular makes","Recent searches","Categories","Settings","Saved","History","Services","Listings","Liked","Continue with Google","or","Feed","Theme","Language","Followers","Following","Release to refresh","Type","Loading listings...","VIP","Used","Add place","Reels","Nearby places","New place","Place / company name *","Main category *","Subcategory *","Region / state *","City / district *","Full address *","Website","Working hours","Opens","Closes","Delivery","Business logo","Photos (max. 8)","Pay and add place","I am here","Find address on map","Entrance point","Place, address, city, district or category","Directory","Source","A platform for vehicle and equipment listings, buying, selling and social sharing.","Light theme","Dark theme","If an account exists, a reset link was sent. Check spam too.","Invalid or expired link. Request a new one.","Enter your new password twice.","Password updated. Sign in with your new password.","Please try again later.","Check your connection and try again.","Choose a different, stronger password.","Checking link…","VelozaGo SMART MARKETPLACE","Free smart search","Post ad","Find a car","Makes","One-tap filter","Location","Price & year","Technical specifications","Additional conditions","Vehicle equipment","Premium and VIP ads come first","Active ads","Favorites","WhatsApp contact","Country","Country *","Region / State","District / Area","All","Select","Min price","Max price","Min year","Max year","Condition","New","Used","Min mileage","Max mileage","Engine min, L","Engine max, L","Min power, hp","Max power, hp","Min seats","Max seats","Max owners","Sort","Newest","Reset","Mileage ↑","Post a vehicle ad","Fill in the details accurately. New ads are reviewed before publication.","Main information","Make *","Model *","Generation","Trim","Year *","Price *","Currency","Technical information","Body type","Color","Fuel","Transmission","Drivetrain","Engine, L","Power, hp","Mileage, km *","Seats","Owners","Market origin","New vehicle","Credit available","Trade-in available","Damaged","Repainted","Equipment","Photos","Minimum 3, maximum 15 photos. Images are optimized before upload.","Seller and description","Phone *","WhatsApp number","Description","Send for review","Describe the vehicle condition, service history and other important information.","Messages","Real-time chat between buyer and seller.","Conversation","VelozaGo messaging","Favorites","Cars you liked and price-drop alerts.","Compare","Compare vehicles","Compare up to 4 ads side by side.","Choose ad","Profile information","My listings","Payment requests","Notifications","Trust","Name","Surname","Phone","Address","About","Save","Sign out","New ad","VelozaGo account","Ads, messages, favorites and premium services in one account.","Sign in","Register","Email","Password","Repeat password","Sign in","Create account","Forgot password?","Home","Reset password","Get a secure link to regain access to your account.","Send link","New password","Repeat","Change password","Back to sign in","24-hour Auto Story","Premium Instagram/WhatsApp-style showcase. It stays active for 24 hours after payment approval.","Photo or video *","Link to an ad","Do not link","Short text","Activation","Manual approval at the first stage","Payment method","Card transfer","Other/manual","Payment note","Submit story request","Loading...","Loading ad...","No messages yet.","User","Sold","Delete","views","Install app","Add VelozaGo to your phone as an app.","Premium car marketplace","The smarter side of the car market.","Buy, sell, compare, analyze prices and contact the seller directly.","Removed from favorites.","Added to favorites.","You can compare up to 4 vehicles.","Added to comparison.","Removed from comparison.","Voice search is not supported in this browser.","Voice was not recognized. Please try again.","Ad not found.","Seller","Private seller","No description added.","Message","Safe purchase","Link copied.","Uploading photos...","Add at least 3 vehicle photos.","Fill in the required fields.","This country/currency is not available in the marketplace.","Ad sent for review.","Ad created and sent for admin review.","Select a photo or video.","Video can be up to 30 MB.","Story created. The payment request is awaiting admin approval.","The story will be active for 24 hours after admin approves the payment.","Profile updated.","Profile photo updated.","You have not posted any listings yet.","Signing in...","Passwords do not match.","Registration completed.","A confirmation link was sent to your email.","Yes","No","An unexpected error occurred.","Search","Search","Advanced filters","Open filters","Close filters","Tap “Compare” on listing cards to add cars here.","Write a message...","City","No payment requests.","No new notifications.","Price ↑","Price ↓","Year ↓","Post story","Auto Stories","24-hour premium showcase","Model","Make","E.g. automatic family SUV under 25k...","District, county, area...","Official dealer / USA / Korea...","Dealer","Inspect the vehicle and documents in person before paying. Report suspicious listings to us.","View listing","Median","Year","Body","Engine","Power","Mileage","Market","iPhone/iPad: Safari → Share → Add to Home Screen.","Payment request sent.","Report sent for admin review.","Mark this listing as sold?","Do you want to delete this listing?","Password reset link was sent by email.","Password updated. You can sign in now.","Balance & payments","Services, top-ups and payment history.","Balance","Top up balance","Payments","Balance activity","No balance activity.","Balance transaction","Enter the amount you want to add","Create request","Top-up request created.","Unblock this user before sending a message.","This user has blocked you. Messaging is unavailable.","Explore","Listings and profiles selected for you.","Make, model, person name...","views","0 ads","Credit","Trade-in","e.g. Camry","e.g. XSE","e.g. XV70","City *","Short premium description of the vehicle","Payment/phone note","Secure payment and balance support","Payment request","The payment method is shown universally. Requests are securely reviewed until online merchant processing is enabled.","USA / Korea / Official dealer...","e.g. G30 / XV70","e.g. XSE / AMG","Voice search","Clear","Petrol","Diesel","Gas/LPG","Electric","Hybrid","Plug-in hybrid","Hydrogen","Diesel hybrid","Automatic (AT)","Automatic (DHT)","Automated manual (Robot)","CVT","Reducer / single-speed","Manual (MT)","Front-wheel drive","Rear-wheel drive","All-wheel drive","No video selected","Existing video will be kept","Select a currency for the listing.","The listing database rejected this currency.","Bus","Mobile crane","Tractor unit","Fastback","Phaeton","Cargo van","Hatchback (3-door)","Hatchback (4-door)","Hatchback (5-door)","Convertible","Caravan","Compact van","Coupe","Quadricycle","Liftback","Limousine","Minibus","Microvan","Minivan","Moped","Motorcycle","SUV (3-door)","SUV (5-door)","Open SUV","Pickup (extended cab)","Pickup (double cab)","Pickup (single cab)","Golf cart","Roadster","Sedan","Scooter","Speedster","SUV Coupe","Targa","Tricycle","Wagon (3-door)","Wagon (5-door)","Van","Truck","Other","Dark theme","Notifications and sounds","VelozaGo message and notification sounds","Sound depends on browser permissions and power settings.","Privacy and security","Sign out","Vehicle category *","Car","Watercraft","Aircraft","Agricultural machinery","Construction machinery","Commercial vehicles","Caravans and more","Condition *","Vehicle type","Video (optional)","One MP4 or WebM video up to 50 MB.","Remove current video","Publish listing","Explore by country","🌍 Worldwide","Share a photo or video story for 24 hours.","Short text *","Enter a short story title","Share story","Premium vehicle marketplace","Vehicle categories","Privacy policy","Terms of service","Emoji","Gallery","Camera","Enter accurate details and mark the entrance on the map.","By hours","No","Yes","Delivery radius (km)","Description, services and delivery notes","Select logo","No image selected","Upload progress","Calculating monthly price…","Active places renew monthly at the rate for the country.","Move the map to place the pin at the entrance.","My location","Choose on map","Clear map","Saved places","Waiting for location…","Route","Estimated time","Start","Open in maps","New post","Post type","Photo or video","Video only","Text","Share your automotive world…","Hashtags","Tags are separate. Matching hashtags and post counts appear as you type.","Photo / video (up to 5 files)","Add file","Share up to 5 photos or videos per post. Images are optimized as WebP.","Admin panel","Profile statistics","Following","Listing count","Profile sections","My content","Likes","My places","Payment history","My stories","story","My posts","total posts","Saved listings","Saved posts","Liked listings","Liked posts","My places","Manage the paid places you added.","Current balance and incoming and outgoing transactions.","History of services, packages and top-up requests.","Home","Profile","Post ad","More filters","Price","Latest listings","Describe the car you want in a sentence","Example: white automatic Toyota under 30k, 2018+, with credit.","No matching results.","Pending review","Active","Rejected","Sold","Cancel","Send","Call","WhatsApp","Share","Report","Good price","Market price","Above market","Create post","Agriculture","Construction equipment","Commercial","Today","Yesterday","Online","Offline","Write a comment…","Read more","Show less","Add photo / video","Add video","Add photo","Edit","Edit","Back","Open","More","Worldwide","New listings","Followers","Follow","Delete conversation","Photo","Choose photos","Profile privacy","Private account","Show phone number","Show WhatsApp number","Allow direct messages","Show location","Show bio","Show address","Video (1 file)","Reels accepts videos only. MOV/HEVC is converted to MP4. Limit 50 MB.","Share up to 5 photos or videos. HEIC/HEIF images are converted to WebP.","Trust score","You have no listings yet.","No current or past stories.","No posts.","Price / Year","Seller / Description","No posts yet.","Hide","Specifications","No liked listings.","No liked posts.","No saved listings.","No saved posts.","No payment history.","No saved places.","Tap your destination on the map.","Unfollow","The list is empty.","Translate","Show original","Retry","Vehicles & transport","Food & drink","Shopping","Healthcare","Beauty & care","Hotels & lodging","Tourism & attractions","Entertainment","Sports & fitness","Education","Finance","Public services","Professional services","Technology & communications","Real estate","Construction & industry","Logistics & transport","Energy & infrastructure","Religious sites","Nature & outdoors","If an account exists, a reset link was sent. Check spam too.","Invalid or expired link. Request a new one.","Enter your new password twice.","Passwords do not match.","Password updated. Sign in with your new password.","Please try again later.","Check your connection and try again.","Choose a different, stronger password.","Checking link…","Privacy policy","Privacy and personal data","VelozaGo uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.","Google sign-in","Your chosen provider supplies an account ID, email address and available profile details. VelozaGo uses these to identify your account and create your profile. Your Google photo may appear on your public profile.","Managing your information","You can edit your name, photo and country in your profile. Supabase stores account and authentication data. Cloudflare R2 stores uploaded media. Google profile photos may load directly from Google.","Terms of service","Home","Sign in","User agreement","VelozaGo is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.","Listing and community rules","Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.","Paid services","Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.","Reports and moderation","Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use."],"ru":["VelozaGo","Ошибка","Готово","Информация","только что","мин","ч","Сброс пароля","Транспортная и социальная платформа","Непрочитанные сообщения","Копировать","Код скопирован.","Выбрать фото","Выбрать видео","Выбрать фото/видео","Файл не выбран","объявл.","История","VIP-объявление","Premium-объявление","Пополнение баланса","Верификация","VIP-подписка","Premium-подписка","Ожидает","Подтверждено","Отклонено","Нет совпадений.","Этому аккаунту нельзя отправить сообщение.","Продолжить","Места","Эмодзи","Показать ещё","Объявления","Выберите диалог, чтобы начать переписку.","Обмен сообщениями с этим пользователем недоступен.","Подтверждённый аккаунт","Подписчики","Подписки","Заблокированные","Сейчас нет объявлений для показа.","Подписаться","Вы подписаны","Заблокировать","Разблокировать","Сообщение","Отметить всё прочитанным","Сообщения недоступны.","ПРОДАНО","Показывать статус в сети и время последнего посещения","Комментарии","Написать комментарий...","Комментариев пока нет.","Например","Район, округ...","Выбор сохранён.","Данные формы автоматически сохраняются на этом устройстве.","Нравится","подписался(ась) на вас.","оценил(а) ваше объявление.","оставил(а) комментарий к объявлению.","Пользователи","Ничего не найдено.","У вас нет избранных объявлений.","Пользователь не найден.","Закрыть","оценил(а) вашу историю.","прокомментировал(а) вашу историю.","подписался(ась) на вас.","оценил(а) ваше объявление.","прокомментировал(а) ваше объявление.","Подписаться в ответ","Операция выполняется. Пожалуйста, подождите.","Разрешить упоминания","Отчёты о прочтении","Поделиться профилем","Присоединяйтесь к VelozaGo","Копировать ссылку","Скачать QR-код","Сканировать QR-код","Сменить аккаунт","Добавить аккаунт","Повторите попытку","Скопировано","Выбрано","Нет результатов","Наведите камеру на QR-код профиля","Удаление…","Войти","Скачать","Сканировать","@ Пользователь  ·  & Моё объявление","Непрочитанные","Покупатели","Продавцы","Поиск сообщений...","Популярные марки","Недавние запросы","Категории","Настройки","Сохранённые","История","Услуги","Объявления","Понравившиеся","Продолжить с Google","или","Лента","Тема","Язык","Подписчики","Подписки","Отпустите для обновления","Тип","Загрузка объявлений...","VIP","Б/у","Добавить место","Reels","Места рядом","Новое место","Название места / компании *","Основная категория *","Подкатегория *","Регион / штат *","Город / район *","Полный адрес *","Сайт","Режим работы","Открытие","Закрытие","Доставка","Логотип бизнеса","Фото (макс. 8)","Оплатить и добавить место","Я здесь","Найти адрес на карте","Точка входа","Место, адрес, город, район или категория","Справочник","Источник","Платформа объявлений о транспорте и технике, купли-продажи и общения.","Светлая тема","Тёмная тема","Если аккаунт существует, ссылка отправлена. Проверьте папку «Спам».","Ссылка недействительна или устарела. Запросите новую.","Введите новый пароль дважды.","Пароль изменён. Войдите с новым паролем.","Повторите попытку позже.","Проверьте соединение и повторите попытку.","Выберите другой, более надёжный пароль.","Проверка ссылки…","VelozaGo УМНЫЙ АВТОРЫНОК","Бесплатный умный поиск","Подать объявление","Найти авто","Марки","Фильтр в одно касание","Местоположение","Цена и год","Технические характеристики","Дополнительные условия","Оснащение автомобиля","Premium и VIP объявления показываются первыми","Активные объявления","Избранное","Связь через WhatsApp","Страна","Страна *","Регион / Штат","Район / Область","Все","Выберите","Цена от","Цена до","Год от","Год до","Состояние","Новый","С пробегом","Пробег от","Пробег до","Двигатель от, л","Двигатель до, л","Мощность от, л.с.","Мощность до, л.с.","Мест от","Мест до","Владельцев до","Сортировка","Сначала новые","Сбросить","Пробег ↑","Подать объявление об автомобиле","Заполните данные точно. Новое объявление сначала отправляется на модерацию.","Основная информация","Марка *","Модель *","Поколение","Комплектация","Год выпуска *","Цена *","Валюта","Технические данные","Тип кузова","Цвет","Топливо","Коробка передач","Привод","Двигатель, л","Мощность, л.с.","Пробег, км *","Количество мест","Количество владельцев","Рынок происхождения","Новый автомобиль","Возможен кредит","Возможен обмен","Есть повреждения","Красился","Оснащение","Фотографии","Минимум 3, максимум 15 фото. Изображения оптимизируются перед загрузкой.","Продавец и описание","Телефон *","Номер WhatsApp","Описание","Отправить на модерацию","Опишите состояние автомобиля, историю обслуживания и другие важные сведения.","Сообщения","Чат в реальном времени между покупателем и продавцом.","Диалог","Чат VelozaGo","Избранное","Избранные авто и уведомления о снижении цены.","Сравнить","Сравнить автомобили","Сравнивайте до 4 объявлений рядом.","Выберите объявление","Данные профиля","Мои объявления","Запросы на оплату","Уведомления","Доверие","Имя","Фамилия","Телефон","Адрес","О себе","Сохранить","Выйти","Новое объявление","Аккаунт VelozaGo","Объявления, сообщения, избранное и премиум-услуги в одном аккаунте.","Вход","Регистрация","Электронная почта","Пароль","Повторите пароль","Войти","Создать аккаунт","Забыли пароль?","Главная","Сбросить пароль","Получите безопасную ссылку для восстановления доступа.","Отправить ссылку","Новый пароль","Повторите","Изменить пароль","Вернуться ко входу","Авто-история на 24 часа","Премиум-витрина в стиле Instagram/WhatsApp. Активна 24 часа после подтверждения оплаты.","Фото или видео *","Привязать к объявлению","Не привязывать","Короткий текст","Активация","На первом этапе ручное подтверждение","Способ оплаты","Перевод на карту","Другое/вручную","Комментарий к оплате","Отправить заявку на историю","Загрузка...","Объявление загружается...","Сообщений пока нет.","Пользователь","Продано","Удалить","просмотров","Установить приложение","Добавьте VelozaGo на телефон как приложение.","Премиум авторынок","Умная сторона авторынка.","Покупайте, продавайте, сравнивайте, анализируйте цены и связывайтесь с продавцом напрямую.","Удалено из избранного.","Добавлено в избранное.","Можно сравнить максимум 4 автомобиля.","Добавлено к сравнению.","Удалено из сравнения.","Этот браузер не поддерживает голосовой поиск.","Речь не распознана. Попробуйте ещё раз.","Объявление не найдено.","Продавец","Частный продавец","Описание не добавлено.","Написать","Безопасная покупка","Ссылка скопирована.","Загрузка фотографий...","Добавьте минимум 3 фотографии автомобиля.","Заполните обязательные поля.","Эта страна/валюта недоступна на площадке.","Объявление отправлено на модерацию.","Объявление создано и отправлено администратору на проверку.","Выберите фото или видео.","Размер видео — не более 30 МБ.","История создана. Заявка на оплату ожидает подтверждения администратора.","История будет активна 24 часа после подтверждения оплаты администратором.","Профиль обновлён.","Фото профиля обновлено.","Вы ещё не разместили объявлений.","Выполняется вход...","Пароли не совпадают.","Регистрация завершена.","Ссылка для подтверждения отправлена на ваш email.","Да","Нет","Произошла непредвиденная ошибка.","Поиск","Найти","Расширенные фильтры","Открыть фильтры","Закрыть фильтры","Нажмите «Сравнить» на карточке объявления, чтобы добавить авто.","Напишите сообщение...","Город","Запросов на оплату нет.","Новых уведомлений нет.","Цена ↑","Цена ↓","Год ↓","Добавить историю","Авто Истории","Премиум-витрина на 24 часа","Модель","Марка","Напр.: семейный SUV автомат до 25 тыс....","Район, округ, область...","Официальный дилер / США / Корея...","Дилер","Перед оплатой лично проверьте автомобиль и документы. Сообщайте нам о подозрительных объявлениях.","Открыть объявление","Медиана","Год","Кузов","Двигатель","Мощность","Пробег","Рынок","iPhone/iPad: Safari → Поделиться → На экран «Домой».","Запрос на оплату отправлен.","Жалоба отправлена на проверку администратору.","Отметить объявление как проданное?","Удалить это объявление?","Ссылка для сброса пароля отправлена на email.","Пароль обновлён. Теперь можно войти.","Баланс и платежи","Услуги, пополнения и история платежей.","Баланс","Пополнить баланс","Платежи","Операции по балансу","Операций по балансу нет.","Операция по балансу","Введите сумму пополнения","Создать заявку","Заявка на пополнение создана.","Сначала разблокируйте пользователя, чтобы отправить сообщение.","Этот пользователь заблокировал вас. Отправка сообщений недоступна.","Обзор","Подобранные для вас объявления и профили.","Марка, модель, имя пользователя...","просм.","0 объявл.","Кредит","Обмен","Напр.: Camry","Напр.: XSE","Напр.: XV70","Город *","Краткое премиум-описание автомобиля","Примечание к оплате/телефону","Безопасная оплата и поддержка баланса","Запрос на оплату","Способ оплаты отображается универсально. До подключения онлайн-эквайринга заявки безопасно проверяются.","США / Корея / Официальный дилер...","Напр.: G30 / XV70","Напр.: XSE / AMG","Голосовой поиск","Очистить","Бензин","Дизель","Газ/LPG","Электро","Гибрид","Plug-in гибрид","Водород","Дизель-гибрид","Автомат (AT)","Автомат (DHT)","Робот","Вариатор","Редуктор","Механика (MT)","Передний","Задний","Полный","Видео не выбрано","Текущее видео будет сохранено","Выберите валюту объявления.","База объявлений отклонила эту валюту.","Автобус","Автокран","Тягач","Фастбек","Фаэтон","Фургон","Хэтчбек (3 дв.)","Хэтчбек (4 дв.)","Хэтчбек (5 дв.)","Кабриолет","Караван","Компактвэн","Купе","Квадрицикл","Лифтбек","Лимузин","Микроавтобус","Микровэн","Минивэн","Мопед","Мотоцикл","Внедорожник / SUV (3 дв.)","Внедорожник / SUV (5 дв.)","Открытый внедорожник","Пикап (полуторная кабина)","Пикап (двойная кабина)","Пикап (одинарная кабина)","Гольф-кар","Родстер","Седан","Скутер","Спидстер","SUV Купе","Тарга","Трицикл","Универсал (3 дв.)","Универсал (5 дв.)","Вэн","Грузовик","Другое","Тёмная тема","Уведомления и звуки","Звуки сообщений и уведомлений VelozaGo","Звук зависит от разрешений браузера и настроек энергосбережения.","Конфиденциальность и безопасность","Выйти","Категория транспорта *","Автомобиль","Водный транспорт","Воздушный транспорт","Сельхозтехника","Строительная техника","Коммерческий транспорт","Автодома и другое","Состояние *","Тип транспорта","Видео (необязательно)","Одно видео MP4 или WebM до 50 МБ.","Удалить текущее видео","Опубликовать объявление","Фильтр по стране","🌍 Весь мир","Поделитесь историей с фото или видео на 24 часа.","Краткий текст *","Введите заголовок истории","Поделиться историей","Премиальный рынок транспорта","Категории транспорта","Политика конфиденциальности","Условия использования","Эмодзи","Галерея","Камера","Укажите точные данные и отметьте вход на карте.","По часам","Нет","Да","Радиус доставки (км)","Описание, услуги и условия доставки","Выбрать логотип","Фото не выбрано","Ход загрузки","Расчёт стоимости за месяц…","Активные места продлеваются ежемесячно по тарифу страны.","Переместите карту, чтобы отметить вход.","Моё местоположение","Выбрать на карте","Очистить карту","Сохранённые места","Определение местоположения…","Маршрут","Расчётное время","Начать","Открыть на карте","Новая публикация","Тип публикации","Фото или видео","Только видео","Текст","Расскажите о своём автомире…","Хештеги","Теги вводятся отдельно. При вводе появятся хештеги и число публикаций.","Фото / видео (до 5 файлов)","Добавить файл","До 5 фото или видео в публикации. Фото преобразуются в WebP.","Панель управления","Статистика профиля","Подписки","Число объявлений","Разделы профиля","Мои материалы","Понравившиеся","Мои места","История платежей","Мои истории","история","Мои публикации","всего публикаций","Сохранённые объявления","Сохранённые публикации","Понравившиеся объявления","Понравившиеся публикации","Мои места","Управляйте добавленными платными местами.","Текущий баланс, поступления и расходы.","История услуг, пакетов и заявок на пополнение.","Главная","Профиль","Подать объявление","Фильтры","Цена","Новые объявления","Опишите нужный автомобиль обычной фразой","Например: белая Toyota автомат до 30 тыс., от 2018 года, в кредит.","Подходящих результатов нет.","На модерации","Активно","Отклонено","Продано","Отмена","Отправить","Позвонить","WhatsApp","Поделиться","Пожаловаться","Хорошая цена","Рыночная цена","Выше рынка","Создать публикацию","Сельхозтехника","Строительная техника","Коммерческий транспорт","Сегодня","Вчера","В сети","Не в сети","Напишите комментарий…","Читать далее","Свернуть","Добавить фото / видео","Добавить видео","Добавить фото","Изменить","Изменить","Назад","Открыть","Ещё","Весь мир","Новые объявления","Подписчики","Подписаться","Удалить переписку","Фото","Выберите фото","Конфиденциальность профиля","Закрытый аккаунт","Показывать номер телефона","Показывать номер WhatsApp","Разрешить личные сообщения","Показывать местоположение","Показывать раздел «О себе»","Показывать адрес","Видео (1 файл)","Только видео до 50 МБ. MOV/HEVC преобразуется в MP4.","До 5 фото или видео. Изображения HEIC/HEIF преобразуются в WebP.","Рейтинг доверия","У вас пока нет объявлений.","Нет активных или прошлых историй.","Нет публикаций.","Цена / Год","Продавец / Описание","Публикаций пока нет.","Скрыть","Характеристики","Нет понравившихся объявлений.","Нет понравившихся публикаций.","Нет сохранённых объявлений.","Нет сохранённых публикаций.","Нет истории платежей.","Нет сохранённых мест.","Выберите пункт назначения на карте.","Отписаться","Список пуст.","Перевести","Показать оригинал","Повторить","Авто и транспорт","Еда и напитки","Магазины","Здравоохранение","Красота и уход","Отели и жильё","Туризм и достопримечательности","Развлечения","Спорт и фитнес","Образование","Финансы","Госуслуги","Профессиональные услуги","Технологии и связь","Недвижимость","Строительство и промышленность","Логистика и транспорт","Энергия и инфраструктура","Религиозные объекты","Природа и отдых","Если аккаунт существует, ссылка отправлена. Проверьте папку «Спам».","Ссылка недействительна или устарела. Запросите новую.","Введите новый пароль дважды.","Пароли не совпадают.","Пароль изменён. Войдите с новым паролем.","Повторите попытку позже.","Проверьте соединение и повторите попытку.","Выберите другой, более надёжный пароль.","Проверка ссылки…","Privacy policy","Privacy and personal data","VelozaGo uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.","Google sign-in","Your chosen provider supplies an account ID, email address and available profile details. VelozaGo uses these to identify your account and create your profile. Your Google photo may appear on your public profile.","Managing your information","You can edit your name, photo and country in your profile. Supabase stores account and authentication data. Cloudflare R2 stores uploaded media. Google profile photos may load directly from Google.","Terms of service","Home","Sign in","User agreement","VelozaGo is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.","Listing and community rules","Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.","Paid services","Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.","Reports and moderation","Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use."],"tr":["VelozaGo","Hata","Başarılı","Bilgi","az önce","dk","sa","Şifre yenile","Ulaşım ve sosyal platform","Okunmamış mesajlar","Kopyala","Kod kopyalandı.","Fotoğraf seç","Video seç","Fotoğraf/video seç","Dosya seçilmedi","ilan","Hikâye","VIP ilan","Premium ilan","Bakiye yükleme","Doğrulama","VIP üyelik","Premium üyelik","Bekliyor","Onaylandı","Reddedildi","Sonuç bulunamadı.","Bu hesaba mesaj gönderilemiyor.","Devam et","Mekanlar","Emojiler","Daha fazla göster","İlanlar","Mesajlaşmak için bir konuşma seçin.","Bu kullanıcıyla mesajlaşma kullanılamıyor.","Doğrulanmış hesap","Takipçiler","Takip edilenler","Engellenenler","Şu anda gösterilecek ilan yok.","Takip et","Takip ediliyor","Engelle","Engeli kaldır","Mesaj","Tümünü okundu yap","Mesaj gönderilemiyor.","SATILDI","Çevrimiçi durumumu ve son görülmemi göster","Yorumlar","Yorum yaz...","Henüz yorum yok.","Örnek","İlçe, bölge...","Seçimler kaydedildi.","Form bilgileri bu cihazda otomatik kaydedilir.","Beğen","sizi takip etmeye başladı.","ilanınızı beğendi.","ilanınıza yorum yaptı.","Kullanıcılar","Sonuç bulunamadı.","Favori ilanınız yok.","Kullanıcı bulunamadı.","Kapat","hikayenizi beğendi.","hikayenize yorum yaptı.","sizi takip etmeye başladı.","ilanınızı beğendi.","ilanınıza yorum yaptı.","Geri takip et","İşlem devam ediyor. Lütfen bekleyin.","Benden bahsedilmesine izin ver","Okundu bilgisini paylaş","Profili paylaş","VelozaGo’ya katıl","Bağlantıyı kopyala","QR kodunu indir","QR kodunu tara","Hesap değiştir","Hesap ekle","Tekrar dene","Kopyalandı","Seçilen","Sonuç yok","Kamerayı profil koduna yönelt","Siliniyor…","Giriş yap","İndir","Tara","@ Kullanıcı  ·  & İlanım","Okunmamış","Alıcılar","Satıcılar","Mesajlarda ara...","Popüler markalar","Son aramalar","Kategoriler","Ayarlar","Kaydedilenler","Geçmiş","Hizmetler","İlan","Beğenilenler","Google ile devam et","veya","Akış","Tema","Dil","Takipçiler","Takip","Yenilemek için bırak","Tür","İlanlar yükleniyor...","VIP","İkinci el","Mekan ekle","Reels","Yakındaki mekanlar","Yeni mekan","Mekan / şirket adı *","Ana kategori *","Alt kategori *","Bölge / eyalet *","Şehir / ilçe *","Tam adres *","Web sitesi","Çalışma saatleri","Açılış","Kapanış","Teslimat","İşletme logosu","Fotoğraflar (en fazla 8)","Öde ve mekanı ekle","Buradayım","Adresi haritada bul","Giriş noktası","Mekan, adres, şehir, ilçe veya kategori","Rehber","Kaynak","Taşıt ve ekipman ilanları, alım satım ve sosyal paylaşım platformu.","Açık tema","Koyu tema","Hesap varsa bağlantı gönderildi. Spam klasörünü de kontrol edin.","Bağlantı geçersiz veya süresi dolmuş. Yenisini isteyin.","Yeni şifrenizi iki kez girin.","Şifre güncellendi. Yeni şifrenizle giriş yapın.","Daha sonra tekrar deneyin.","Bağlantınızı kontrol edip tekrar deneyin.","Farklı ve daha güçlü bir şifre seçin.","Bağlantı kontrol ediliyor…","VelozaGo AKILLI OTOMOBİL PAZARI","Ücretsiz akıllı arama","İlan ver","Araç bul","Markalar","Tek dokunuşla filtre","Konum","Fiyat ve yıl","Teknik özellikler","Ek koşullar","Araç donanımı","Premium ve VIP ilanlar önce gösterilir","Aktif ilanlar","Favoriler","WhatsApp iletişimi","Ülke","Ülke *","Bölge / Eyalet","İlçe / Bölge","Tümü","Seçin","Min fiyat","Maks fiyat","Min yıl","Maks yıl","Durum","Yeni","İkinci el","Min km","Maks kilometre","Motor min, L","Motor maks, L","Min güç, bg","Maks güç, bg","Min koltuk","Maks koltuk","Maks sahip","Sırala","En yeni","Sıfırla","Kilometre ↑","Araç ilanı ver","Bilgileri doğru doldurun. Yeni ilan önce moderasyona gönderilir.","Temel bilgiler","Marka *","Model *","Nesil","Donanım paketi","Model yılı *","Fiyat *","Para birimi","Teknik bilgiler","Kasa tipi","Renk","Yakıt","Şanzıman","Çekiş","Motor, L","Güç, hp","Kilometre, km *","Koltuk sayısı","Sahip sayısı","Pazar menşei","Yeni araç","Kredi mümkün","Takas mümkün","Hasarlı","Boyalı","Donanım","Fotoğraflar","En az 3, en fazla 15 fotoğraf. Görseller yüklemeden önce optimize edilir.","Satıcı ve açıklama","Telefon *","WhatsApp numarası","Açıklama","Moderasyona gönder","Aracın durumunu, servis geçmişini ve diğer önemli bilgileri yazın.","Mesajlar","Alıcı ve satıcı arasında gerçek zamanlı mesajlaşma.","Sohbet","VelozaGo mesajlaşma","Favoriler","Beğendiğiniz araçlar ve fiyat düşüş bildirimleri.","Karşılaştır","Araçları karşılaştır","En fazla 4 ilanı yan yana karşılaştırın.","İlan seç","Profil bilgileri","İlanlarım","Ödeme talepleri","Bildirimler","Güven","Ad","Soyad","Telefon","Adres","Hakkında","Kaydet","Çıkış","Yeni ilan","VelozaGo hesabı","İlanlar, mesajlar, favoriler ve premium hizmetler tek hesapta.","Giriş","Kayıt","E-posta","Şifre","Şifre tekrar","Giriş yap","Hesap oluştur","Şifrenizi mi unuttunuz?","Ana sayfa","Şifreyi yenile","Hesabınıza yeniden erişmek için güvenli bağlantı alın.","Bağlantı gönder","Yeni şifre","Tekrar","Şifreyi değiştir","Girişe dön","24 saatlik Oto Hikaye","Instagram/WhatsApp tarzı premium vitrin. Ödeme onayından sonra 24 saat aktif kalır.","Fotoğraf veya video *","İlana bağla","İlana bağlama","Kısa metin","Aktivasyon","İlk aşamada manuel onay","Ödeme yöntemi","Karta havale","Diğer/manuel","Ödeme notu","Hikaye talebi gönder","Yükleniyor...","İlan yükleniyor...","Henüz mesaj yok.","Kullanıcı","Satıldı","Sil","görüntüleme","Uygulamayı yükle","VelozaGo uygulamasını telefonunuza ekleyin.","Premium otomobil pazarı","Otomobil pazarının akıllı tarafı.","Al, sat, karşılaştır, fiyatı analiz et ve satıcıyla doğrudan iletişime geç.","Favorilerden çıkarıldı.","Favorilere eklendi.","En fazla 4 araç karşılaştırılabilir.","Karşılaştırmaya eklendi.","Karşılaştırmadan çıkarıldı.","Bu tarayıcı sesli aramayı desteklemiyor.","Ses algılanamadı. Tekrar deneyin.","İlan bulunamadı.","Satıcı","Bireysel satıcı","Açıklama eklenmemiş.","Mesaj yaz","Güvenli alışveriş","Bağlantı kopyalandı.","Fotoğraflar yükleniyor...","En az 3 araç fotoğrafı ekleyin.","Zorunlu alanları doldurun.","Bu ülke/para birimi pazarda kullanılamıyor.","İlan moderasyona gönderildi.","İlan oluşturuldu ve yönetici incelemesine gönderildi.","Fotoğraf veya video seçin.","Video en fazla 30 MB olabilir.","Hikaye oluşturuldu. Ödeme talebi yönetici onayını bekliyor.","Yönetici ödemeyi onayladıktan sonra hikaye 24 saat aktif olacaktır.","Profil güncellendi.","Profil fotoğrafı güncellendi.","Henüz ilan vermediniz.","Giriş yapılıyor...","Şifreler eşleşmiyor.","Kayıt tamamlandı.","E-posta adresinize doğrulama bağlantısı gönderildi.","Evet","Hayır","Beklenmeyen bir hata oluştu.","Arama","Ara","Gelişmiş filtreler","Filtreleri aç","Filtreleri kapat","Araç eklemek için ilan kartındaki “Karşılaştır” düğmesine dokunun.","Mesaj yazın...","Şehir","Ödeme talebi yok.","Yeni bildirim yok.","Fiyat ↑","Fiyat ↓","Yıl ↓","Hikaye ekle","Oto Hikayeler","24 saatlik premium vitrin","Model","Marka","Örn: 25 bin altı aile için otomatik SUV...","İlçe, bölge...","Yetkili bayi / ABD / Kore...","Bayi","Ödeme yapmadan önce aracı ve belgeleri yerinde kontrol edin. Şüpheli ilanları bize bildirin.","İlanı gör","Medyan","Yıl","Kasa","Motor","Güç","Kilometre","Pazar","iPhone/iPad: Safari → Paylaş → Ana Ekrana Ekle.","Ödeme talebi gönderildi.","Şikayet yönetici incelemesine gönderildi.","Bu ilan satıldı olarak işaretlensin mi?","Bu ilanı silmek istiyor musunuz?","Şifre yenileme bağlantısı e-postaya gönderildi.","Şifre güncellendi. Şimdi giriş yapabilirsiniz.","Bakiye ve ödemeler","Hizmetler, bakiye yüklemeleri ve ödeme geçmişi.","Bakiye","Bakiye yükle","Ödemeler","Bakiye hareketleri","Bakiye hareketi yok.","Bakiye işlemi","Eklemek istediğiniz tutarı girin","Talep oluştur","Bakiye yükleme talebi oluşturuldu.","Mesaj göndermek için önce bu kullanıcının engelini kaldırın.","Bu kullanıcı sizi engelledi. Mesaj gönderilemez.","Keşfet","Sizin için seçilen ilanlar ve profiller.","Marka, model, kişi adı...","görüntüleme","0 ilan","Kredi","Takas","Örn: Camry","Örn: XSE","Örn: XV70","Şehir *","Araç için kısa premium tanıtım","Ödeme/telefon notu","Güvenli ödeme ve bakiye desteği","Ödeme talebi","Ödeme yöntemi evrensel gösterilir. Online merchant entegrasyonu açılana kadar talepler güvenli biçimde kontrol edilir.","ABD / Kore / Yetkili bayi...","Örn: G30 / XV70","Örn: XSE / AMG","Sesli ara","Temizle","Benzin","Dizel","LPG/Gaz","Elektrik","Hibrit","Plug-in hibrit","Hidrojen","Dizel hibrit","Otomatik (AT)","Otomatik (DHT)","Robotik","CVT","Redüktör","Manuel (MT)","Önden çekiş","Arkadan çekiş","Dört çeker","Video seçilmedi","Mevcut video korunacak","İlan için para birimi seçin.","İlan veritabanı bu para birimini kabul etmedi.","Otobüs","Mobil vinç","Çekici","Fastback","Fayton","Panelvan","Hatchback (3 kapı)","Hatchback (4 kapı)","Hatchback (5 kapı)","Cabrio","Karavan","Kompakt van","Coupe","Quadricycle","Liftback","Limuzin","Minibüs","Microvan","Minivan","Moped","Motosiklet","SUV (3 kapı)","SUV (5 kapı)","Açık SUV","Pickup (uzatılmış kabin)","Pickup (çift kabin)","Pickup (tek kabin)","Golf aracı","Roadster","Sedan","Scooter","Speedster","SUV Coupe","Targa","Tricycle","Station wagon (3 kapı)","Station wagon (5 kapı)","Van","Kamyon","Diğer","Koyu tema","Bildirimler ve sesler","VelozaGo mesaj ve bildirim sesleri","Ses, tarayıcı izinlerine ve güç ayarlarına bağlıdır.","Gizlilik ve güvenlik","Çıkış yap","Araç kategorisi *","Otomobil","Deniz taşıtları","Hava taşıtları","Tarım makineleri","İş makineleri","Ticari araçlar","Karavan ve diğerleri","Durum *","Araç türü","Video (isteğe bağlı)","En fazla 50 MB boyutunda bir MP4 veya WebM video.","Mevcut videoyu sil","İlanı yayınla","Keşfet ülke filtresi","🌍 Tüm dünya","24 saatlik fotoğraf veya video hikâyesi paylaşın.","Kısa metin *","Hikâyeniz için kısa bir başlık yazın","Hikâyeyi paylaş","Premium araç pazarı","Araç kategorileri","Gizlilik politikası","Kullanım koşulları","Emoji","Galeri","Kamera","Bilgileri doğru girin ve girişi haritada işaretleyin.","Saatlere göre","Yok","Var","Teslimat yarıçapı (km)","Açıklama, hizmetler ve teslimat notları","Logo seç","Görsel seçilmedi","Yükleme durumu","Aylık ücret hesaplanıyor…","Aktif mekânlar her ay ülke tarifesine göre yenilenir.","İşareti girişe getirmek için haritayı kaydırın.","Konumum","Haritadan seç","Haritayı temizle","Kaydedilen mekânlar","Konum bekleniyor…","Rota","Tahmini süre","Başla","Haritada aç","Yeni gönderi","Gönderi türü","Fotoğraf veya video","Yalnızca video","Metin","Otomobil dünyanızı paylaşın…","Etiketler","Etiketler ayrıdır. Yazarken eşleşen etiketler ve gönderi sayıları gösterilir.","Fotoğraf / video (en fazla 5 dosya)","Dosya ekle","Gönderi başına en fazla 5 fotoğraf veya video ekleyin. Görseller WebP biçimine dönüştürülür.","Yönetim paneli","Profil istatistikleri","Takip ettiklerim","İlan sayısı","Profil bölümleri","İçeriklerim","Beğenilenler","Mekânlarım","Ödeme geçmişi","Hikâyelerim","hikâye","Gönderilerim","toplam gönderi","Kaydedilen ilanlar","Kaydedilen gönderiler","Beğendiğim ilanlar","Beğendiğim gönderiler","Mekânlarım","Eklediğiniz ücretli mekânları yönetin.","Güncel bakiye, gelir ve giderler.","Hizmet, paket ve bakiye yükleme taleplerinin geçmişi.","Ana Sayfa","Profil","İlan Ver","Detaylı Filtre","Fiyat","Yeni İlanlar","Aradığınız aracı normal bir cümleyle yazın","Örnek: 30 bin altı, 2018 üstü, beyaz otomatik Toyota, kredi olsun.","Uygun sonuç bulunamadı.","İncelemede","Aktif","Reddedildi","Satıldı","İptal","Gönder","Ara","WhatsApp","Paylaş","Şikayet Et","İyi fiyat","Piyasa fiyatı","Piyasanın üstünde","Gönderi oluştur","Tarım makineleri","İş makineleri","Ticari araçlar","Bugün","Dün","Çevrimiçi","Çevrimdışı","Yorum yazın…","Devamını oku","Daha az göster","Fotoğraf / video ekle","Video ekle","Fotoğraf ekle","Düzenle","Düzenle","Geri","Aç","Daha fazla","Tüm dünya","Yeni ilanlar","Takipçiler","Takip et","Sohbeti sil","Fotoğraf","Fotoğrafları seçin","Profil gizliliği","Gizli hesap","Telefon numaramı göster","WhatsApp numaramı göster","Özel mesajlara izin ver","Konumumu göster","Hakkımda bölümünü göster","Adresimi göster","Video (1 dosya)","Reels yalnızca video kabul eder. MOV/HEVC, MP4 biçimine dönüştürülür. Sınır 50 MB.","En fazla 5 fotoğraf veya video paylaşın. HEIC/HEIF görselleri WebP biçimine dönüştürülür.","Güven puanı","Henüz ilanınız yok.","Aktif veya geçmiş hikâye yok.","Gönderi yok.","Fiyat / Yıl","Satıcı / Açıklama","Henüz gönderi yok.","Gizle","Teknik bilgiler","Beğendiğiniz ilan yok.","Beğendiğiniz gönderi yok.","Kayıtlı ilan yok.","Kayıtlı gönderi yok.","Ödeme geçmişi yok.","Kayıtlı yer yok.","Haritada hedefe dokunun.","Takibi bırak","Liste boş.","Çevir","Orijinali göster","Tekrar dene","Araç ve ulaşım","Yeme içme","Alışveriş","Sağlık","Güzellik ve bakım","Otel ve konaklama","Turizm ve gezilecek yerler","Eğlence","Spor ve fitness","Eğitim","Finans","Kamu hizmetleri","Profesyonel hizmetler","Teknoloji ve iletişim","Emlak","İnşaat ve sanayi","Lojistik ve ulaşım","Enerji ve altyapı","İbadet yerleri","Doğa ve açık hava","Hesap varsa bağlantı gönderildi. Spam klasörünü de kontrol edin.","Bağlantı geçersiz veya süresi dolmuş. Yenisini isteyin.","Yeni şifrenizi iki kez girin.","Şifreler eşleşmiyor.","Şifre güncellendi. Yeni şifrenizle giriş yapın.","Daha sonra tekrar deneyin.","Bağlantınızı kontrol edip tekrar deneyin.","Farklı ve daha güçlü bir şifre seçin.","Bağlantı kontrol ediliyor…","Privacy policy","Privacy and personal data","VelozaGo uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.","Google sign-in","Your chosen provider supplies an account ID, email address and available profile details. VelozaGo uses these to identify your account and create your profile. Your Google photo may appear on your public profile.","Managing your information","You can edit your name, photo and country in your profile. Supabase stores account and authentication data. Cloudflare R2 stores uploaded media. Google profile photos may load directly from Google.","Terms of service","Home","Sign in","User agreement","VelozaGo is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.","Listing and community rules","Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.","Paid services","Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.","Reports and moderation","Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use."],"ka":["VelozaGo","შეცდომა","წარმატება","ინფორმაცია","ახლახან","წთ","სთ","პაროლის აღდგენა","ტრანსპორტისა და სოციალური პლატფორმა","წაუკითხავი შეტყობინებები","კოპირება","კოდი დაკოპირდა.","ფოტოების არჩევა","ვიდეოს არჩევა","ფოტო/ვიდეოს არჩევა","ფაილი არ არის არჩეული","განცხ.","ისტორია","VIP განცხადება","Premium განცხადება","ბალანსის შევსება","ვერიფიკაცია","VIP წევრობა","Premium წევრობა","მოლოდინში","დადასტურებულია","უარყოფილია","შედეგი ვერ მოიძებნა.","ამ ანგარიშზე შეტყობინებას ვერ გაგზავნით.","გაგრძელება","ადგილები","ემოჯი","მეტის ჩვენება","განცხადებები","მიმოწერისთვის აირჩიეთ საუბარი.","ამ მომხმარებელთან მიმოწერა მიუწვდომელია.","ვერიფიცირებული ანგარიში","გამომწერები","გამოწერები","დაბლოკილები","ამჟამად საჩვენებელი განცხადება არ არის.","გამოწერა","გამოწერილი","დაბლოკვა","განბლოკვა","შეტყობინება","ყველას წაკითხულად მონიშვნა","შეტყობინებები მიუწვდომელია.","გაყიდულია","ონლაინ სტატუსისა და ბოლო აქტივობის ჩვენება","კომენტარები","დაწერეთ კომენტარი...","კომენტარები ჯერ არ არის.","მაგალითად","რაიონი, ოლქი...","არჩევანი შენახულია.","ფორმის მონაცემები ავტომატურად ინახება ამ მოწყობილობაზე.","მოწონება","გამოგიწერათ.","მოიწონა თქვენი განცხადება.","დააკომენტარა თქვენი განცხადება.","მომხმარებლები","შედეგი ვერ მოიძებნა.","რჩეული განცხადებები არ გაქვთ.","მომხმარებელი ვერ მოიძებნა.","დახურვა","მოიწონა თქვენი ისტორია.","დააკომენტარა თქვენი ისტორია.","გამოგიწერათ.","მოიწონა თქვენი განცხადება.","დააკომენტარა თქვენი განცხადება.","საპასუხო გამოწერა","ოპერაცია მიმდინარეობს. გთხოვთ, დაელოდოთ.","ხსენების დაშვება","წაკითხვის სტატუსის გაზიარება","პროფილის გაზიარება","შემოგვიერთდი VelozaGo-ზე","ბმულის კოპირება","QR კოდის ჩამოტვირთვა","QR კოდის სკანირება","ანგარიშის შეცვლა","ანგარიშის დამატება","სცადე ხელახლა","დაკოპირდა","არჩეულია","შედეგი არ არის","მიმართე კამერა პროფილის კოდისკენ","იშლება…","შესვლა","ჩამოტვირთვა","სკანირება","@ მომხმარებელი  ·  & ჩემი განცხადება","წაუკითხავი","მყიდველები","გამყიდველები","შეტყობინებებში ძებნა...","პოპულარული ბრენდები","ბოლო ძიებები","კატეგორიები","პარამეტრები","შენახული","ისტორია","სერვისები","განცხადებები","მოწონებული","Google-ით გაგრძელება","ან","ლენტა","თემა","ენა","გამომწერები","გამოწერები","გასაახლებლად გაუშვით","ტიპი","განცხადებები იტვირთება...","VIP","მეორადი","ადგილის დამატება","Reels","ახლო ადგილები","ახალი ადგილი","ადგილის / კომპანიის სახელი *","მთავარი კატეგორია *","ქვეკატეგორია *","რეგიონი / შტატი *","ქალაქი / რაიონი *","სრული მისამართი *","ვებსაიტი","სამუშაო რეჟიმი","გახსნა","დახურვა","მიტანა","ბიზნეს ლოგო","ფოტოები (მაქს. 8)","გადახდა და ადგილის დამატება","აქ ვარ","მისამართის რუკაზე პოვნა","შესასვლელი წერტილი","ადგილი, მისამართი, ქალაქი, რაიონი ან კატეგორია","კატალოგი","წყარო","ტრანსპორტისა და ტექნიკის განცხადებების, ყიდვა-გაყიდვისა და სოციალური გაზიარების პლატფორმა.","ღია თემა","მუქი თემა","თუ ანგარიში არსებობს, ბმული გაიგზავნა. შეამოწმეთ სპამიც.","ბმული არასწორია ან ვადაგასულია. მოითხოვეთ ახალი.","ორჯერ შეიყვანეთ ახალი პაროლი.","პაროლი განახლდა. შედით ახალი პაროლით.","მოგვიანებით სცადეთ.","შეამოწმეთ კავშირი და სცადეთ ხელახლა.","აირჩიეთ სხვა, უფრო ძლიერი პაროლი.","ბმული მოწმდება…","VelozaGo ჭკვიანი ავტობაზარი","უფასო ჭკვიანი ძებნა","განცხადების დამატება","ავტომობილის პოვნა","ბრენდები","ფილტრი ერთი შეხებით","მდებარეობა","ფასი და წელი","ტექნიკური მახასიათებლები","დამატებითი პირობები","ავტომობილის აღჭურვილობა","Premium და VIP განცხადებები პირველ რიგში ჩანს","აქტიური განცხადებები","რჩეულები","WhatsApp კავშირი","ქვეყანა","ქვეყანა *","რეგიონი / შტატი","რაიონი / რეგიონი","ყველა","აირჩიეთ","მინ. ფასი","მაქს. ფასი","მინ. წელი","მაქს. წელი","მდგომარეობა","ახალი","მეორადი","მინ. გარბენი","მაქს. გარბენი","ძრავი მინ, ლ","ძრავი მაქს, ლ","მინ. სიმძლავრე, ცხ.ძ.","მაქს. სიმძლავრე, ცხ.ძ.","მინ. ადგილი","მაქს. ადგილი","მაქს. მფლობელი","დალაგება","უახლესი","გასუფთავება","გარბენი ↑","ავტომობილის განცხადების დამატება","შეავსეთ ინფორმაცია ზუსტად. ახალი განცხადება ჯერ მოდერაციაზე იგზავნება.","ძირითადი ინფორმაცია","ბრენდი *","მოდელი *","თაობა","კომპლექტაცია","გამოშვების წელი *","ფასი *","ვალუტა","ტექნიკური ინფორმაცია","ძარის ტიპი","ფერი","საწვავი","გადაცემათა კოლოფი","ამძრავი","ძრავა, ლ","სიმძლავრე, ცხ.ძ.","გარბენი, კმ *","ადგილების რაოდენობა","მფლობელების რაოდენობა","ბაზრის წარმოშობა","ახალი ავტომობილი","კრედიტი შესაძლებელია","გაცვლა შესაძლებელია","დაზიანებულია","შეღებილია","აღჭურვილობა","ფოტოები","მინიმუმ 3, მაქსიმუმ 15 ფოტო. სურათები ატვირთვამდე ოპტიმიზდება.","გამყიდველი და აღწერა","ტელეფონი *","WhatsApp ნომერი","აღწერა","მოდერაციაზე გაგზავნა","აღწერეთ ავტომობილის მდგომარეობა, სერვისის ისტორია და სხვა მნიშვნელოვანი ინფორმაცია.","შეტყობინებები","რეალურ დროში ჩატი მყიდველსა და გამყიდველს შორის.","საუბარი","VelozaGo მიმოწერა","რჩეულები","რჩეული ავტომობილები და ფასის შემცირების შეტყობინებები.","შედარება","ავტომობილების შედარება","შეადარეთ მაქსიმუმ 4 განცხადება გვერდიგვერდ.","აირჩიეთ განცხადება","პროფილის ინფორმაცია","ჩემი განცხადებები","გადახდის მოთხოვნები","შეტყობინებები","ნდობა","სახელი","გვარი","ტელეფონი","მისამართი","შესახებ","შენახვა","გასვლა","ახალი განცხადება","VelozaGo ანგარიში","განცხადებები, შეტყობინებები, რჩეულები და პრემიუმ სერვისები ერთ ანგარიშში.","შესვლა","რეგისტრაცია","ელფოსტა","პაროლი","გაიმეორეთ პაროლი","შესვლა","ანგარიშის შექმნა","დაგავიწყდათ პაროლი?","მთავარი","პაროლის აღდგენა","მიიღეთ უსაფრთხო ბმული ანგარიშზე წვდომის აღსადგენად.","ბმულის გაგზავნა","ახალი პაროლი","გაიმეორეთ","პაროლის შეცვლა","შესვლაზე დაბრუნება","24-საათიანი ავტო ისტორია","Instagram/WhatsApp-ის სტილის პრემიუმ ვიტრინა. გადახდის დადასტურების შემდეგ 24 საათი აქტიურია.","ფოტო ან ვიდეო *","განცხადებასთან დაკავშირება","არ დააკავშირო","მოკლე ტექსტი","აქტივაცია","პირველ ეტაპზე ხელით დადასტურება","გადახდის მეთოდი","ბარათზე გადარიცხვა","სხვა/ხელით","გადახდის შენიშვნა","ისტორიის მოთხოვნის გაგზავნა","იტვირთება...","განცხადება იტვირთება...","შეტყობინებები ჯერ არ არის.","მომხმარებელი","გაყიდულია","წაშლა","ნახვა","აპის დაყენება","დაამატეთ VelozaGo ტელეფონში აპის სახით.","პრემიუმ ავტომობილების ბაზარი","ავტობაზრის ჭკვიანი მხარე.","იყიდეთ, გაყიდეთ, შეადარეთ, გააანალიზეთ ფასი და პირდაპირ დაუკავშირდით გამყიდველს.","რჩეულებიდან წაიშალა.","რჩეულებში დაემატა.","შესაძლებელია მაქსიმუმ 4 ავტომობილის შედარება.","შედარებაში დაემატა.","შედარებიდან წაიშალა.","ამ ბრაუზერში ხმოვანი ძიება არ არის მხარდაჭერილი.","ხმა ვერ ამოიცნო. სცადეთ კიდევ ერთხელ.","განცხადება ვერ მოიძებნა.","გამყიდველი","კერძო გამყიდველი","აღწერა არ არის დამატებული.","მიწერა","უსაფრთხო ყიდვა","ბმული დაკოპირდა.","ფოტოები იტვირთება...","დაამატეთ ავტომობილის მინიმუმ 3 ფოტო.","შეავსეთ სავალდებულო ველები.","ეს ქვეყანა/ვალუტა ბაზარზე ხელმისაწვდომი არ არის.","განცხადება გაიგზავნა მოდერაციაზე.","განცხადება შეიქმნა და ადმინისტრატორის შემოწმებაზე გაიგზავნა.","აირჩიეთ ფოტო ან ვიდეო.","ვიდეო მაქსიმუმ 30 მბ შეიძლება იყოს.","ისტორია შეიქმნა. გადახდის მოთხოვნა ადმინისტრატორის დადასტურებას ელოდება.","ადმინისტრატორის მიერ გადახდის დადასტურების შემდეგ ისტორია 24 საათით გააქტიურდება.","პროფილი განახლდა.","პროფილის ფოტო განახლდა.","თქვენ ჯერ განცხადება არ დაგიმატებიათ.","მიმდინარეობს შესვლა...","პაროლები არ ემთხვევა.","რეგისტრაცია დასრულდა.","დადასტურების ბმული გაიგზავნა თქვენს ელფოსტაზე.","დიახ","არა","მოულოდნელი შეცდომა მოხდა.","ძებნა","ძებნა","გაფართოებული ფილტრები","ფილტრების გახსნა","ფილტრების დახურვა","ავტომობილის დასამატებლად განცხადების ბარათზე დააჭირეთ „შედარებას“.","დაწერეთ შეტყობინება...","ქალაქი","გადახდის მოთხოვნები არ არის.","ახალი შეტყობინებები არ არის.","ფასი ↑","ფასი ↓","წელი ↓","ისტორიის დამატება","ავტო ისტორიები","24 საათიანი პრემიუმ ვიტრინა","მოდელი","ბრენდი","მაგ.: ოჯახისთვის ავტომატური SUV 25 ათასამდე...","რაიონი, ოლქი...","ოფიციალური დილერი / აშშ / კორეა...","დილერი","გადახდამდე ადგილზე შეამოწმეთ ავტომობილი და დოკუმენტები. საეჭვო განცხადებები შეგვატყობინეთ.","განცხადების ნახვა","მედიანა","წელი","ძარა","ძრავი","სიმძლავრე","გარბენი","ბაზარი","iPhone/iPad: Safari → გაზიარება → მთავარ ეკრანზე დამატება.","გადახდის მოთხოვნა გაიგზავნა.","საჩივარი ადმინისტრატორის შემოწმებაზე გაიგზავნა.","მოვნიშნოთ განცხადება გაყიდულად?","გსურთ ამ განცხადების წაშლა?","პაროლის აღდგენის ბმული ელფოსტაზე გაიგზავნა.","პაროლი განახლდა. ახლა შეგიძლიათ შესვლა.","ბალანსი და გადახდები","სერვისები, ბალანსის შევსება და გადახდების ისტორია.","ბალანსი","ბალანსის შევსება","გადახდები","ბალანსის ოპერაციები","ბალანსის ოპერაციები არ არის.","ბალანსის ოპერაცია","შეიყვანეთ დასამატებელი თანხა","მოთხოვნის შექმნა","ბალანსის შევსების მოთხოვნა შეიქმნა.","შეტყობინების გასაგზავნად ჯერ მომხმარებელი განბლოკეთ.","ამ მომხმარებელმა დაგბლოკათ. შეტყობინების გაგზავნა შეუძლებელია.","აღმოაჩინე","თქვენთვის შერჩეული განცხადებები და პროფილები.","ბრენდი, მოდელი, მომხმარებლის სახელი...","ნახვა","0 განცხადება","კრედიტი","ბარტერი","მაგ: Camry","მაგ: XSE","მაგ: XV70","ქალაქი *","ავტომობილის მოკლე პრემიუმ აღწერა","გადახდის/ტელეფონის შენიშვნა","უსაფრთხო გადახდა და ბალანსის მხარდაჭერა","გადახდის მოთხოვნა","გადახდის მეთოდი უნივერსალურად ჩანს. ონლაინ merchant ინტეგრაციამდე მოთხოვნები უსაფრთხოდ მოწმდება.","აშშ / კორეა / ოფიციალური დილერი...","მაგ: G30 / XV70","მაგ: XSE / AMG","ხმოვანი ძებნა","გასუფთავება","ბენზინი","დიზელი","გაზი/LPG","ელექტრო","ჰიბრიდი","Plug-in ჰიბრიდი","წყალბადი","დიზელ-ჰიბრიდი","ავტომატური (AT)","ავტომატური (DHT)","რობოტი","ვარიატორი","რედუქტორი","მექანიკური (MT)","წინა ამძრავი","უკანა ამძრავი","სრული ამძრავი","ვიდეო არ არის არჩეული","არსებული ვიდეო შენარჩუნდება","აირჩიეთ განცხადების ვალუტა.","განცხადებების ბაზამ ეს ვალუტა არ მიიღო.","ავტობუსი","ავტოკრანი","საწევარი","ფასტბეკი","ფაეტონი","ფურგონი","ჰეჩბეკი (3 კარი)","ჰეჩბეკი (4 კარი)","ჰეჩბეკი (5 კარი)","კაბრიოლეტი","ქარავანი","კომპაქტ-ვენი","კუპე","კვადროციკლი","ლიფტბეკი","ლიმუზინი","მიკროავტობუსი","მიკროვენი","მინივენი","მოპედი","მოტოციკლი","SUV (3 კარი)","SUV (5 კარი)","ღია SUV","პიკაპი (გრძელი კაბინა)","პიკაპი (ორმაგი კაბინა)","პიკაპი (ერთი კაბინა)","გოლფ-ქარი","როდსტერი","სედანი","სკუტერი","სპიდსტერი","SUV კუპე","ტარგა","ტრიციკლი","უნივერსალი (3 კარი)","უნივერსალი (5 კარი)","ვენი","სატვირთო","სხვა","მუქი თემა","შეტყობინებები და ხმები","VelozaGo-ს შეტყობინებებისა და გაფრთხილებების ხმები","ხმა დამოკიდებულია ბრაუზერის ნებართვებსა და ენერგიის პარამეტრებზე.","კონფიდენციალურობა და უსაფრთხოება","გასვლა","ტრანსპორტის კატეგორია *","ავტომობილი","წყლის ტრანსპორტი","საჰაერო ტრანსპორტი","სასოფლო-სამეურნეო ტექნიკა","სამშენებლო ტექნიკა","კომერციული ტრანსპორტი","კარავნები და სხვა","მდგომარეობა *","ტრანსპორტის ტიპი","ვიდეო (არასავალდებულო)","ერთი MP4 ან WebM ვიდეო, მაქსიმუმ 50 მბ.","მიმდინარე ვიდეოს წაშლა","განცხადების გამოქვეყნება","ქვეყნის ფილტრი","🌍 მთელი მსოფლიო","გააზიარეთ ფოტო ან ვიდეო ისტორიაში 24 საათით.","მოკლე ტექსტი *","დაწერეთ ისტორიის მოკლე სათაური","ისტორიის გაზიარება","პრემიუმ ტრანსპორტის ბაზარი","ტრანსპორტის კატეგორიები","კონფიდენციალურობის პოლიტიკა","გამოყენების პირობები","ემოჯი","გალერეა","კამერა","ზუსტად შეავსეთ მონაცემები და რუკაზე მონიშნეთ შესასვლელი.","საათების მიხედვით","არა","კი","მიტანის რადიუსი (კმ)","აღწერა, სერვისები და მიტანის პირობები","ლოგოს არჩევა","სურათი არ არის არჩეული","ატვირთვის მიმდინარეობა","ითვლება თვიური ფასი…","აქტიური ადგილების ვადა ყოველთვიურად განახლდება ქვეყნის ტარიფით.","გადააადგილეთ რუკა შესასვლელის მოსანიშნად.","ჩემი მდებარეობა","აირჩიეთ რუკაზე","რუკის გასუფთავება","შენახული ადგილები","მდებარეობის მოლოდინი…","მარშრუტი","სავარაუდო დრო","დაწყება","რუკაზე გახსნა","ახალი პოსტი","პოსტის ტიპი","ფოტო ან ვიდეო","მხოლოდ ვიდეო","ტექსტი","გაგვიზიარეთ თქვენი ავტოსამყარო…","ჰეშთეგები","თეგები ტექსტისგან ცალკეა. აკრეფისას გამოჩნდება შესაბამისი ჰეშთეგები და პოსტების რაოდენობა.","ფოტო / ვიდეო (მაქსიმუმ 5 ფაილი)","ფაილის დამატება","პოსტში შეგიძლიათ დაამატოთ 5-მდე ფოტო ან ვიდეო. სურათები გარდაიქმნება WebP ფორმატში.","მართვის პანელი","პროფილის სტატისტიკა","გამოწერები","განცხადებების რაოდენობა","პროფილის სექციები","ჩემი მასალა","მოწონებული","ჩემი ადგილები","გადახდების ისტორია","ჩემი ისტორიები","ისტორია","ჩემი პოსტები","სულ პოსტები","შენახული განცხადებები","შენახული პოსტები","მოწონებული განცხადებები","მოწონებული პოსტები","ჩემი ადგილები","მართეთ დამატებული ფასიანი ადგილები.","მიმდინარე ბალანსი, შემოსავლები და ხარჯები.","სერვისების, პაკეტებისა და ბალანსის შევსების მოთხოვნების ისტორია.","მთავარი","პროფილი","განცხადების დამატება","დეტალური ფილტრი","ფასი","ახალი განცხადებები","აღწერეთ სასურველი ავტომობილი ჩვეულებრივი წინადადებით","მაგალითი: თეთრი ავტომატური Toyota 30 ათასამდე, 2018+.","შესაბამისი შედეგი ვერ მოიძებნა.","მოდერაციაზე","აქტიური","უარყოფილია","გაყიდულია","გაუქმება","გაგზავნა","დარეკვა","WhatsApp","გაზიარება","საჩივარი","კარგი ფასი","საბაზრო ფასი","ბაზარზე მაღალი","პოსტის შექმნა","სასოფლო ტექნიკა","სამშენებლო ტექნიკა","კომერციული ტრანსპორტი","დღეს","გუშინ","ონლაინ","ოფლაინ","დაწერეთ კომენტარი…","ვრცლად","ნაკლების ჩვენება","ფოტოს ან ვიდეოს დამატება","ვიდეოს დამატება","ფოტოს დამატება","რედაქტირება","რედაქტირება","უკან","გახსნა","მეტი","მთელი მსოფლიო","ახალი განცხადებები","გამომწერები","გამოწერა","საუბრის წაშლა","ფოტო","აირჩიეთ ფოტოები","პროფილის კონფიდენციალურობა","დახურული ანგარიში","ტელეფონის ნომრის ჩვენება","WhatsApp-ის ნომრის ჩვენება","პირადი შეტყობინებების მიღება","მდებარეობის ჩვენება","ჩემ შესახებ სექციის ჩვენება","მისამართის ჩვენება","ვიდეო (1 ფაილი)","Reels მხოლოდ ვიდეოს იღებს. MOV/HEVC გარდაიქმნება MP4 ფორმატში. ზღვარი 50 მბ.","გააზიარეთ 5-მდე ფოტო ან ვიდეო. HEIC/HEIF სურათები გარდაიქმნება WebP ფორმატში.","ნდობის მაჩვენებელი","ჯერ განცხადებები არ გაქვთ.","აქტიური ან ძველი ისტორიები არ არის.","პოსტები არ არის.","ფასი / წელი","გამყიდველი / აღწერა","ჯერ პოსტები არ არის.","დამალვა","ტექნიკური მონაცემები","მოწონებული განცხადებები არ არის.","მოწონებული პოსტები არ არის.","შენახული განცხადებები არ არის.","შენახული პოსტები არ არის.","გადახდის ისტორია ცარიელია.","შენახული ადგილები არ არის.","შეეხეთ დანიშნულების ადგილს რუკაზე.","გამოწერის გაუქმება","სია ცარიელია.","თარგმნა","ორიგინალის ჩვენება","თავიდან ცდა","ავტომობილები და ტრანსპორტი","საკვები და სასმელი","მაღაზიები და შოპინგი","ჯანდაცვა","სილამაზე და მოვლა","სასტუმროები და საცხოვრებელი","ტურიზმი და ღირსშესანიშნაობები","გართობა","სპორტი და ფიტნესი","განათლება","ფინანსები","საჯარო სერვისები","პროფესიული მომსახურება","ტექნოლოგია და კავშირი","უძრავი ქონება","მშენებლობა და მრეწველობა","ლოგისტიკა და ტრანსპორტი","ენერგია და ინფრასტრუქტურა","რელიგიური ადგილები","ბუნება და ღია სივრცეები","თუ ანგარიში არსებობს, ბმული გაიგზავნა. შეამოწმეთ სპამიც.","ბმული არასწორია ან ვადაგასულია. მოითხოვეთ ახალი.","ორჯერ შეიყვანეთ ახალი პაროლი.","პაროლები არ ემთხვევა.","პაროლი განახლდა. შედით ახალი პაროლით.","მოგვიანებით სცადეთ.","შეამოწმეთ კავშირი და სცადეთ ხელახლა.","აირჩიეთ სხვა, უფრო ძლიერი პაროლი.","ბმული მოწმდება…","Privacy policy","Privacy and personal data","VelozaGo uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.","Google sign-in","Your chosen provider supplies an account ID, email address and available profile details. VelozaGo uses these to identify your account and create your profile. Your Google photo may appear on your public profile.","Managing your information","You can edit your name, photo and country in your profile. Supabase stores account and authentication data. Cloudflare R2 stores uploaded media. Google profile photos may load directly from Google.","Terms of service","Home","Sign in","User agreement","VelozaGo is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.","Listing and community rules","Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.","Paid services","Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.","Reports and moderation","Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use."],"ar":["VelozaGo","خطأ","نجاح","معلومات","الآن","د","س","إعادة تعيين كلمة المرور","منصة النقل والتواصل","رسائل غير مقروءة","نسخ","تم نسخ الرمز.","اختر الصور","اختر الفيديو","اختر صورة أو فيديو","لم يتم اختيار ملف","إعلان","قصة","إعلان VIP","إعلان Premium","شحن الرصيد","شارة التحقق","عضوية VIP","عضوية Premium","قيد الانتظار","تمت الموافقة","مرفوض","لا توجد نتائج مطابقة.","لا يمكن مراسلة هذا الحساب.","متابعة","الأماكن","رموز تعبيرية","عرض المزيد","الإعلانات","اختر مستخدمًا للمراسلة.","لا يمكن مراسلة هذا المستخدم.","حساب موثق","المتابعون","يتابع","المحظورون","لا توجد إعلانات حاليًا.","متابعة","تتابعه","حظر","إلغاء الحظر","رسالة","تحديد الكل كمقروء","تعذر إرسال رسالة.","تم البيع","إظهار حالة الاتصال وآخر ظهور","التعليقات","اكتب تعليقًا…","لا توجد تعليقات بعد.","مثال","المنطقة…","تم حفظ الاختيارات.","تُحفظ البيانات تلقائيًا على هذا الجهاز.","إعجاب","بدأ بمتابعتك.","أعجبه إعلانك.","علّق على إعلانك.","المستخدمون","لم يتم العثور على نتائج.","ليس لديك إعلانات مفضلة.","المستخدم غير موجود.","إغلاق","أعجب بقصتك.","علّق على قصتك.","بدأ بمتابعتك.","أعجب بإعلانك.","علّق على إعلانك.","متابعة بالمثل","جارٍ تنفيذ العملية. يرجى الانتظار.","السماح بالإشارة إليّ","مشاركة إيصالات القراءة","مشاركة الملف الشخصي","انضم إلى VelozaGo","نسخ الرابط","تنزيل رمز QR","مسح رمز QR","تبديل الحساب","إضافة حساب","تعذرت العملية. حاول مجددًا","تم النسخ","المحدد","لا توجد نتائج","وجّه الكاميرا نحو رمز الملف الشخصي","جارٍ الحذف…","تسجيل الدخول","تنزيل","مسح","@ مستخدم · & إعلاني","غير مقروءة","المشترون","البائعون","البحث في الرسائل…","ماركات شائعة","عمليات البحث الأخيرة","الفئات","الإعدادات","المحفوظات","السجل","الخدمات","الإعلان","الإعجابات","المتابعة باستخدام Google","أو","آخر الأخبار","المظهر","اللغة","المتابعون","أتابعهم","حرر للتحديث","النوع","جارٍ تحميل الإعلانات…","VIP","مستعمل","إضافة مكان","Reels","أماكن قريبة","مكان جديد","اسم المكان أو الشركة *","الفئة الرئيسية *","الفئة الفرعية *","المنطقة أو الولاية *","المدينة أو الحي *","العنوان الكامل *","الموقع الإلكتروني","ساعات العمل","الفتح","الإغلاق","التوصيل","شعار النشاط","الصور (حتى 8)","الدفع وإضافة المكان","أنا هنا","البحث عن العنوان على الخريطة","المدخل","مكان أو عنوان أو مدينة أو حي أو فئة","الدليل","المصدر","منصة لبيع وشراء المركبات والمعدات ومشاركة المنشورات.","المظهر الفاتح","المظهر الداكن","إذا كان الحساب موجودًا فقد أُرسل رابط الاستعادة. تحقق من البريد غير المرغوب فيه.","الرابط غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا.","أدخل كلمة المرور الجديدة مرتين.","تم تغيير كلمة المرور. سجل الدخول بكلمة المرور الجديدة.","حاول مرة أخرى لاحقًا.","تعذرت العملية. تحقق من الاتصال وحاول مجددًا.","اختر كلمة مرور مختلفة وأقوى.","جارٍ التحقق من الرابط…","سوق VelozaGo الذكي","بحث ذكي مجاني","نشر إعلان","ابحث عن سيارة","الماركات","تصفية بلمسة واحدة","الموقع","السعر والسنة","المواصفات الفنية","شروط إضافية","تجهيزات المركبة","تظهر إعلانات Premium وVIP أولًا","الإعلانات النشطة","المفضلة","تواصل عبر واتساب","البلد","البلد *","المنطقة أو الولاية","الحي أو المقاطعة","الكل","اختر","أقل سعر","أعلى سعر","من سنة","إلى سنة","الحالة","جديدة","مستعملة","أقل مسافة","أقصى مسافة","أقل سعة للمحرك باللتر","أقصى سعة للمحرك باللتر","أقل قوة بالحصان","أقصى قوة بالحصان","أقل عدد مقاعد","أقصى عدد مقاعد","أقصى عدد ملاك","ترتيب","الأحدث","إعادة ضبط","المسافة ↑","نشر إعلان مركبة","أدخل التفاصيل بدقة. تتم مراجعة الإعلانات قبل نشرها.","المعلومات الأساسية","الماركة *","الطراز *","الجيل","الفئة","سنة الصنع *","السعر *","العملة","المعلومات الفنية","نوع الهيكل","اللون","الوقود","ناقل الحركة","نظام الدفع","المحرك باللتر","القوة بالحصان","المسافة بالكيلومتر *","المقاعد","عدد الملاك","سوق المنشأ","مركبة جديدة","يتوفر تقسيط","التبديل متاح","تعرضت لحادث","أعيد طلاؤها","التجهيزات","الصور","من 3 إلى 15 صورة بحد أقصى 10 ميغابايت للصورة.","البائع والوصف","الهاتف *","رقم واتساب","الوصف","إرسال للمراجعة","صف حالة المركبة وسجل الصيانة والمعلومات المهمة.","الرسائل","محادثة مباشرة بين المشتري والبائع.","المحادثة","مراسلات VelozaGo","المفضلة","السيارات التي أعجبتك وتنبيهات انخفاض الأسعار.","مقارنة","مقارنة المركبات","قارن حتى 4 إعلانات جنبًا إلى جنب.","اختر إعلانًا","معلومات الملف الشخصي","إعلاناتي","طلبات الدفع","الإشعارات","الثقة","الاسم","اسم العائلة","الهاتف","العنوان","نبذة عني","حفظ","تسجيل الخروج","إعلان جديد","حساب VelozaGo","الإعلانات والرسائل والمفضلة والخدمات المميزة في حساب واحد.","تسجيل الدخول","التسجيل","البريد الإلكتروني","كلمة المرور","تأكيد كلمة المرور","تسجيل الدخول","إنشاء حساب","نسيت كلمة المرور؟","الرئيسية","إعادة تعيين كلمة المرور","احصل على رابط آمن لاستعادة حسابك.","إرسال الرابط","كلمة المرور الجديدة","تأكيد","تغيير كلمة المرور","العودة إلى تسجيل الدخول","قصة لمدة 24 ساعة","عرض مميز مثل حالات واتساب وإنستغرام يبقى 24 ساعة بعد تأكيد الدفع.","صورة أو فيديو *","ربط بإعلان","بدون ربط","نص قصير","التفعيل","موافقة يدوية في المرحلة الأولى","طريقة الدفع","تحويل بين البطاقات","أخرى أو يدوية","ملاحظة الدفع","إرسال طلب القصة","جارٍ التحميل…","جارٍ تحميل الإعلان…","لا توجد رسائل.","مستخدم","تم البيع","حذف","مشاهدات","تثبيت التطبيق","أضف VelozaGo إلى هاتفك كتطبيق.","سوق سيارات مميز","الجانب الذكي لسوق السيارات.","اشتر وبع وقارن وحلل الأسعار وتواصل مباشرة مع البائع.","تمت الإزالة من المفضلة.","تمت الإضافة إلى المفضلة.","يمكن مقارنة 4 مركبات كحد أقصى.","تمت الإضافة للمقارنة.","تمت الإزالة من المقارنة.","البحث الصوتي غير مدعوم في هذا المتصفح.","تعذر التعرف على الصوت. حاول مجددًا.","الإعلان غير موجود.","البائع","بائع فردي","لا يوجد وصف.","مراسلة","شراء آمن","تم نسخ الرابط.","جارٍ رفع الصور…","أضف 3 صور للمركبة على الأقل.","أكمل الحقول المطلوبة.","البلد أو العملة غير متاحين في السوق.","أُرسل الإعلان للمراجعة.","تم إنشاء الإعلان وإرساله للمراجعة.","اختر صورة أو فيديو.","حجم الفيديو الأقصى 30 ميغابايت.","تم إنشاء القصة والدفع بانتظار الموافقة.","ستبقى القصة 24 ساعة بعد تأكيد الدفع.","تم تحديث الملف الشخصي.","تم تحديث صورة الملف.","لم تنشر إعلانات بعد.","جارٍ تسجيل الدخول…","كلمتا المرور غير متطابقتين.","اكتمل التسجيل.","أُرسل رابط التأكيد إلى بريدك.","نعم","لا","حدث خطأ غير متوقع.","البحث","بحث","تصفية متقدمة","فتح التصفية","إغلاق التصفية","اضغط على مقارنة في بطاقة الإعلان.","اكتب رسالة…","المدينة","لا توجد طلبات دفع.","لا توجد إشعارات جديدة.","السعر ↑","السعر ↓","السنة ↓","نشر قصة","قصص السيارات","عرض مميز لمدة 24 ساعة","الطراز","الماركة","مثال: سيارة عائلية أوتوماتيكية حتى 25 ألفًا…","الحي أو المقاطعة…","وكيل رسمي أو أمريكا أو كوريا…","وكيل","افحص المركبة ووثائقها قبل الدفع وأبلغنا عن الإعلانات المشبوهة.","عرض الإعلان","الوسيط","السنة","الهيكل","المحرك","القوة","المسافة","السوق","على آيفون وآيباد افتح سفاري واختر مشاركة ثم إضافة للشاشة الرئيسية.","تم إرسال طلب الدفع.","أُرسلت الشكوى للمراجعة.","هل تريد وضع علامة تم البيع؟","هل تريد حذف الإعلان؟","أُرسل رابط إعادة تعيين كلمة المرور إلى بريدك.","تم تغيير كلمة المرور. يمكنك تسجيل الدخول.","الرصيد والمدفوعات","الخدمات وشحن الرصيد وسجل المدفوعات.","الرصيد","شحن الرصيد","المدفوعات","حركات الرصيد","لا توجد حركات.","حركة الرصيد","أدخل مبلغ الشحن","إنشاء طلب","تم إنشاء طلب الشحن.","ألغِ حظر المستخدم لمراسلته.","حظرك هذا المستخدم وتعذرت مراسلته.","استكشاف","إعلانات وملفات مختارة لك.","ماركة أو طراز أو اسم…","مشاهدة","0 إعلان","تقسيط","تبديل","مثال: Camry","مثال: XSE","مثال: XV70","المدينة *","وصف موجز للمركبة","ملاحظة المعاملة أو الهاتف","دفع آمن ودعم الرصيد","طلب دفع","طريقة الدفع موحدة لجميع البلدان. تتم مراجعة الطلبات بأمان حتى تفعيل الدفع الإلكتروني.","أمريكا أو كوريا أو وكيل رسمي…","مثال: G30 / XV70","مثال: XSE / AMG","بحث صوتي","مسح","بنزين","ديزل","غاز","كهرباء","هجين","هجين قابل للشحن","هيدروجين","ديزل هجين","أوتوماتيكي AT","أوتوماتيكي DHT","آلي روبوتي","أوتوماتيكي متغير","أوتوماتيكي بمخفض سرعة","يدوي","أمامي","خلفي","رباعي","لم يتم اختيار فيديو.","سيُحتفظ بالفيديو الحالي.","اختر عملة الإعلان.","العملة غير مقبولة.","حافلة","رافعة متنقلة","قاطرة","فاست باك","فايتون","شاحنة مغلقة","هاتشباك 3 أبواب","هاتشباك 4 أبواب","هاتشباك 5 أبواب","مكشوفة","كرفان","فان مدمج","كوبيه","دراجة رباعية","ليفت باك","ليموزين","حافلة صغيرة","فان صغير","ميني فان","دراجة خفيفة","دراجة نارية","دفع رباعي 3 أبواب","دفع رباعي 5 أبواب","دفع رباعي مكشوف","بيك أب غمارة ونصف","بيك أب غمارتين","بيك أب غمارة","عربة غولف","رودستر","سيدان","سكوتر","سبيدستر","كوبيه رياضية متعددة الاستخدامات","تارغا","دراجة ثلاثية","ستيشن 3 أبواب","ستيشن 5 أبواب","فان","شاحنة","أخرى","المظهر الداكن","الإشعارات والأصوات","أصوات رسائل وإشعارات VelozaGo","يعتمد الصوت على أذونات المتصفح وإعدادات الطاقة.","الخصوصية والأمان","تسجيل الخروج","فئة المركبة *","سيارة","نقل مائي","نقل جوي","معدات زراعية","معدات بناء","مركبات تجارية","كرفانات وغيرها","الحالة *","نوع المركبة","فيديو (اختياري)","فيديو واحد بصيغة MP4 أو WebM حتى 50 ميغابايت.","حذف الفيديو الحالي","نشر الإعلان","تصفية حسب البلد","🌍 العالم كله","شارك قصة بصورة أو فيديو لمدة 24 ساعة.","نص قصير *","اكتب عنوانًا قصيرًا لقصتك","مشاركة القصة","سوق المركبات المميز","فئات المركبات","سياسة الخصوصية","شروط الاستخدام","رموز تعبيرية","المعرض","الكاميرا","أدخل المعلومات بدقة وحدد المدخل على الخريطة.","حسب الساعات","لا","نعم","نطاق التوصيل (كم)","الوصف والخدمات وملاحظات التوصيل","اختر الشعار","لم يتم اختيار صورة","تقدم الرفع","جارٍ حساب السعر الشهري…","يُجدد الاشتراك شهريًا وفق تعرفة البلد.","حرّك الخريطة لوضع العلامة عند المدخل.","موقعي","اختر على الخريطة","مسح الخريطة","الأماكن المحفوظة","بانتظار الموقع…","المسار","الوقت المتوقع","ابدأ","فتح في الخرائط","منشور جديد","نوع المنشور","صورة أو فيديو","فيديو فقط","النص","شارك عالم سياراتك…","الوسوم","تظهر الوسوم منفصلة مع عدد المنشورات أثناء الكتابة.","صور أو فيديو (حتى 5 ملفات)","إضافة ملف","شارك حتى 5 صور أو مقاطع فيديو في المنشور. تُحوّل الصور إلى WebP.","لوحة الإدارة","إحصاءات الملف الشخصي","أتابعهم","عدد الإعلانات","أقسام الملف","محتواي","الإعجابات","أماكني","سجل المدفوعات","قصصي","قصة","منشوراتي","إجمالي المنشورات","الإعلانات المحفوظة","المنشورات المحفوظة","الإعلانات التي أعجبتني","المنشورات التي أعجبتني","أماكني","إدارة الأماكن المدفوعة التي أضفتها.","الرصيد الحالي والإيداعات والمصروفات.","سجل الخدمات والباقات وطلبات تعبئة الرصيد.","الرئيسية","الملف الشخصي","أضف إعلانًا","التفاصيل","السعر","أحدث الإعلانات","اكتب ما تبحث عنه بجملة بسيطة","مثال: تويوتا بيضاء أوتوماتيكية بعد 2018 حتى 30 ألفًا بالتقسيط.","لا توجد نتائج مطابقة.","بانتظار المراجعة","نشط","مرفوض","تم البيع","إلغاء","إرسال","اتصال","واتساب","مشاركة","إبلاغ","سعر جيد","سعر السوق","أعلى من السوق","إنشاء منشور","الزراعة","معدات البناء","مركبات تجارية","اليوم","أمس","متصل","غير متصل","اكتب تعليقًا…","اقرأ المزيد","عرض أقل","إضافة صورة أو فيديو","إضافة فيديو","إضافة صورة","تعديل","تعديل","رجوع","فتح","المزيد","العالم كله","إعلانات جديدة","المتابعون","متابعة","حذف المحادثة","صورة","اختر الصور","خصوصية الملف الشخصي","حساب خاص","إظهار رقم هاتفي","إظهار رقم واتساب","السماح بالرسائل الخاصة","إظهار موقعي","إظهار النبذة","إظهار عنواني","فيديو (ملف واحد)","يقبل Reels فيديو فقط حتى 50 ميغابايت. يتم تحويل MOV/HEVC إلى MP4.","شارك حتى 5 صور أو فيديوهات. تُحوّل صور HEIC/HEIF إلى WebP.","مؤشر الثقة","ليس لديك إعلانات بعد.","لا توجد قصص نشطة أو سابقة.","لا توجد منشورات.","السعر / السنة","البائع / الوصف","لا توجد منشورات بعد.","إخفاء","المواصفات","لا توجد إعلانات أعجبتك.","لا توجد منشورات أعجبتك.","لا توجد إعلانات محفوظة.","لا توجد منشورات محفوظة.","لا توجد مدفوعات سابقة.","لا توجد أماكن محفوظة.","اضغط على وجهتك على الخريطة.","إلغاء المتابعة","القائمة فارغة.","ترجمة","عرض الأصل","إعادة المحاولة","المركبات والنقل","الطعام والشراب","التسوق","الصحة","الجمال والعناية","الفنادق والإقامة","السياحة والمعالم","ترفيه","الرياضة واللياقة","التعليم","المالية","الخدمات العامة","الخدمات المهنية","التكنولوجيا والاتصالات","العقارات","البناء والصناعة","الخدمات اللوجستية والنقل","الطاقة والبنية التحتية","الأماكن الدينية","الطبيعة والهواء الطلق","إذا كان الحساب موجودًا فقد أُرسل رابط الاستعادة. تحقق من البريد غير المرغوب فيه.","الرابط غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا.","أدخل كلمة المرور الجديدة مرتين.","كلمتا المرور غير متطابقتين.","تم تغيير كلمة المرور. سجل الدخول بكلمة المرور الجديدة.","حاول مرة أخرى لاحقًا.","تعذرت العملية. تحقق من الاتصال وحاول مجددًا.","اختر كلمة مرور مختلفة وأقوى.","جارٍ التحقق من الرابط…","Privacy policy","Privacy and personal data","VelozaGo uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.","Google sign-in","Your chosen provider supplies an account ID, email address and available profile details. VelozaGo uses these to identify your account and create your profile. Your Google photo may appear on your public profile.","Managing your information","You can edit your name, photo and country in your profile. Supabase stores account and authentication data. Cloudflare R2 stores uploaded media. Google profile photos may load directly from Google.","Terms of service","Home","Sign in","User agreement","VelozaGo is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.","Listing and community rules","Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.","Paid services","Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.","Reports and moderation","Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use."]};
  const root=document.documentElement;
  const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const valid=v=>Array.isArray(v)&&v.length===keys.length&&v.every(x=>typeof x==='string'&&x.trim());
  const packs=new Map();
  function local(l){
    if(packs.has(l))return packs.get(l);
    let v=bundled[l]||get('vg23:'+l)||get('vg22:'+l);
    if(!valid(v)){
      v=[];
      for(let i=0;i*32<keys.length;i++){
        const a=get('vg21:'+l+':'+i);
        if(!Array.isArray(a)||a.length!==Math.min(32,keys.length-i*32))return;
        v.push(...a);
      }
    }
    if(!valid(v))return;
    const d=Object.fromEntries(keys.map((k,i)=>[k,v[i]]));
    packs.set(l,d);return d;
  }
  let saved;try{saved=localStorage.getItem('avtovip-lang')}catch{}
  const req=location.pathname.endsWith('/reset-password.html')&&new URLSearchParams(location.search).get('lang');
  const wanted=all.includes(req)?req:saved;
  let code=all.includes(wanted)&&local(wanted)?wanted:all.includes(saved)&&local(saved)?saved:'az';
  const registry=get('vg23-list');
  const codes=all.filter(l=>basic.includes(l)||l===code||registry?.list?.includes?.(l));
  const direction=l=>languages[l][2]||'ltr';
  function set(l){
    code=l;root.lang=l;root.dataset.lang=l;root.dir=direction(l);
    try{localStorage.setItem('avtovip-lang',l)}catch{}
  }
  set(code);
  let pack=local(code),previous=new Map(),version=0;
  const aliases=new Map(bundled.en.map((v,i)=>[v,keys[i]]));
  const t=k=>Object.hasOwn(pack,k)?pack[k]:k;
  async function request(url,opts={},ms=6000){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);
    try{
      const r=await fetch(url,{...opts,signal:c.signal});
      if(!r.ok)throw Error(String(r.status));
      return await r.json()
    }finally{clearTimeout(timer)}
  }
  async function change(l){
    if(!codes.includes(l))return false;
    const id=++version;
    if(code===l)return true;
    try{
      let next=local(l);
      if(!next){
        const dict=await request('/assets/i18n/'+l+'.json?v=23');
        const values=keys.map(k=>dict[k]);
        if(!valid(values))throw Error('dictionary');
        put('vg23:'+l,values);
        next=Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
        packs.set(l,next)
      }
      if(id!==version)return false;
      previous=new Map(Object.entries(pack).map(([k,v])=>[v,k]));
      pack=next;set(l);return true;
    }catch{
      if(id===version){
        const warning=document.createElement('output');warning.className='vg-loading';warning.textContent=languages[l][0]+' · '+t('Yenidən cəhd et');
        document.body.append(warning);setTimeout(()=>warning.remove(),3500);
      }
      return false;
    }
  }
  const ready=Promise.resolve(true);
  let checked=false;
  async function discover(){
    if(checked)return;
    checked=true;
    let list=registry?.list||[];
    if(!(Date.now()-registry?.ts<60000)){
      try{
        const a=await request('/assets/i18n/published.json?v=23',{},4000);
        if(Array.isArray(a)){list=a;put('vg23-list',{list,ts:Date.now()})}
      }catch{}
    }
    const next=all.filter(l=>basic.includes(l)||list.includes(l)||l===code||local(l));
    if(next.join()===codes.join())return;
    codes.splice(0,codes.length,...next);
    document.querySelectorAll('#langSelect,#settingsLang,#language').forEach(options);
    window.dispatchEvent(new Event('vg-packs'));
  }
  window.addEventListener('DOMContentLoaded',()=>setTimeout(discover,400));
  const countries=new Set(),badges=new Set();
  for(const l of all){
    const country=languages[l][1];
    if(countries.has(country))badges.add(l);
    countries.add(country)
  }
  window.addEventListener('avtovip:language',()=>document.querySelectorAll('.av-native-select').forEach(s=>s.dispatchEvent(new Event('avtovip:select-sync'))));
  function options(select){
    if(!select)return;
    select.replaceChildren(...codes.map(l=>{
      const opt=new Option(languages[l][0],l);opt.lang=l;opt.dir=direction(l);return opt;
    }));
    select.value=code;select.dataset.noStaticI18n='';
  }
  const content='[data-vg-copy],.place-desc-text,.story-caption,.pf-story-caption,.story-comment p,.av-feed-caption-text>span:first-child,.av-reel-caption>span:first-child,.av-post-comment p,.pf-own-post-caption';
  const skip=content+','+'script,style,textarea,svg,[contenteditable=true],[data-no-static-i18n],.lang-picker-menu,.vg-language,.bubble p,.conversation-copy,.av-feed-caption-text,.av-comment-author,.av-post-comment p,.av-social-author-copy,.profile-name,.story-caption,.story-comment p,.seller-name-text,.listing-title,.detail-title,.chat-peer-link strong,.friendly-file-name,.notification-row strong,.profile-bio,.listing-description,.brand-name,.pf-own-post-caption,.comment-name-text,.profile-name-label';
  const source=new WeakMap();
  function translate(n){
    const el=n.parentElement;
    if(!el||!n.data.trim())return;
    const raw=n.data.trim(), old=source.get(n);
    if(old?.value===raw&&old.lang===code)return;
    const key=old?.value===raw?old.key:previous.get(raw)||(Object.hasOwn(pack,raw)?raw:aliases.get(raw)||raw);
    if(!Object.hasOwn(pack,key)||el.closest(skip))return;
    const value=t(key);source.set(n,{key,value,lang:code});
    if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.value;
    if(value!==raw)n.data=n.data.replace(raw,()=>value);
  }
  function attributes(el){
    if(!el.matches('[placeholder],[title],[aria-label]')||el.closest(skip.replace('textarea,','')))return;
    for(const attr of ['placeholder','title','aria-label']){
      const value=el.getAttribute(attr);if(!value)continue;
      const text=t(previous.get(value)||aliases.get(value)||value);
      if(value!==text)el.setAttribute(attr,text);
    }
  }
  function apply(node=document.body){
    if(!node)return;
    if(node.nodeType===3)return translate(node);
    if(node.nodeType!==1)return;
    if(node.matches('textarea'))return attributes(node);
    if(node.closest(skip)||node.matches('img,video,canvas,br,i:empty'))return;
    const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    while(w.nextNode())translate(w.currentNode);
    attributes(node);node.querySelectorAll('[placeholder],[title],[aria-label]').forEach(attributes);
  }
  function observe(){
    new MutationObserver(ms=>{
      for(const m of ms){
        if(code==='az')return; if(m.type==='attributes')attributes(m.target);
        else if(m.type==='characterData')translate(m.target);
        else for(const n of m.addedNodes)if(n.isConnected&&code!=='az')apply(n);
      }
    }).observe(document.body,{subtree:true,childList:true,characterData:true,attributeFilter:['placeholder','aria-label','title']});
  }
  function choices(host,select){
    host.replaceChildren(...codes.map(l=>{
      const b=document.createElement('button');b.type='button';b.dataset.lang=l;
      b.className='lang-choice'+(l===select.value?' active':'');
      b.setAttribute('role','option');b.setAttribute('aria-selected',String(l===select.value));
      const img=badges.has(l)?document.createElement('small'):new Image();
      if(badges.has(l)){img.className='vg-badge';img.textContent=l.toUpperCase()}
      else{img.alt='';img.className='lang-flag-img';img.src='assets/img/flags/'+l+'.svg'}
      const name=document.createElement('bdi');name.lang=l;name.textContent=languages[l][0];
      b.append(img,name);return b;
    }));
  }
  function rail(button){
    const select=document.querySelector('#langSelect,#language,#settingsLang');
    if(!select)return;
    const dialog=document.createElement('dialog');dialog.className='vg-language';
    dialog.setAttribute('aria-label',t('Dil'));
    const bar=document.createElement('header'),search=document.createElement('input'),x=document.createElement('button'),grid=document.createElement('section');
    search.type='search';search.placeholder='⌕  '+t('Dil');search.setAttribute('aria-label',t('Dil'));x.type='button';x.textContent='×';x.onclick=()=>dialog.close();
    bar.append(search,x);dialog.append(bar,grid);choices(grid,select);
    const regions=[10,43,53,74,84,96,100],labels=['Global','Europe','Caucasus · Central Asia','West · South Asia','East · SE Asia','Africa','Oceania · Americas'];
    const filters=document.createElement('nav');bar.after(filters);
    let group=-1;
    function filter(){
      const q=search.value.trim().toLowerCase();
      [...grid.children].forEach((el,i)=>{
        const key=codes[i];
        let terms=[key,...languages[key]];
        for(const locale of ['en','az',code])try{terms.push(new Intl.DisplayNames(locale,{type:'language'}).of(key))}catch{}
        el.hidden=!(group<0||regions.findIndex(r=>all.indexOf(key)<r)===group)||!terms.join(' ').toLowerCase().includes(q);
      });
      grid.scrollTop=0;
    }
    ['100',...labels].forEach((label,i)=>{
      if(codes.length<11||i&&!codes.some(k=>regions.findIndex(r=>all.indexOf(k)<r)===i-1))return;
      const f=document.createElement('button');const localGroups={az:['Hamısı','Qlobal','Avropa','Qafqaz · Mərkəzi Asiya','Yaxın Şərq · Cənubi Asiya','Şərqi · CŞ Asiya','Afrika','Okeaniya · Amerika'],ka:['ყველა','მსოფლიო','ევროპა','კავკასია · ცენტრალური აზია','დას. და სამხრ. აზია','აღმ. აზია','აფრიკა','ოკეანია · ამერიკა'],tr:['Tümü','Küresel','Avrupa','Kafkasya · Orta Asya','Batı · Güney Asya','Doğu Asya','Afrika','Okyanusya · Amerika'],ru:['Все','Мир','Европа','Кавказ · Центральная Азия','Западная · Южная Азия','Восточная Азия','Африка','Океания · Америка'],ar:['الكل','عالمي','أوروبا','القوقاز وآسيا الوسطى','غرب وجنوب آسيا','شرق آسيا','أفريقيا','أوقيانوسيا والأمريكتان']};
      f.textContent=localGroups[code]?.[i]||t(label);f.type='button';f.classList.toggle('current',!i);
      f.onclick=()=>{group=i-1;filters.querySelector('.current')?.classList.remove('current');f.classList.add('current');filter()};filters.append(f);
    });
    search.oninput=filter;
    search.onkeydown=e=>{if(e.key==='Enter')grid.querySelector('button:not([hidden])')?.click()};
    dialog.onclick=e=>{
      const b=e.target.closest('button[data-lang]');
      if(b){
        const target=b.dataset.lang;
        if(!local(target)){
          const note=document.createElement('output');note.className='vg-loading';note.textContent=languages[target][0]+' …';
          document.body.append(note);setTimeout(()=>note.remove(),6000);
          window.addEventListener('avtovip:language',()=>note.remove(),{once:true});
        }
        const commit=()=>{if(select.value===target&&code===target)return;select.value=target;select.dispatchEvent(new Event('change',{bubbles:true}))};
        if(select.id==='langSelect')commit();
        else change(target).then(ok=>{if(ok)commit()});
      }
      if(b||e.target===dialog)dialog.close();
    };
    const refill=()=>{choices(grid,select);filter()};
    window.addEventListener('vg-packs',refill);
    dialog.onclose=()=>{window.removeEventListener('vg-packs',refill);dialog.remove();button.focus()};
    document.body.append(dialog);dialog.showModal();grid.scrollTop=0;
  }
  function countryFlag(code,cls='vg-country'){
    const iso=String(code||'').toUpperCase();
    if(!/^[A-Z]{2}$/.test(iso))return '';
    return `<svg class="${cls}" width="24" height="16" role="img" aria-label="${iso}"><use href="assets/img/flags/countries.svg#${iso}"/></svg>`;
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('.lang-picker-btn,#langMenu summary,.av-select:has(#settingsLang) .av-select-btn');
    if(b){e.preventDefault();e.stopImmediatePropagation();rail(b)}
  },true);
  const seen=new WeakMap(),cache=new Map();
  function attach(el){
    if(!el.isConnected||el.closest('[contenteditable=true],.bubble')||!el.textContent.trim()||el.matches('.is-empty')||seen.get(el)?.isConnected)return;
    const button=document.createElement('button'),box=document.createElement('span');
    button.type='button';button.className='vg-tr';button.dataset.noStaticI18n='';
    box.className='vg-result';box.hidden=true;box.dir='auto';box.dataset.noStaticI18n='';box.setAttribute('aria-live','polite');
    const reset=()=>{button.textContent='文\u2002⇄\u2002'+t('Tərcümə et');box.hidden=true};
    reset();seen.set(el,button);const anchor=el.closest('a,button')||el;
    anchor.after(button,box);
    const read=()=>el.textContent.trim();
    new MutationObserver(reset).observe(el,{subtree:true,childList:true,characterData:true});
    button.onclick=async e=>{
      e.stopPropagation();e.preventDefault();
      if(!box.hidden){reset();return}
      const lang=code,text=read(),key=lang+'\n'+text;
      button.disabled=true;button.textContent='… '+t('Tərcümə et');
      try{
        const session=(await Promise.race([window.avtoDb.client.auth.getSession(),new Promise((_,reject)=>setTimeout(reject,4000))])).data.session;
        if(!session){button.textContent=t('Giriş et');return}
        const uid=session.user.id;
        const token=uid+':'+key;
        const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
        const sid='vg23t:'+Array.from(new Uint8Array(hash)).join('.');
        let result=cache.get(token);
        try{result ||= sessionStorage.getItem(sid)}catch{}
        if(!result){
          let chunks=text.match(/[\s\S]{1,3900}/gu)||[];
          if(chunks.some(v=>v.length>4000))chunks=text.match(/[\s\S]{1,2000}/gu);
          const values=[];
          let auth=session,refreshed=false;
          for(const part of chunks){
            const send=()=>request('/vg-i18n/text?lang='+encodeURIComponent(lang),{method:'POST',headers:{Authorization:'Bearer '+auth.access_token,'Content-Type':'application/json'},body:JSON.stringify({text:part})},22000);
            let data;
            try{data=await send()}catch(err){
              if(err.message!=='401'||refreshed)throw err;
              refreshed=true;
              auth=(await window.avtoDb.client.auth.refreshSession()).data.session;
              if(!auth||auth.user.id!==uid)throw err;
              data=await send()
            }
            if(typeof data.translation!=='string'||!data.translation.trim())throw Error('response');
            values.push(data.translation)
          }
          result=values.join(' ');
          if(cache.size>=100)cache.delete(cache.keys().next().value);
          cache.set(token,result);
          try{if(sessionStorage.length<120)sessionStorage.setItem(sid,result)}catch{}
        }
        if(code!==lang||text!==read()||!el.isConnected){reset();return}
        box.textContent=result;box.lang=lang;box.hidden=false;button.textContent=t('Orijinalı göstər');
        
      }catch(err){
        const status=err?.message;
        const reason=status==='401'?'Giriş et':status==='429'?'Gözləyir':'Yenidən cəhd et';
        button.textContent='↻ '+t(reason)+(/^\d{3}$/.test(status)?' ('+status+')':'');
        console.warn('VG translation',/^\d{3}$/.test(status)?status:err?.name||'session')
      }
      finally{button.disabled=false}
    };
  }
  function scan(n){
    if(n.nodeType!==1)return;
    if(n.matches(content))attach(n);
    if(n.childElementCount&&!n.matches('svg,select,dialog.vg-language'))n.querySelectorAll(content).forEach(attach);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    scan(document.body);
    new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.isConnected)scan(n)}).observe(document.body,{subtree:true,childList:true});
  });
  window.addEventListener('avtovip:language',()=>{
    document.querySelectorAll('.vg-result').forEach(b=>b.hidden=true);
    document.querySelectorAll('.vg-tr').forEach(b=>b.textContent='文\u2002⇄\u2002'+t('Tərcümə et'));
  });
  return {countryFlag,languages,all,codes,options,choices,t,change,ready,observe,apply,rail,get code(){return code}};
})();

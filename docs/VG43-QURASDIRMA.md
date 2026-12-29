# VelozaGo 43 R2 — profil, sevimlilər, mesajlar və PWA

Bu paket əvvəlki VelozaGo-43-Studio-Mesaj-Duzelisleri.zip faylını əvəz edir.
Studio, test hesabları və süni göstəricilərə aid heç bir yeni funksiya daxil deyil.
Əsas layihə ZIP-i dəyişdirilməyib; bu arxivdə yalnız dəyişmiş/yeni fayllar var.

## Quraşdırma ardıcıllığı

1. Supabase SQL Editor-də `supabase/vg43/01_install.sql` faylını tam olaraq Run edin.
   Yalnız yeni şəxsi yazışma seçimləri cədvəli, öz hesabına oxuma siyasəti və qorunan funksiya yaradılır.
   Mövcud cədvəllərin məlumatları, triggerləri və RLS qaydaları dəyişdirilmir.
2. `supabase/vg43/02_verify.sql` faylını Run edin.
   İlk quraşdırmada chat_preferences=0, rls=true, authenticated_read=true,
   authenticated_direct_write=false, anon_read=false, authenticated_rpc=true, anon_rpc=false gözlənilir.
3. Supabase Edge Functions → send-push → Code bölməsində
   `supabase/functions/send-push/index.ts` faylını Deploy edin.
   Mövcud VAPID açarlarını, dispatch secret-i və Verify JWT konfiqurasiyasını olduğu kimi saxlayın.
4. Arxivdəki HTML, assets, admin/index.html və service-worker.js fayllarını GitHub-da eyni yollara yazın.
   Admin index-də yalnız ortaq JavaScript fayllarının keş versiyası yenilənib; Studio toxunulmayıb.
   SQL və sənədin GitHub-a yüklənməsi məcburi deyil. Edge Function üçün faktiki deploy 3-cü addımdadır.
5. GitHub Pages yayımlandıqdan sonra PWA-nı yenidən açın və bir dəfə yeniləyin.
   Yeni keş versiyası: avtovip-shell-vg43r2-1.

## Dəyişikliklər

- Ana səhifənin ürək düyməsi və Sevimlilər siyahısı listing_likes cədvəlindən istifadə edir.
  Bookmark/saxlanılanlar favorites cədvəlində qalır. Köhnə saxlanılanlar silinmir və avtomatik köçürülmür.
- Profil paketlərinin təsdiq dialoqu açıq temada kontrastlıdır.
- Hesaba aid avatar URL-i ilk renderdə təhlükəsiz şəkildə keşdən bərpa edilir, server məlumatı ilə sinxronlaşır.
- Öz və başqa istifadəçinin profilində kredit (sarı) və barter (yaşıl) nişanları elan şəkillərinin sağ aşağısında görünür.
- Mesaj siyahısında uzun basdıqda pin, səs və silmə düymələri görünür.
  Maksimum 3 pin SQL səviyyəsində qorunur. Səssiz seçim hesab sahibinə aiddir, mesajı/badge-i gizlətmir.
  Açıq tətbiqdə səs söndürülür, fon push-da silent parametri göndərilir. Cihazın OS/brauzer dəstəyi nəzərə alınmalıdır.
- Başqa istifadəçinin profilində Lent və Reels desktop-da 5 sütundur. Mövcud posterlər və görünən video kartların təxirə salınmış yüklənməsi istifadə olunur.
- Bildiriş sayının arxa planı qırmızı, rəqəmi ağ; hər iki temada kontrastlıdır.

## Test

Ayrı iki hesabla elan bəyən, Sevimlilər səhifəsini yoxla; bookmark ayrıca Saxlanılanlarda qalmalıdır. Elan detalında ürəyi iki dəfə dəyiş.
Öz və başqa profildə kredit/barter nişanını, açıq temada paket dialoqu və bildiriş sayını yoxla.
3 söhbəti pinlə, 4-cü pin cəhdində limit; pin çıxarılandan sonra yenisini pinlə.
Səssiz söhbətdən və başqa söhbətdən test mesajı göndər; səs fərqini və bildiriş sayını yoxla.
Desktop Lent/Reels 5 sütunu və mobil görünüşü yoxla.

Statik JavaScript yoxlamaları və lokal funksional testlər aparılıb. Canlı Supabase və cihaz testləri burada aparılmayıb.

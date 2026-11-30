(() => {
  'use strict';

  const policies = {
    az: [
      'Qaydalar və şərtlər',
      ['İstifadəçi müqaviləsi', 'AvtoVIP elan yerləşdirmək, nəqliyyat vasitəsi və texnika axtarmaq, paylaşım etmək və əlaqə saxlamaq üçün platformadır. Hesab məlumatlarını düzgün saxlayın və giriş məlumatlarınızı paylaşmayın. Elan sahibi qiymətin, təsvirin, şəkillərin və satış hüququnun düzgünlüyünə cavabdehdir. Alıcı və satıcı razılaşmanın şərtlərini öz aralarında müəyyən edirlər. Ödənişdən əvvəl nəqliyyat vasitəsini və sənədləri yoxlayın.'],
      ['Elan və icma qaydaları', 'Elanı uyğun kateqoriyada yerləşdirin, mühüm qüsurları və qiyməti açıq göstərin. Saxta, aldadıcı və təkrar elanlar, spam, dələduzluq, təhdid, təhqir və başqasının şəxsi məlumatlarını icazəsiz yaymaq qadağandır. Yalnız yayımlamağa hüququnuz olan mətn, şəkil və videoları paylaşın.'],
      ['Məxfilik və fərdi məlumatlar', 'AvtoVIP hesab və profil məlumatlarından, yerləşdirdiyiniz məzmundan, yazışmalardan və xidmətə aid texniki məlumatlardan hesabın işləməsi, əlaqə, moderasiya və təhlükəsizlik üçün istifadə edir. Açıq profil, elan və məkan məlumatları digər istifadəçilərə görünə bilər. Məkan funksiyaları cihaz icazəsindən istifadə edə bilər. Dil, tema və səs seçimi brauzerdə saxlanılır. Məlumatlar xidmətin göstərilməsi, təhlükəsizlik və qanuni öhdəliklər üçün lazım olan müddətdə saxlanıla bilər. Hesab və məlumat sorğularında operatorun təsdiqlənmiş əlaqə kanalı istifadə edilməlidir.'],
      ['Ödənişli xidmətlər', 'Elanlar, Lent, Reels və hekayə paylaşımları pulsuzdur. VIP, Premium, təsdiq nişanı və məkan abunəliyi kimi xidmətlər üçün sifarişdən əvvəl göstərilən məbləği, valyutanı və müddəti yoxlayın. Ödəniş və ya qaytarma ilə bağlı müraciət üçün əməliyyatın tarixini və identifikatorunu saxlayın. Tətbiq olunan məcburi istehlakçı hüquqları qüvvədədir.'],
      ['Şikayət və moderasiya', 'Şübhəli elan və ya məzmunda mövcud olduqda «Şikayət et» funksiyasından istifadə edin. Arzuolunmaz əlaqəni dayandırmaq üçün mövcud bloklama funksiyasından istifadə edə bilərsiniz. Qayda pozuntusu araşdırıla və məzmunun görünməsi və ya hesabın istifadəsi məhdudlaşdırıla bilər.'],
    ],
    en: [
      'Policies and terms',
      ['User agreement', 'AvtoVIP is a platform for advertising and finding vehicles and equipment, sharing content and getting in touch. Keep your account information accurate and your credentials private. Listing owners are responsible for accurate prices, descriptions and images and for having the right to sell. Buyers and sellers agree on transaction terms directly. Inspect the vehicle or equipment and its documents before paying.'],
      ['Listing and community rules', 'Choose the appropriate category and disclose material defects and the price clearly. Fake, misleading or duplicate listings, spam, scams, threats, harassment and publishing someone else’s private information without permission are prohibited. Share only text, images and videos you have the right to publish.'],
      ['Privacy and personal data', 'AvtoVIP uses account and profile details, submitted content, messages and service-related technical data for account operation, communication, moderation and security. Public profile, listing and place information may be visible to other users. Location features may use device permission. Language, theme and sound preferences are saved in the browser. Data may be retained as needed for service delivery, security and legal obligations. Use the operator’s confirmed contact channel for account and data requests.'],
      ['Paid services', 'Listings, Feed, Reels and Stories are free to post. Check the displayed price, currency and duration before ordering a service such as VIP, Premium, verification or a place subscription. Keep the transaction date and reference for payment or refund requests. Applicable mandatory consumer rights remain in effect.'],
      ['Reports and moderation', 'Use the report feature where available on suspicious listings or content. Use the available blocking feature to stop unwanted contact. Rule violations may be reviewed and may lead to restrictions on content visibility or account use.'],
    ],
    ru: [
      'Правила и условия',
      ['Пользовательское соглашение', 'AvtoVIP — платформа для размещения объявлений, поиска транспорта и техники, публикаций и общения. Указывайте достоверные данные аккаунта и храните данные для входа в тайне. Автор объявления отвечает за цену, описание, фотографии и право продажи. Покупатель и продавец согласуют условия сделки напрямую. Перед оплатой осмотрите транспорт или технику и проверьте документы.'],
      ['Правила объявлений и сообщества', 'Выбирайте подходящую категорию, явно указывайте цену и существенные дефекты. Запрещены поддельные, вводящие в заблуждение и повторные объявления, спам, мошенничество, угрозы, оскорбления и разглашение чужих личных данных без согласия. Публикуйте только те материалы, на которые у вас есть права.'],
      ['Конфиденциальность и персональные данные', 'AvtoVIP использует данные аккаунта, профиля, публикаций, переписки и технические данные для работы аккаунта, общения, модерации и безопасности. Публичный профиль, объявления и сведения о местах могут быть видны другим. Для геолокации может требоваться разрешение устройства. Настройки языка, темы и звука хранятся в браузере. Данные могут храниться в течение срока, необходимого для работы сервиса, безопасности и выполнения законных обязательств. Для запросов об аккаунте или данных используйте подтверждённый канал связи оператора.'],
      ['Платные услуги', 'Размещение объявлений, постов, Reels и историй бесплатно. Перед заказом VIP, Premium, значка верификации или подписки для места проверьте цену, валюту и срок действия. Для обращения по поводу оплаты или возврата сохраните дату и идентификатор операции. Обязательные права потребителей действуют в соответствии с применимым законодательством.'],
      ['Жалобы и модерация', 'Сообщайте о подозрительных объявлениях и материалах через кнопку жалобы, если она доступна. Для прекращения нежелательного общения используйте блокировку. Нарушение правил может привести к проверке и ограничению видимости материалов или доступа к аккаунту.'],
    ],
    tr: [
      'Kurallar ve koşullar',
      ['Kullanıcı sözleşmesi', 'AvtoVIP araç ve ekipman ilanı vermek, arama yapmak, içerik paylaşmak ve iletişim kurmak için bir platformdur. Hesap bilgilerinizi doğru tutun ve giriş bilgilerinizi paylaşmayın. İlan sahibi fiyatın, açıklamanın ve görsellerin doğruluğundan ve satış hakkından sorumludur. Alıcı ve satıcı işlem şartlarını doğrudan kararlaştırır. Ödeme yapmadan önce aracı veya ekipmanı ve belgelerini inceleyin.'],
      ['İlan ve topluluk kuralları', 'Uygun kategoriyi seçin, fiyatı ve önemli kusurları açıkça yazın. Sahte, yanıltıcı ve tekrarlanan ilanlar, spam, dolandırıcılık, tehdit, hakaret ve başkasının kişisel bilgilerini izinsiz yayımlamak yasaktır. Yalnızca yayımlama hakkınız olan metin, görsel ve videoları paylaşın.'],
      ['Gizlilik ve kişisel veriler', 'AvtoVIP hesap ve profil bilgilerini, gönderdiğiniz içerikleri, mesajları ve teknik verileri hesabın işleyişi, iletişim, moderasyon ve güvenlik için kullanır. Herkese açık profil, ilan ve mekân bilgileri diğer kullanıcılara görünebilir. Konum özellikleri cihaz iznini kullanabilir. Dil, tema ve ses tercihleri tarayıcıda saklanır. Veriler hizmet, güvenlik ve yasal yükümlülükler için gerekli süre boyunca saklanabilir. Hesap ve veri talepleri için işletmecinin doğrulanmış iletişim kanalını kullanın.'],
      ['Ücretli hizmetler', 'İlan, akış gönderisi, Reels ve hikâye paylaşmak ücretsizdir. VIP, Premium, doğrulama rozeti veya mekân aboneliği siparişinden önce fiyatı, para birimini ve süreyi kontrol edin. Ödeme veya iade talebi için işlem tarihini ve referansını saklayın. Uygulanabilir zorunlu tüketici hakları geçerlidir.'],
      ['Şikâyetler ve moderasyon', 'Şüpheli ilan veya içerikler için varsa şikâyet işlevini kullanın. İstenmeyen iletişimi durdurmak için engelleme özelliğini kullanabilirsiniz. Kural ihlalleri incelenebilir ve içerik görünürlüğü veya hesabın kullanımı kısıtlanabilir.'],
    ],
    ka: [
      'წესები და პირობები',
      ['მომხმარებლის შეთანხმება', 'AvtoVIP არის ტრანსპორტისა და ტექნიკის განცხადებების განთავსების, ძიების, კონტენტის გაზიარებისა და კომუნიკაციის პლატფორმა. მიუთითეთ ზუსტი მონაცემები და დაიცავით ანგარიშზე შესვლის ინფორმაცია. განცხადების ავტორი პასუხს აგებს ფასის, აღწერისა და ფოტოების სიზუსტეზე და გაყიდვის უფლებაზე. მყიდველი და გამყიდველი გარიგების პირობებზე პირდაპირ თანხმდებიან. გადახდამდე შეამოწმეთ ტრანსპორტი ან ტექნიკა და დოკუმენტები.'],
      ['განცხადებებისა და საზოგადოების წესები', 'აირჩიეთ შესაბამისი კატეგორია და მკაფიოდ მიუთითეთ ფასი და მნიშვნელოვანი ნაკლოვანებები. აკრძალულია ყალბი, შეცდომაში შემყვანი და დუბლირებული განცხადებები, სპამი, თაღლითობა, მუქარა, შეურაცხყოფა და სხვისი პირადი ინფორმაციის უნებართვო გამოქვეყნება. გააზიარეთ მხოლოდ მასალა, რომლის გამოქვეყნების უფლებაც გაქვთ.'],
      ['კონფიდენციალურობა და პერსონალური მონაცემები', 'AvtoVIP იყენებს ანგარიშისა და პროფილის მონაცემებს, გამოქვეყნებულ მასალას, მიმოწერასა და ტექნიკურ მონაცემებს ანგარიშის მუშაობის, კომუნიკაციის, მოდერაციისა და უსაფრთხოებისთვის. საჯარო პროფილი, განცხადებები და ადგილების მონაცემები შეიძლება სხვებისთვისაც ჩანდეს. მდებარეობის ფუნქციებს შეიძლება მოწყობილობის ნებართვა დასჭირდეს. ენის, თემისა და ხმის პარამეტრები ინახება ბრაუზერში. მონაცემები შეიძლება ინახებოდეს მომსახურების, უსაფრთხოებისა და კანონიერი ვალდებულებებისთვის საჭირო ვადით. ანგარიშისა და მონაცემების შესახებ მოთხოვნებისთვის გამოიყენეთ ოპერატორის დადასტურებული საკონტაქტო არხი.'],
      ['ფასიანი მომსახურება', 'განცხადებების, ლენტის პოსტების, Reels-ისა და ისტორიების გამოქვეყნება უფასოა. VIP-ის, Premium-ის, დადასტურების ნიშნის ან ადგილის გამოწერის შეკვეთამდე გადაამოწმეთ ფასი, ვალუტა და ვადა. გადახდის ან თანხის დაბრუნების მოთხოვნისთვის შეინახეთ ოპერაციის თარიღი და ნომერი. მომხმარებლის კანონით დაცული სავალდებულო უფლებები ძალაში რჩება.'],
      ['საჩივრები და მოდერაცია', 'საეჭვო განცხადების ან კონტენტის შემთხვევაში გამოიყენეთ საჩივრის ფუნქცია, თუ ის ხელმისაწვდომია. არასასურველი კომუნიკაციის დასასრულებლად შეგიძლიათ გამოიყენოთ დაბლოკვა. წესების დარღვევისას შეიძლება შეიზღუდოს მასალის ხილვადობა ან ანგარიშის გამოყენება.'],
    ],
  };

  const root = document.querySelector('#settingsPolicies');
  if (!root) return;
  const render = () => {
    const [title, ...items] = policies[document.documentElement.lang] || policies.az;
    const heading = document.createElement('h3');
    heading.id = 'settingsPoliciesTitle';
    heading.textContent = title;
    const sections = items.map(([label, text]) => {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = label;
      const body = document.createElement('p');
      body.textContent = text;
      details.append(summary, body);
      return details;
    });
    root.replaceChildren(heading, ...sections);
  };
  render();
  window.addEventListener('avtovip:language', render);
})();

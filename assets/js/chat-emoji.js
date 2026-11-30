(() => {
  const picker = document.querySelector('#chatEmojiPicker');
  if (!picker) return;

  const catalog = [
    ['🕒', ''],
    ['😀', `
      😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥳 🤩
      🥰 😍 😘 😗 ☺️ 😚 😙 🥲 🥹 🫶
      😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🤔 🫡 🤠 🥸 😎 🤓 🧐
      🤐 🤨 😐 😑 😶 🫥 😏 😒 🙄 😬 😮‍💨 🤥 🫠
      😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 😵‍💫 🤯 🥱
      😕 🫤 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫
      😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽 👾 🤖`],
    ['👋', `
      👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 🫵 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦵 🦶 👂 🦻 👃 🧠 🫀 🫁 🦷 🦴 👀 👁️ 👅 👄 🫦
      🤷‍♂️ 🤷‍♀️ 🤦‍♂️ 🤦‍♀️ 🙋‍♂️ 🙋‍♀️ 🙇‍♂️ 🙇‍♀️ 💁‍♂️ 💁‍♀️ 🙅‍♂️ 🙅‍♀️ 🙆‍♂️ 🙆‍♀️ 🧏‍♂️ 🧏‍♀️ 💆‍♂️ 💆‍♀️ 💇‍♂️ 💇‍♀️
      🚶‍♂️ 🚶‍♀️ 🏃‍♂️ 🏃‍♀️ 💃 🕺 👯‍♂️ 👯‍♀️ 🧖‍♂️ 🧖‍♀️ 🧗‍♂️ 🧗‍♀️ 🧘‍♂️ 🧘‍♀️ 🏋️‍♂️ 🏋️‍♀️ 🚴‍♂️ 🚴‍♀️ 🏊‍♂️ 🏊‍♀️`],
    ['❤️', `
      ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 ❤️‍🩹 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟
      💯 💢 💥 💫 💦 💨 🕳️ 💬 👁️‍🗨️ 🗨️ 🗯️ 💭 💤 💮 ♨️
      ✅ ❌ ❓ ❗ ‼️ ⁉️ 🚫 ⭕ 🔞 📵 🚯 🚱 🚷 🚳 ⚠️ 🚸 ⛔ 🛑 ♻️ ⚜️ 🔱 🔰 ✳️ ❇️ 🔔 🔕 🔇 🔈 🔉 🔊
      ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ ⛎ ♾️ ☯️ ☮️ ✝️ ☪️ 🕉️ ☸️ ✡️ 🔯`],
    ['🐾', `
      🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐽 🐸 🐵 🙈 🙉 🙊 🐒 🦍 🦧 🐕 🐩 🐺 🦝 🐈 🐈‍⬛ 🐎 🦄 🦓 🦌 🦬 🐂 🐃 🐄 🐖 🐗 🐏 🐑 🐐 🐪 🐫 🦙 🦒 🐘 🦣 🦏 🦛 🐁 🐀 🦔 🦇 🦥 🦦 🦨 🦘 🦡
      🐔 🐓 🐣 🐤 🐥 🐦 🐧 🕊️ 🦅 🦆 🦢 🦉 🦤 🪶 🦩 🦚 🦜 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦞 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🦭
      🐌 🦋 🐛 🐜 🐝 🪲 🐞 🦗 🪳 🕷️ 🕸️ 🦂 🦟 🪰 🪱 💐 🌸 💮 🪷 🏵️ 🌹 🥀 🌺 🌻 🌼 🌷 🌱 🪴 🌲 🌳 🌴 🌵 🌾 🌿 ☘️ 🍀 🍁 🍂 🍃
      🌍 🌎 🌏 🌐 🌑 🌒 🌓 🌔 🌕 🌖 🌗 🌘 🌙 🌚 🌛 🌜 ☀️ 🌝 🌞 🪐 ⭐ 🌟 🌠 🌌 ☁️ ⛅ ⛈️ 🌤️ 🌥️ 🌦️ 🌧️ 🌨️ 🌩️ 🌪️ 🌫️ 🌬️ 🌀 🌈 🌂 ☂️ ☔ ⛱️ ⚡ ❄️ ☃️ ⛄ ☄️ 🔥 💧 🌊`],
    ['🍔', `
      🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠
      🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🦴 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🥫 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🦪 🍤 🍙 🍚 🍘 🍥 🥠 🥮 🍢 🍡
      🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯
      🥛 🍼 🫖 ☕ 🍵 🧃 🥤 🧋 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🧉 🍾 🧊`],
    ['🎮', `
      🎉 🎊 🎈 🎁 🎀 🎗️ 🎟️ 🎫 🎖️ 🏆 🏅 🥇 🥈 🥉 🧨 🎆 🎇 🪄 🔮 🧿
      ⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🪂
      🎮 🕹️ 🎰 🎲 🧩 🧸 🪅 🪆 ♠️ ♥️ ♦️ ♣️ ♟️ 🃏 🀄 🎴 🎭 🖼️ 🎨 🧵 🪡 🧶 🪢
      🎬 🎤 🎧 🎼 🎹 🥁 🪘 🎷 🎺 🪗 🎸 🪕 🎻 🎲 📺 📷 📸 📹 🎥 📽️ 🎞️`],
    ['✈️', `
      🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🦯 🦽 🦼 🛴 🚲 🛵 🏍️ 🛺 🚨 🚔 🚍 🚘 🚖 🚡 🚠 🚟 🚃 🚋 🚞 🚝 🚄 🚅 🚈 🚂 🚆 🚇 🚊 🚉 ✈️ 🛫 🛬 🛩️ 💺 🛰️ 🚀 🛸 🚁 🛶 ⛵ 🚤 🛥️ 🛳️ ⛴️ 🚢
      🏠 🏡 🏘️ 🏚️ 🏗️ 🏭 🏢 🏬 🏣 🏤 🏥 🏦 🏨 🏪 🏫 🏩 💒 🏛️ ⛪ 🕌 🕍 🛕 🕋 ⛩️ ⛲ ⛺ 🌁 🌃 🏙️ 🌄 🌅 🌆 🌇 🌉 🎠 🛝 🎡 🎢 💈 🎪 🏔️ ⛰️ 🌋 🗻 🏕️ 🏖️ 🏜️ 🏝️ 🏞️ 🏟️ 🗺️ 🧭 📍 ⛽ 🚧 🚦 🚥 🚏 ⚓`],
    ['💡', `
      ⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🖲️ 🕹️ 🗜️ 💽 💾 💿 📀 📼 📷 📸 📹 🎥 📽️ 🎞️ 📞 ☎️ 📟 📠 📺 📻 🎙️ 🎚️ 🎛️ 🧭 ⏱️ ⏲️ ⏰ 🕰️ ⌛ ⏳ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🛢️
      💸 💵 💴 💶 💷 🪙 💰 💳 💎 ⚖️ 🪜 🧰 🪛 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪚 🔩 ⚙️ 🪤 🧱 ⛓️ 🧲 🔫 💣 🧨 🪓 🔪 🗡️ ⚔️ 🛡️ 🚬 ⚰️ 🪦 ⚱️ 🏺 🔮 📿 🧿 💈 ⚗️ 🔭 🔬 🕳️ 🩹 🩺 💊 💉 🩸 🧬 🦠 🧫 🧪 🌡️ 🧹 🪠 🧺 🧻 🚽 🚰 🚿 🛁 🛀 🧼 🪥 🪒 🧽 🪣 🧴 🛎️ 🔑 🗝️ 🚪 🪑 🛋️ 🛏️ 🛌 🧸 🪆 🖼️ 🪞 🪟 🛍️ 🛒 🎁 🎈 🎏 🎀 🪄 🪅 🎊 🎉 🎎 🏮 🎐 🧧 ✉️ 📩 📨 📧 💌 📥 📤 📦 🏷️ 🪧 📪 📫 📬 📭 📮 📯 📜 📃 📄 📑 🧾 📊 📈 📉 🗒️ 🗓️ 📆 📅 🗑️ 📇 🗃️ 🗳️ 🗄️ 📋 📁 📂 🗂️ 🗞️ 📰 📓 📔 📒 📕 📗 📘 📙 📚 📖 🔖 🔗 📎 🖇️ 📐 📏 🧮 📌 📍 ✂️ 🖊️ 🖋️ ✒️ 🖌️ 🖍️ 📝 ✏️ 🔍 🔎 🔏 🔐 🔒 🔓
      👓 🕶️ 🥽 🥼 🦺 👔 👕 👖 🧣 🧤 🧥 🧦 👗 👘 🥻 🩱 🩲 🩳 👙 👚 👛 👜 👝 🛍️ 🎒 🩴 👞 👟 🥾 🥿 👠 👡 🩰 👢 👑 👒 🎩 🎓 🧢 🪖 ⛑️ 📿 💄 💍 💎`],
  ].map(([icon, items]) => [icon, [...new Set(items.trim().split(/\s+/).filter(Boolean))]]);

  const labels = {
    az: ['Son istifadə olunanlar', 'Üz ifadələri və emosiyalar', 'Jestlər, insanlar və hərəkət', 'Ürəklər, işarələr və bürclər', 'Təbiət, heyvanlar və hava', 'Yemək və içkilər', 'Əyləncə, idman və musiqi', 'Səyahət, nəqliyyat və məkanlar', 'Əşyalar, texnologiya və geyim'],
    en: ['Recently used', 'Faces and emotions', 'Gestures, people and movement', 'Hearts, symbols and zodiac', 'Nature, animals and weather', 'Food and drinks', 'Entertainment, sports and music', 'Travel, transport and places', 'Objects, technology and clothing'],
    ru: ['Недавние', 'Лица и эмоции', 'Жесты, люди и движение', 'Сердца, символы и знаки зодиака', 'Природа, животные и погода', 'Еда и напитки', 'Развлечения, спорт и музыка', 'Путешествия, транспорт и места', 'Предметы, технологии и одежда'],
    tr: ['Son kullanılanlar', 'Yüz ifadeleri ve duygular', 'Hareketler, insanlar ve etkinlikler', 'Kalpler, simgeler ve burçlar', 'Doğa, hayvanlar ve hava durumu', 'Yiyecek ve içecekler', 'Eğlence, spor ve müzik', 'Seyahat, ulaşım ve yerler', 'Eşyalar, teknoloji ve giyim'],
    ka: ['ბოლოს გამოყენებული', 'სახეები და ემოციები', 'ჟესტები, ადამიანები და მოძრაობა', 'გულები, სიმბოლოები და ზოდიაქო', 'ბუნება, ცხოველები და ამინდი', 'საკვები და სასმელი', 'გართობა, სპორტი და მუსიკა', 'მოგზაურობა, ტრანსპორტი და ადგილები', 'ნივთები, ტექნოლოგია და ტანსაცმელი'],
  };
  const defaults = '😂 ❤️ 🤣 👍 😭 🙏 😘 🥰 😍 😊 🔥 🥳 😎 😁 😅 🙌 👏 🤔 😏 😢 😉 😀 🤩 😆 🤗 💯 ✨ 💕 🤝 🤷‍♂️ 💪 😜 🎉 😇 😮 💔 🚗'.split(' ').filter((emoji, index, all) => all.indexOf(emoji) === index);
  const known = new Set([...defaults, ...catalog.flatMap(([, items]) => items)]);
  const storageKey = 'avtovip-chat-emoji-recent';
  let recent = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) recent = [...new Set(saved.filter(emoji => known.has(emoji)))].slice(0, 72);
  } catch {}

  const categories = picker.querySelector('.av-emoji-categories');
  const scroll = picker.querySelector('.av-emoji-scroll');
  const grid = picker.querySelector('.av-emoji-grid');
  const trigger = document.querySelector('#chatEmojiBtn');
  const input = document.querySelector('#chatInput');
  let active = 0;

  function makeButton(emoji) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = emoji;
    return button;
  }

  const categoryButtons = catalog.map(([icon], index) => {
    const button = makeButton(icon);
    button.setAttribute('aria-controls', scroll.id);
    button.addEventListener('click', () => showCategory(index));
    categories.append(button);
    return button;
  });

  function translate() {
    const copy = labels[document.documentElement.lang] || labels.az;
    categoryButtons.forEach((button, index) => {
      button.title = copy[index];
      button.setAttribute('aria-label', copy[index]);
    });
    scroll.setAttribute('aria-label', copy[active]);
  }

  function showCategory(index) {
    active = index;
    categoryButtons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    const items = index ? catalog[index][1] : [...new Set([...recent, ...defaults])].slice(0, Math.max(36, recent.length));
    grid.replaceChildren(...items.map(emoji => {
      const button = makeButton(emoji);
      button.dataset.emoji = emoji;
      return button;
    }));
    scroll.scrollTop = 0;
    translate();
  }

  // Existing composer owns insertion, selection state and closing on send.
  picker.addEventListener('click', event => {
    const emoji = event.target.closest('[data-emoji]')?.dataset.emoji;
    if (!emoji) return;
    const selectedLength = input.selectionEnd - input.selectionStart;
    if (input.maxLength >= 0 && input.value.length - selectedLength + emoji.length > input.maxLength) {
      event.stopImmediatePropagation();
      return;
    }
    recent = [emoji, ...recent.filter(item => item !== emoji)].slice(0, 72);
    try { localStorage.setItem(storageKey, JSON.stringify(recent)); } catch {}
  });

  document.addEventListener('click', event => {
    if (trigger.contains(event.target) && !picker.hidden) showCategory(0);
  });
  picker.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    trigger.click();
    trigger.focus();
  });
  window.addEventListener('avtovip:language', translate);
  showCategory(0);
})();

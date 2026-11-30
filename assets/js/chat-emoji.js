(() => {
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
  const triggerLabels = { az: 'İfadələr', en: 'Emojis', ru: 'Эмодзи', tr: 'Emojiler', ka: 'ემოჯი' };
  const defaults = '😂 ❤️ 🤣 👍 😭 🙏 😘 🥰 😍 😊 🔥 🥳 😎 😁 😅 🙌 👏 🤔 😏 😢 😉 😀 🤩 😆 🤗 💯 ✨ 💕 🤝 🤷‍♂️ 💪 😜 🎉 😇 😮 💔 🚗'.split(' ').filter((emoji, index, all) => all.indexOf(emoji) === index);
  const known = new Set([...defaults, ...catalog.flatMap(([, items]) => items)]);
  const storageKey = 'avtovip-chat-emoji-recent';
  let pickerSequence = 0;
  function readRecent() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(saved)) return [...new Set(saved.filter(emoji => known.has(emoji)))].slice(0, 72);
    } catch {}
    return [];
  }

  function mount(picker, trigger, input, { externalComposer = false } = {}) {
    if (!picker || !trigger || !input) return;
    if (!picker.id) picker.id = 'avCommentEmoji' + (++pickerSequence);
    if (!externalComposer) {
      picker.classList.add('av-comment-emoji-panel');
      picker.innerHTML = '<div class="av-emoji-categories"></div><div class="av-emoji-scroll" role="region" tabindex="0"><div class="av-emoji-grid"></div></div>';
      picker.querySelector('.av-emoji-scroll').id = picker.id + 'Scroll';
      trigger.setAttribute('aria-controls', picker.id);
      trigger.setAttribute('aria-expanded', 'false');
    }

    const categories = picker.querySelector('.av-emoji-categories');
    const scroll = picker.querySelector('.av-emoji-scroll');
    const grid = picker.querySelector('.av-emoji-grid');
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
      if (!externalComposer) trigger.setAttribute('aria-label', (triggerLabels[document.documentElement.lang] || triggerLabels.az));
    }

    function showCategory(index) {
      active = index;
      categoryButtons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
      const recent = readRecent();
      const items = index ? catalog[index][1] : [...new Set([...recent, ...defaults])].slice(0, Math.max(36, recent.length));
      grid.replaceChildren(...items.map(emoji => {
        const button = makeButton(emoji);
        button.dataset.emoji = emoji;
        return button;
      }));
      scroll.scrollTop = 0;
      translate();
    }

    picker.addEventListener('click', event => {
      const emoji = event.target.closest('[data-emoji]')?.dataset.emoji;
      if (!emoji) return;
      const selectedLength = input.selectionEnd - input.selectionStart;
      if (input.maxLength >= 0 && input.value.length - selectedLength + emoji.length > input.maxLength) {
        event.stopImmediatePropagation();
        return;
      }
      if (!externalComposer) {
        const start = input.selectionStart;
        input.setRangeText(emoji, start, input.selectionEnd, 'end');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const recent = [emoji, ...readRecent().filter(item => item !== emoji)].slice(0, 72);
      try { localStorage.setItem(storageKey, JSON.stringify(recent)); } catch {}
    }, { capture: externalComposer });

    function setOpen(open) {
      picker.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if (open) showCategory(0);
    }

    if (externalComposer) {
      new MutationObserver(() => { if (!picker.hidden) showCategory(0); }).observe(picker, { attributes: true, attributeFilter: ['hidden'] });
      window.addEventListener('avtovip:language', translate);
    } else {
      trigger.addEventListener('click', event => {
        event.stopPropagation();
        if (picker.hidden && document.activeElement === input) input.blur();
        setOpen(picker.hidden);
      });
      trigger.addEventListener('pointerdown', event => {
        if (document.activeElement === input) event.preventDefault();
      });
      input.addEventListener('focus', () => setOpen(false));
      input.form?.addEventListener('submit', () => setOpen(false));
    }
    picker.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      if (externalComposer) trigger.click();
      else setOpen(false);
      trigger.focus();
    });
    showCategory(0);
  }
  window.avCommentEmoji = mount;

  const picker = document.querySelector('#chatEmojiPicker');
  const trigger = document.querySelector('#chatEmojiBtn');
  const input = document.querySelector('#chatInput');
  // Chat keeps its own insertion and toggle handlers.
  window.addEventListener('DOMContentLoaded', () => {
    mount(picker, trigger, input, { externalComposer: true });
  }, { once: true });
})();

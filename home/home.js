const COPY = {
  en: {
    headerNote: 'Ideas you can see and hear',
    eyebrow: 'Math, made playful',
    lede: 'Explore ideas through motion, sound and interactive simulations—one beautiful concept at a time.',
    mascotLabel: 'YOUR MATH GUIDE',
    mascotText: 'Ready when curiosity strikes.',
    experiencesKicker: 'INTERACTIVE EXPERIENCES',
    experiencesCount: '5 ways to explore',
    soundKicker: 'SOUND FROM FUNCTIONS',
    soundDescription: 'Type a formula. Watch it move. Hear its shape become music.',
    fourierKicker: 'WAVES BECOME DRAWINGS',
    fourierDescription: 'Build complex drawings from rotating circles and simple waves.',
    simulationKicker: 'SYMBOLS IN MOTION',
    simulationDescription: 'Build a band of math symbols and watch each one morph into the next.',
    christmasKicker: 'FUNCTIONS THAT FEEL THE BEAT',
    christmasDescription: 'Pick a festive function and watch it bounce, morph and dance to a public-domain tune.',
    physicsKicker: 'MATH WITH REAL FORCES',
    physicsDescription: 'Drop symbols, stretch waves, balance equations and uncover π through interactive physics.',
    playNow: 'Play now',
  },
  vi: {
    headerNote: 'Ý tưởng nhìn thấy và nghe được',
    eyebrow: 'Toán học, vui mà dễ hiểu',
    lede: 'Khám phá ý tưởng bằng chuyển động, âm thanh và mô phỏng tương tác—từng khái niệm đẹp một.',
    mascotLabel: 'NGƯỜI DẪN ĐƯỜNG TOÁN HỌC',
    mascotText: 'Sẵn sàng khi bạn tò mò.',
    experiencesKicker: 'TRẢI NGHIỆM TƯƠNG TÁC',
    experiencesCount: '5 cách khám phá',
    soundKicker: 'ÂM THANH TỪ HÀM SỐ',
    soundDescription: 'Nhập công thức, theo dõi chuyển động và nghe hình dạng biến thành âm nhạc.',
    fourierKicker: 'SÓNG BIẾN THÀNH NÉT VẼ',
    fourierDescription: 'Tạo hình vẽ phức tạp từ những vòng tròn quay và sóng đơn giản.',
    simulationKicker: 'KÝ HIỆU CHUYỂN ĐỘNG',
    simulationDescription: 'Tạo dải ký hiệu toán học và xem chúng biến hình nối tiếp nhau.',
    christmasKicker: 'HÀM SỐ BẮT NHỊP',
    christmasDescription: 'Chọn một hàm Giáng Sinh và xem nó nhún, biến hình theo giai điệu miễn phí bản quyền.',
    physicsKicker: 'TOÁN HỌC CÓ LỰC THẬT',
    physicsDescription: 'Thả ký hiệu, gảy sóng, cân phương trình và khám phá số π bằng vật lý tương tác.',
    playNow: 'Chơi ngay',
  },
};

const supportedLanguage = (value) => (value === 'vi' ? 'vi' : 'en');
let savedLanguage = 'en';
try { savedLanguage = localStorage.getItem('mmp_language'); } catch {}
let language = supportedLanguage(new URLSearchParams(location.search).get('lang') || savedLanguage);

function applyLanguage(next) {
  language = supportedLanguage(next);
  document.documentElement.lang = language;
  document.title = language === 'vi' ? 'Mind Math Play · Khám phá toán học' : 'Mind Math Play';
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = COPY[language][element.dataset.i18n];
  }
  document.querySelectorAll('[data-lang-option]').forEach((option) => {
    option.classList.toggle('active', option.dataset.langOption === language);
  });
  document.querySelector('#home-title').innerHTML = language === 'vi'
    ? 'Nhìn thấy. Nghe được.<br>Chạm vào để chơi.'
    : 'See it. Hear it.<br>Play with it.';
  document.querySelector('#language-toggle').setAttribute('aria-label', language === 'vi' ? 'Đổi sang tiếng Anh' : 'Switch to Vietnamese');
  try { localStorage.setItem('mmp_language', language); } catch {}
}

document.querySelector('#language-toggle').addEventListener('click', () => applyLanguage(language === 'en' ? 'vi' : 'en'));
applyLanguage(language);

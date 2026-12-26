const instagram = 'https://www.instagram.com/';
const post = code => instagram + 'p/' + code + '/';
const reel = code => instagram + 'reel/' + code + '/';

const thaiPost = post('Dgo78I5lBiJ');
const baliPost = post('Dg2D6WBlAso');
const chinaPost = post('DgW_iGIiCO7');

export const expeditions = {
  thailand: {
    sources: [thaiPost, reel('DgptrpzODJs'), post('Deb-ZF8CPm2')],
    gallery: [
      ['senmen-thai-islands', 'Пхи-Пхи с борта лодки', 'Қайықтан көрінген Пхи-Пхи', thaiPost],
      ['senmen-thailand', 'Побережье Таиланда', 'Тайланд жағалауы', thaiPost],
      ['senmen-thai-jungle', 'Активности в Таиланде', 'Тайландтағы белсенді демалыс', thaiPost],
    ],
    ru: {
      highlight: '8 дней · Пхукет и Пхи-Пхи',
      intro: 'Пхи-Пхи на катере, рафтинг, квадроциклы и зиплайн над джунглями.',
      ask: 'Восьмидневная программа сочетает отдых на Пхукете, поездку к Пхи-Пхи и активный день в джунглях.',
    },
    kz: {
      highlight: '8 күн · Пхукет және Пхи-Пхи',
      intro: 'Пхи-Пхиге катермен сапар, рафтинг, квадроцикл және джунгли үстіндегі зиплайн.',
      ask: 'Сегіз күндік бағдарламада Пхукеттегі демалыс, Пхи-Пхи сапары және джунглидегі белсенді күн бар.',
    },
  },
  bali: {
    sources: [post('Dhaj50XiB3F'), reel('DhFr53LIWui'), reel('DhNXNZqo65A')],
    gallery: [
      ['senmen-bali-batu', 'Куала-Лумпур', 'Куала-Лумпур', baliPost],
      ['senmen-bali-coast', 'Берег Нуса-Пениды', 'Нуса-Пенида жағалауы', baliPost],
      ['senmen-bali-waterfall', 'Пейзажи Бали', 'Бали көріністері', baliPost],
      ['senmen-bali', 'Alas Harum Bali', 'Alas Harum Bali', post('DgzLMZEoUvw')],
    ],
    ru: {
      highlight: 'Групповой тур · январь 2027',
      intro: '8–17 и 20–29 января. Куала-Лумпур и Бали, с возможностью добавить Сингапур.',
      ask: 'Проживание на виллах, экскурсии с гидом и плавание с дельфинами.',
    },
    kz: {
      highlight: 'Топтық тур · қаңтар 2027',
      intro: '8–17 және 20–29 қаңтар. Куала-Лумпур мен Бали, қалауыңыз бойынша Сингапур.',
      ask: 'Виллаларда тұру, гидпен экскурсиялар және дельфиндермен жүзу.',
    },
  },
  china: {
    sources: [chinaPost, reel('DgKaph9IwRb')],
    gallery: [
      ['senmen-china-night', 'Вечерний Китай', 'Кешкі Қытай', chinaPost],
      ['senmen-china', 'Виды Китая', 'Қытай көріністері', chinaPost],
      ['senmen-china-stay', 'Проживание в Китае', 'Қытайдағы қонақүй', reel('DgKaph9IwRb')],
    ],
    ru: {
      highlight: 'Авторский тур · Чунцин',
      intro: 'Шибати, смотровые площадки Янцзы и вечерняя подсветка Хунъядуна в Чунцине.',
      ask: 'Прогулка по историческому кварталу Шибати, виды на Янцзы и вечер у Хунъядуна.',
    },
    kz: {
      highlight: 'Авторлық тур · Чунцин',
      intro: 'Чунциндеги Шибати, Янцзы жағалауындағы шолу алаңдары және Хунъядунның кешкі шамдары.',
      ask: 'Шибати тарихи ауданындағы серуен, Янцзы көріністері және Хунъядун жанындағы кеш.',
    },
  },
};

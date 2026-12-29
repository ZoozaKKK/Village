/* People, goods, jokes. Every text is [Ukrainian, English]. */
(function () {
  'use strict';
  const SG = window.SG = window.SG || {};

  // face: eye and brow positions as shares of the picture; w is the width share on the stage
  const PEOPLE = {
    edik: { name: ['Едік', 'Edik'], trait: ['Ховає в кишеню й викидає з іншого боку', 'Pockets it and throws it out the other side'], face: null, anim: 'sway', exit: 'slide',
      ask: [['Беру за нал. Скільки?', 'Cash in hand. How much?'], ['Без зайвих питань. Ціна?', 'No questions asked. Price?'], ['Своїм дешевше?', 'Discount for a friend?']],
      yes: [['По руках, босе.', 'Deal, boss.'], ['Чисто спрацювали.', 'Smooth work.']], no: [['Усе. Мене тут не було.', 'I was never here.'], ['Усе, я пішов. Без образ.', 'I am out. No hard feelings.']] },
    khrystia: { name: ['Баба Христя', 'Granny Khrystia'], trait: ['Лякається й підкидає дуже високо', 'Panics and throws it very high'], face: { x: [0.38, 0.60], y: 0.30, brow: 0.228, s: 0.9 }, anim: 'fidget', exit: 'hop',
      ask: [['Ой, яке гарне! Почім?', 'Oh, how lovely! How much?'], ['Швиденько, у мене борщ на плиті!', 'Quick, my borscht is on the stove!'], ['Дам добру ціну, тільки не тягни!', 'I pay well, just don’t dawdle!']],
      yes: [['Тримай, дитино, і пиріжок візьми.', 'Here, dear, and take a pie.'], ['Ой, взяла!', 'Oh, I got it!']], no: [['Та щоб тобі дощ на сіно!', 'May it rain on your hay!'], ['Усе, борщ збіг!', 'Too late, the borscht boiled over!']] },
    olesia: { name: ['Олеся', 'Olesia'], trait: ['Знімає на відео, і час сповільнюється', 'Films it, and time slows down'], face: { x: [0.49, 0.71], y: 0.352, brow: 0.268, s: 0.95 }, anim: 'bounce', exit: 'spin',
      ask: [['Це для контенту. Скільки?', 'It is for content. How much?'], ['Я в ефірі! Яка ціна?', 'I am live! What is the price?'], ['Підписники просять купити!', 'My followers told me to buy it!']],
      yes: [['Лайк тобі й підписка!', 'You get a like and a follow!'], ['Розпаковка сьогодні ввечері!', 'Unboxing tonight!']], no: [['Я це в сторіс викладу!', 'This is going in my stories!'], ['Блокую тебе в реальному житті!', 'I am blocking you in real life!']] },
    mayor: { name: ['Сільський голова', 'Village mayor'], trait: ['Кидає низько. Його печатка рятує пів ціни', 'Throws low. His stamp saves half the price'], face: { x: [0.42, 0.59], y: 0.277, brow: 0.228, s: 0.75 }, anim: 'breathe', exit: 'march',
      ask: [['Розглянемо вашу пропозицію.', 'We shall consider your proposal.'], ['Громада зацікавлена. Ціна?', 'The community is interested. Price?'], ['Внесіть це до порядку денного.', 'Put it on the agenda.']],
      yes: [['Ухвалено одноголосно!', 'Approved unanimously!'], ['Поставте тут печатку.', 'Stamp it here.']], no: [['Засідання закрито!', 'The session is closed!'], ['Перенесемо на наступний квартал.', 'Postponed to next quarter.']] },
    farmer: { name: ['Фермер', 'Farmer'], trait: ['Просто підкидає', 'Just throws it back up'], face: { x: [0.45, 0.68], y: 0.355, brow: 0.28, s: 1 }, anim: 'nod', exit: 'walk',
      ask: [['Мені б у господарство. Почім?', 'I could use one on the farm. How much?'], ['Добра річ. Скільки?', 'Good stuff. How much?'], ['На картоплю поміняєш? Ні? Тоді почім?', 'Trade for potatoes? No? How much, then?']],
      yes: [['По руках!', 'Shake on it!'], ['Гарний торг, люблю таке.', 'Good haggling, I like it.']], no: [['Піду краще трактор помию.', 'I’d rather go and wash my tractor.'], ['За такі гроші сам зроблю!', 'For that money I’ll make my own!']] },
    goat: { name: ['Коза', 'The goat'], trait: ['Жує. Продай, поки не з’їла: дає на щабель більше', 'Chews. Sell before she swallows: pays one step more'], face: null, anim: 'chew', exit: 'hop',
      ask: [['Ме-е? (Скільки?)', 'Meh? (How much?)'], ['Ме! (Мені подобається.)', 'Meh! (I like it.)'], ['Ме-е-е. (Пахне смачно.)', 'Me-e-eh. (Smells tasty.)']],
      yes: [['Ме! (Мудре рішення.)', 'Meh! (Wise choice.)'], ['Ме-е. (Здачі не треба.)', 'Me-eh. (Keep the change.)']], no: [['МЕ! (Досить.)', 'MEH! (Enough.)'], ['ХРУМ!', 'CRUNCH!']] },
    // Secret guests. how: what to do to meet them; gift: what makes them special
    rich: { name: ['Пан Гонорій', 'Mister Honorius'], trait: ['Дешеве повертає, за дороге платить у півтора раза більше', 'Returns cheap things, pays 1.5 times for dear ones'], face: { x: [0.457, 0.69], y: 0.41, brow: 0.335, s: 1 }, anim: 'breathe', exit: 'march',
      how: ['Продай щось за 100 000 ₴ або дорожче', 'Sell something for 100 000 ₴ or more'], gift: ['Дешевого не бере й повертає в рогатку, а за дороге платить у півтора раза більше.', 'Sends cheap goods back to the sling and pays 1.5 times for dear ones.'],
      ask: [['Дешевого не показуйте.', 'Do not show me anything cheap.'], ['Мій кучер чекає. Ціна?', 'My coachman is waiting. Price?'], ['Це пасуватиме до мого другого палацу.', 'It will suit my second palace.']],
      yes: [['Загорніть. І базар теж загорніть.', 'Wrap it up. Wrap up the market too.'], ['Дрібниця.', 'A trifle.']], no: [['Мій час коштує дорожче!', 'My time costs more than that!'], ['Куплю сусіднє село.', 'I will buy the next village instead.']] },
    seer: { name: ['Ворожка Зоряна', 'Zoriana the seer'], trait: ['Показує, куди полетить далі', 'Shows where it flies next'], face: { x: [0.435, 0.624], y: 0.33, brow: 0.25, s: 0.9 }, anim: 'sway', exit: 'spin',
      how: ['Продай щось після чотирьох голів', 'Sell something after four heads'], gift: ['Коли річ торкнеться її, видно, куди вона полетить далі.', 'When she touches a thing, you see where it flies next.'],
      ask: [['Я знала, що ти це скажеш.', 'I knew you would say that.'], ['Зірки кажуть: торгуйся.', 'The stars say: haggle.'], ['Бачу гроші. Твої чи мої?', 'I see money. Yours or mine?']],
      yes: [['Так і мало статися.', 'It was meant to be.'], ['Лови передбачення!', 'Catch your prophecy!']], no: [['Я ще вранці знала, що піду.', 'I knew this morning I would leave.'], ['Меркурій проти!', 'Mercury is against it!']] },
    postman: { name: ['Листоноша Юрко', 'Yurko the postman'], trait: ['Додає посилку: один тап продає обидві', 'Adds a parcel: one tap sells both'], face: { x: [0.473, 0.70], y: 0.37, brow: 0.29, s: 1 }, anim: 'bounce', exit: 'walk',
      how: ['Дочекайся, щоб діда повернули 5 разів', 'Have Grandpa returned 5 times'], gift: ['Підкидає разом із товаром посилку. Один тап продає все, що летить угору.', 'Throws a parcel up together with your goods. One tap sells everything that rises.'],
      ask: [['Знову до діда! Я вже й адресу вивчив.', 'Grandpa again! I know the address by heart.'], ['Розпишіться тут. І тут. Почім?', 'Sign here. And here. How much?'], ['Маю посилку, не знаю чию.', 'I have a parcel and no idea whose.']],
      yes: [['Доставлено!', 'Delivered!'], ['Посилка ваша, я нічого не бачив.', 'The parcel is yours, I saw nothing.']], no: [['Не застав удома!', 'Nobody home!'], ['Поверну відправнику.', 'Return to sender.']] },
    colonel: { name: ['Полковник у відставці', 'Retired colonel'], trait: ['Рахує: три, два, один. На «один» платить удвічі', 'Counts three, two, one. Pays double on “one”'], face: { x: [0.45, 0.64], y: 0.335, brow: 0.255, s: 0.95 }, anim: 'nod', exit: 'march',
      how: ['Продай п’ять разів поспіль', 'Make five sales in a row'], gift: ['Тримає товар і рахує до одного. Тапни на «один» і отримай подвійну ціну.', 'Holds the goods and counts down. Tap on “one” for a double price.'],
      ask: [['Струнко! Доповідай ціну!', 'Attention! Report the price!'], ['Товар рівняйсь!', 'Goods, fall in!'], ['На рахунок три ухвалюю рішення.', 'I decide on the count of three.']],
      yes: [['Вільно! Беру.', 'At ease! I will take it.'], ['Служу базару!', 'I serve the market!']], no: [['Кругом! Кроком руш!', 'About face! Forward march!'], ['Операцію скасовано!', 'Operation cancelled!']] },
    tourist: { name: ['Туристка Глорія', 'Gloria the tourist'], trait: ['Раз на день помиляється на цілий нуль. Лови мить!', 'Once a day she adds a whole zero. Catch the moment!'], face: { x: [0.44, 0.67], y: 0.38, brow: 0.29, s: 1 }, anim: 'bounce', exit: 'hop',
      how: ['Продай діда втричі дорожче або ще вище', 'Sell Grandpa for three times his price or more'], gift: ['Раз на день плутає купюри, і ціна на мить стає вдесятеро більшою.', 'Once a day she mixes up banknotes and the price is ten times higher for a moment.'],
      ask: [['Вау! Автентично! Скільки це в монетках?', 'Wow! So authentic! How many coins is that?'], ['У путівнику такого немає!', 'This is not in my guidebook!'], ['Можна фото? І це теж куплю!', 'Can I take a photo? And buy it too!']],
      yes: [['Найкраща відпустка!', 'Best holiday ever!'], ['Мама не повірить!', 'My mom will never believe it!']], no: [['Ой, мій автобус!', 'Oh no, my bus!'], ['Напишу відгук!', 'I am writing a review!']] }
  };
  const ZERO = [['Ой, це ж зайвий нуль!', 'Oops, is that an extra zero?'], ['Тримайте всю пачку!', 'Here, take the whole stack!']];
  // The goat has opinions about goods.
  const GOAT_TASTE = {
    cabbage: ['МЕ-Е-Е! (Кохання з першого погляду.)', 'ME-E-EH! (Love at first sight.)'], broom: ['Ме? (Це салат?)', 'Meh? (Is this a salad?)'], cucumbers: ['Ме. (Солоненького б.)', 'Meh. (Pickled would be nicer.)'], goose: ['Ме! (Ця мене щипала!)', 'Meh! (That one bit me!)'],
    socks: ['Ме-е. (Десерт.)', 'Me-eh. (Dessert.)'], accordion: ['Ме... (Тільки не дідові!)', 'Meh... (Not for Grandpa, please!)'], tv: ['Ме! (Там кажуть про мене?)', 'Meh! (Am I on it?)'], boar: ['Ме. (Ми з ним у сварці.)', 'Meh. (We are not on speaking terms.)'],
    sofa: ['Ме-е... (Жувала й кращі.)', 'Me-eh... (I have chewed better.)'], cow: ['Ме? (Кузина?!)', 'Meh? (Cousin?!)'], piano: ['Ме! (Зубів більше, ніж у діда.)', 'Meh! (More teeth than Grandpa.)'], field: ['МЕ! (Беру не торгуючись. Майже.)', 'MEH! (No haggling. Almost.)'],
    house: ['Ме. (Дах міцний? Мені стрибати.)', 'Meh. (Strong roof? I jump.)'], yacht: ['Ме-е. (Я й так капітан.)', 'Me-eh. (I am the captain anyway.)'], castle: ['Ме! (Нарешті за розміром.)', 'Meh! (Finally, my size.)'], rocket: ['МЕ! (На Місяці є капуста?)', 'MEH! (Is there cabbage on the Moon?)'],
    island: ['Ме... (Без діда? Беру.)', 'Meh... (No Grandpa there? Deal.)'], moon: ['МЕ! (Це ж сир!)', 'MEH! (That is cheese!)'], dinosaur: ['Ме. (Старий друг.)', 'Meh. (An old friend.)']
  };
  const SELLERS = [
    { img: 's24', name: ['Веселий Толик', 'Jolly Tolik'], face: { x: [0.44, 0.65], y: 0.30, brow: 0.185, s: 1 }, anim: 'bounce' },
    { img: 's31', name: ['Баба Ганя', 'Granny Hania'], face: { x: [0.53, 0.76], y: 0.39, brow: 0.27, s: 0.9 }, anim: 'fidget' },
    { img: 's33', name: ['Дядько Степан', 'Uncle Stepan'], face: { x: [0.46, 0.68], y: 0.303, brow: 0.21, s: 1 }, anim: 'breathe' },
    { img: 's34', name: ['Дачниця Оля', 'Olia the gardener'], face: { x: [0.45, 0.69], y: 0.43, brow: 0.352, s: 0.95 }, anim: 'sway' },
    { img: 's42', name: ['Пані Стефа', 'Lady Stefa'], face: { x: [0.47, 0.69], y: 0.37, brow: 0.27, s: 0.9 }, anim: 'nod' },
    { img: 's43', name: ['Митець Орест', 'Orest the artist'], face: { x: [0.46, 0.675], y: 0.365, brow: 0.272, s: 1 }, anim: 'sway' }
  ];
  // What neighbours shout when they catch or buy something
  const CROWD = {
    yes: [['Моє! Нікому не віддам!', 'Mine! Nobody gets it!'], ['Беру, поки летить!', 'I will take it while it flies!'], ['Давно таке ловив!', 'I have been hoping to catch one!'], ['Умовили! Прямо в руки.', 'Sold! Right into my hands.']]
  };
  const GOODS = {
    cabbage: ['Капуста', 'Cabbage'], broom: ['Віник', 'Broom'], cucumbers: ['Огірки', 'Cucumbers'], eggs: ['Яйця', 'Eggs'],
    kettle: ['Чайник', 'Kettle'], goose: ['Гусак', 'Goose'], socks: ['Шкарпетки', 'Socks'], accordion: ['Баян', 'Accordion'],
    bicycle: ['Велосипед', 'Bicycle'], tv: ['Телевізор', 'TV set'], boar: ['Кабан', 'Boar'], sofa: ['Диван', 'Sofa'],
    motorcycle: ['Мотоцикл', 'Motorcycle'], cow: ['Корова', 'Cow'], tractor: ['Трактор', 'Tractor'], piano: ['Рояль', 'Piano'],
    house: ['Хата', 'House'], bus: ['Автобус', 'Bus'], yacht: ['Яхта', 'Yacht'], field: ['Поле', 'Field'],
    helicopter: ['Гелікоптер', 'Helicopter'], castle: ['Замок', 'Castle'], rocket: ['Ракета', 'Rocket'], island: ['Острів', 'Island'],
    ship: ['Лайнер', 'Ocean liner'], stadium: ['Стадіон', 'Stadium'], train: ['Швидкий потяг', 'Bullet train'], satellite: ['Супутник', 'Satellite'],
    moon: ['Місяць', 'Moon'], volcano: ['Вулкан', 'Volcano'], dinosaur: ['Динозавр', 'Dinosaur'], planet: ['Планета', 'Planet']
  };
  const UPGRADE_TEXT = {
    hat: { name: ['Капелюх', 'Hat'], does: ['Тримай палець, поки падає: річ планує', 'Hold while it falls: it glides'], line: ['Тепер я турист преміумкласу!', 'Now I am a premium tourist!'] },
    medal: { name: ['Медаль', 'Medal'], does: ['Перше падіння щодня відскакує від землі', 'The first fall each day bounces back'], line: ['За перше місце в черзі!', 'For first place in the queue!'] },
    accordion: { name: ['Баян', 'Accordion'], does: ['Змахни вбік, поки падає: один поштовх за кидок', 'Swipe while it falls: one push per throw'], line: ['Сусіди вже пакують валізи!', 'The neighbors are packing already!'] },
    glasses: { name: ['Темні окуляри', 'Shades'], does: ['Видно політ і після першої голови', 'You see the flight past the first head'], line: ['Світ став темніший, а я яскравіший!', 'The world got darker, and I got brighter!'] },
    blogger: { name: ['Набір блогера', 'Blogger kit'], does: ['Раз на день дорогий продаж дає копію за пів ціни', 'Once a day a dear sale gives you a half-price copy'], line: ['Привіт, мої любі підписники!', 'Hello, my dear followers!'] }
  };
  const GRANDPA = {
    ask: [['Скільки за діда?', 'How much for Grandpa?'], ['А гарантія на діда є?', 'Does Grandpa come with a warranty?'], ['Беру діда! Почім?', 'I will take Grandpa! How much?'], ['Він хоч борщ варить?', 'Can he cook borscht?']],
    hold: [['Дорожче! Я ще ого-го!', 'Higher! I am still in great shape!'], ['Кидай м’якше, у мене коліно!', 'Gently, mind my knee!'], ['Цілься в того, хто з борщем!', 'Aim for someone with borscht!'], ['Поїхали! Кашкет тримаю!', 'Off we go! I am holding my hat!']],
    goods: [['Я б за це не дав і ґудзика.', 'I would not give a button for that.'], ['У наш час це було дешевше.', 'It was cheaper in my day.'], ['Бери, бери, пригодиться!', 'Take it, it will come in handy!'], ['Це я сам у сімдесятому зробив!', 'I made that with my own hands in 1970!'], ['Не продавай, воно з нами росло!', 'Do not sell it, we grew up together!']],
    stay: [['Сьогодні я не продаюся!', 'I am not for sale today!'], ['Ура! Йду дивитися футбол.', 'Hooray! Off to watch football.']],
    unsold: [['Ну й добре, я тут уже звик.', 'Fine, I am used to it here.']]
  };
  // What Grandpa says in special moments
  Object.assign(GRANDPA, {
    great: [['Оце торг! Моя школа!', 'Now that is haggling! I taught you that!'], ['Танцюють усі!', 'Everybody dance!'], ['Треба було просити ще й курку!', 'You should have asked for a chicken too!'], ['Я плачу. Від щастя!', 'I am crying. Happy tears!']],
    dear: [['Оце так! А де в нього педалі?', 'Wow! Where are the pedals?'], ['За ці гроші я б і сам полетів!', 'For that money I could fly myself!'], ['Тихо! Не дихай на нього!', 'Quiet! Do not breathe on it!'], ['А в сарай воно влізе?', 'Will it fit in the shed?']],
    hot: [['Сьогодні за цим черга!', 'Everyone wants one today!'], ['Це не впусти! Воно вдвічі дорожче!', 'Do not drop this one! It is worth double!']],
    goat: [['Я тій козі не довіряю.', 'I do not trust that goat.'], ['Не дивись їй в очі!', 'Do not look her in the eye!'], ['Вона мені ще за капелюх винна!', 'She still owes me for the hat!']],
    goatBuys: [['Тільки не козі! Вона хропе!', 'Not the goat! She snores!'], ['Знову до кози? Я ще солому не витрусив!', 'The goat again? I still have straw in my beard!']],
    lost: [['Нічого, іншого знайдемо.', 'Never mind, there will be others.'], ['Я ж казав: лови!', 'I told you to catch it!'], ['У мене так перша теща пішла.', 'My first mother-in-law left just like that.']],
    advice: [['Порада: що більше голів, то вища ціна. З тебе гривня.', 'Advice: more heads, higher price. That will be one hryvnia.'], ['Едік сховав? Дивись на інший бік!', 'Edik hid it? Watch the other side!'], ['Олеся знімає? Є час подумати!', 'Olesia is filming? You have time to think!'], ['Печатка голови рятує пів ціни.', 'The mayor’s stamp saves half the price.'], ['Коза жує? Продавай негайно!', 'The goat is chewing? Sell at once!'], ['Не чіпай, я думаю.', 'Hands off, I am thinking.'], ['Лоскотно!', 'That tickles!']],
    poked: [['Десятий раз! Я тобі що, дверний дзвінок?', 'Ten times! Do I look like a doorbell?']],
    streak: [['П’ять продажів поспіль! Я тобою пишаюся!', 'Five sales in a row! I am proud of you!']],
    sold: [['Не сумуй, я скоро!', 'Do not miss me, I will be right back!'], ['Чек не викидай!', 'Keep the receipt!'], ['Борщ мені лишіть!', 'Save me some borscht!']],
    home: [['Я вдома! Сумували?', 'I am home! Did you miss me?'], ['Вони мене не витримали. Знову.', 'They could not handle me. Again.'], ['Ноги самі привели.', 'My feet brought me here.']],
    low: [['За ці гроші я й усміхатися не буду!', 'I would not even smile for that!'], ['Продешевив... Розкажу онукам.', 'Too cheap... The grandkids will hear about this.']],
    broke: [['Нуль гривень. Зате здорові!', 'Zero hryvnias. But we have our health!']],
    full: [['Десять товарів! Мені вже ніде стояти!', 'Ten things! There is no room left for me!']],
    fails: [['Друге на землі. Може, це через мій спів?', 'Two on the ground. Could it be my singing?'], ['Продавай раніше, жаднюго!', 'Sell sooner, greedy!']],
    goatFriend: [['Їж, рогата, їж. Може, подобрішаєш.', 'Eat, horns, eat. It may soften you.'], ['Ми з нею граємо в доміно. Вона махлює.', 'We play dominoes. She cheats.']],
    goatAngry: [['Вона дивиться на мої вуса! На мої вуса!', 'She is looking at my mustache! My mustache!'], ['Ховай капусту!', 'Hide the cabbage!']],
    endless: [['Мільйон є, а спокою немає. Торгуймо далі!', 'We have a million but no peace. Let us trade on!'], ['Продаємо Місяць? Я на ньому дачу хотів!', 'Selling the Moon? I wanted a cottage there!'], ['У наш час динозаври були дешевші.', 'In my day dinosaurs were cheaper.'], ['Ще одне падіння, і я закриваю базар!', 'One more drop and I close the market!']],
fly: [['Дід летить! Ховайте борщ!', 'Grandpa is airborne! Hide the borscht!'], ['Бачу свій дах!', 'I can see my roof!'], ['Тримайте кашкет!', 'Catch my hat!'], ['А назад як?', 'And how do I get back?']],
    hop: [['Ой! Дякую!', 'Oops! Thank you!'], ['Перепрошую!', 'Pardon me!'], ['М’яка голова!', 'What a soft head!'], ['Ще разок!', 'One more time!']],
    turn: [['Моя черга! Розступіться!', 'My turn! Make way!'], ['Тепер найдорожче: я!', 'Now the best goods: me!']]
  });
  // Said once on a special day
  GRANDPA.special = {
    festival: ['Свято! Де мої танцювальні капці?', 'A festival! Where are my dancing slippers?'], big: ['Людей! Як на моєму третьому весіллі!', 'What a crowd! Just like my third wedding!'], rich: ['Цілься точно, тут пахне грошима.', 'Aim well, I smell money.'],
    goats: ['Їх багато! Я знав, що цей день настане!', 'So many of them! I knew this day would come!'], crazy: ['Ціни сказилися! Нарешті хтось, крім мене!', 'Prices have gone mad! Finally someone besides me!'], birthday: ['Мені сьогодні... багато! Де торт?', 'Today I turn... many! Where is the cake?'],
    inspect: ['Не влуч у пані Стефу! Вона все записує.', 'Do not hit Lady Stefa! She writes everything down.'], contest: ['Сусіднє село дивиться. Не осором мене!', 'The next village is watching. Do not embarrass me!']
  };
  // Secret pairs: who came + what Grandpa wears or what is on the counter
  GRANDPA.combo = {
    'colonel+king': ['Перед королем шапку знімають, полковнику!', 'Hats off before the king, colonel!'], 'goat+chef': ['Сьогодні в меню... не дивись так, козо!', 'On the menu today... do not look at me like that, goat!'], 'goat+farmer': ['Курка на голові, коза за прилавком. Ферма!', 'A hen on my head, a goat at the counter. A farm!'],
    'tourist+pirate': ['Селфі з піратом: пів ціни!', 'Selfie with a pirate: half price!'], 'rich+tycoon': ['У мене циліндр вищий.', 'My top hat is taller.'], 'olesia+rocker': ['Зніми, як я граю! Обома ногами!', 'Film me playing! With both feet!'], 'farmer+cowboy': ['Це місто замале для нас двох. А, ні, це село.', 'This town is too small for both of us. Oh wait, it is a village.'],
    'mayor+hero': ['Голово, я полечу над селом. Дозвіл не потрібен!', 'Mayor, I will fly over the village. No permit needed!'], 'seer+space': ['Зірки? Я щойно звідти.', 'Stars? I have just been there.'], 'khrystia+birthday': ['Христю, а де мій торт?', 'Khrystia, where is my cake?'], 'edik+cossack': ['Едіку, на шаблях чи на гривнях?', 'Edik, sabres or hryvnias?'],
    'goat+cabbage': ['Не дай їй нюхати! Тільки не нюхати!', 'Do not let her sniff it! No sniffing!'], 'goat+sofa': ['Минулий диван теж вона доїла.', 'She finished the last sofa too.'], 'olesia+tv': ['Доню, мене колись у телевізорі показували. Стояв за ним.', 'I was on TV once, dear. I stood on it.']
  };
  GRANDPA.about = { edik: ['Окуляри в нього гарні. Мені б такі.', 'Nice shades. I want a pair.'], khrystia: ['Христю, а борщ лишився?', 'Khrystia, any borscht left?'], olesia: ['Доню, зніми мене з лівого боку!', 'Film my left side, dear!'], mayor: ['Я за нього не голосував!', 'I did not vote for him!'], farmer: ['Свій чоловік! Дай знижку. Жартую!', 'He is one of us! Give him a discount. Kidding!'], rich: ['Я теж колись був багатий. У четвер.', 'I was rich once too. On a Thursday.'], seer: ['Спитай, чи забув я вимкнути праску!', 'Ask her if I left the iron on!'], postman: ['Юрку, мені листа не було? З 1974-го чекаю.', 'Yurko, any letter for me? I have waited since 1974.'], colonel: ['Я теж служив. У їдальні.', 'I served too. In the canteen.'], tourist: ['Хелоу! Май нейм із дід!', 'Hello! I am a tourist attraction!'] };

  // Special days: title, what changes today
  const SPECIALS = {
    festival: { name: ['Свято села', 'Village festival'], text: ['Усі танцюють: підкидають на 20% вище.', 'Everyone is dancing: throws go 20% higher.'] },
    big: { name: ['Великий базар', 'Big market day'], text: ['Десять товарів і сім покупців. Тісно й весело.', 'Ten goods and seven buyers. Crowded and loud.'] },
    rich: { name: ['День багатіїв', 'Rich customer day'], text: ['Голів лише три, зате ціна одразу на щабель вища.', 'Only three heads, but every price starts one step higher.'] },
    goats: { name: ['Навала кіз', 'Goat invasion'], text: ['Половина покупців із рогами. Не дай їм дожувати!', 'Half the buyers have horns. Do not let them swallow!'] },
    crazy: { name: ['День шалених цін', 'Crazy price day'], text: ['Щаблі цін переплуталися. Дивись на драбину вгорі.', 'The price steps are shuffled. Watch the ladder at the top.'] },
    birthday: { name: ['День народження діда', 'Grandpa’s birthday'], text: ['Діда можна кинути двічі. Рахується краща ціна.', 'You may throw Grandpa twice. The better price counts.'] },
    inspect: { name: ['Перевірка від пані Стефи', 'Lady Stefa’s inspection'], text: ['Влучиш у пані Стефу, і ціна впаде на щабель.', 'Hit Lady Stefa and the price drops one step.'] },
    contest: { name: ['Змагання сіл', 'Village competition'], text: ['Продай щось уп’ятеро дорожче й виграй 20% ранкових грошей.', 'Sell one thing at five times its price and win 20% of your morning money.'] }
  };
  // name, how to get it, what Grandpa says when he puts it on
  const OUTFITS = {
    plain: [['Рідна вишиванка', 'Good old vyshyvanka'], ['Завжди з ним. Тут видно й подарунки, які він обрав', 'Always his. Shows the presents he picked'], ['Класика. Прасована в 1985-му.', 'A classic. Last ironed in 1985.']],
    birthday: [['Дід-іменинник', 'Birthday Grandpa'], ['Доживи до дня народження діда', 'Reach Grandpa’s birthday'], ['Свічок було забагато, викликали пожежників!', 'Too many candles, they called the fire brigade!']],
    farmer: [['Дід-фермер', 'Farmer Grandpa'], ['Продай фермерові п’ять разів', 'Sell to the farmer five times'], ['Це Зіна. Вона головна.', 'This is Zina. She is in charge.']],
    fisher: [['Дід-рибалка', 'Fisherman Grandpa'], ['Продай щось після двох голів', 'Sell something after two heads'], ['Отака була! Ні, отака!', 'It was this big! No, THIS big!']],
    rocker: [['Дід-рокер', 'Rocker Grandpa'], ['Запали гарячий базар', 'Start a hot market'], ['Гучність? Одинадцять!', 'Volume? Eleven!']],
    cowboy: [['Дід-ковбой', 'Cowboy Grandpa'], ['Продай п’ять разів поспіль', 'Make five sales in a row'], ['Коня немає. Є коза. Не дається.', 'No horse. There is a goat. She refuses.']],
    chef: [['Дід-кухар', 'Chef Grandpa'], ['Дай козі з’їсти твій товар', 'Let the goat eat your goods'], ['Сьогодні борщ. Завтра теж борщ.', 'Today: borscht. Tomorrow: also borscht.']],
    cossack: [['Дід-козак', 'Cossack Grandpa'], ['Виграй змагання сіл', 'Win the village competition'], ['Перо справжнє. Гуска досі злиться.', 'The feather is real. The goose is still angry.']],
    koliada: [['Дід-колядник', 'Caroler Grandpa'], ['Заверши один виклик дня', 'Finish one daily challenge'], ['Добрий вечір тобі! Давай ковбасу!', 'Good evening to you! Hand over the sausage!']],
    pirate: [['Дід-пірат', 'Pirate Grandpa'], ['Знайди діда в п’яти різних місцях', 'Find Grandpa in five different places'], ['Арр! Це не папуга, але він старається!', 'Arr! He is not a parrot, but he tries!']],
    hero: [['Супердід', 'Super Grandpa'], ['Продай на самісінькому вершечку польоту', 'Sell at the very top of the flight'], ['Моя сила: сплю сидячи!', 'My power: I sleep sitting up!']],
    king: [['Дід-король', 'King Grandpa'], ['Продай діда втричі дорожче або ще вище', 'Sell Grandpa for three times his price or more'], ['Указую: обід двічі на день!', 'I decree: lunch twice a day!']],
    tycoon: [['Дід-мільйонер', 'Millionaire Grandpa'], ['Зароби мільйон', 'Earn a million'], ['Купіть мені ще один циліндр. Для циліндра.', 'Buy me another top hat. For the top hat.']],
    space: [['Дід-космонавт', 'Astronaut Grandpa'], ['Продай ракету або щось неземне', 'Sell a rocket or something unearthly'], ['Г’юстоне, у нас борщ!', 'Houston, we have borscht!']]
  };
  const ACHIEVEMENTS = {
    million: [['Перший мільйон', 'First million'], ['Зароби мільйон гривень', 'Earn a million hryvnias']],
    bargain: [['З рук у руки', 'From hand to hand'], ['Продай щось після двох голів', 'Sell something after two heads']],
    ladder: [['Уся драбина', 'The whole ladder'], ['Дійди до ×8', 'Reach ×8']],
    perfect: [['На вершечку', 'At the very top'], ['Продай у найвищій точці польоту', 'Sell at the highest point of the flight']],
    streak: [['П’ять із п’яти', 'Five for five'], ['Продай п’ять разів поспіль і нічого не впусти', 'Make five sales in a row without a drop']],
    fire: [['Гарячий базар', 'Hot market'], ['Три дорогі продажі поспіль', 'Three dear sales in a row']],
    star: [['Зірковий дід', 'Star Grandpa'], ['Продай діда втричі дорожче або ще вище', 'Sell Grandpa for three times his price or more']],
    lunch: [['Обід для кози', 'Goat lunch'], ['Дай козі з’їсти твій товар', 'Let the goat eat your goods']],
    tamer: [['Приборкувач кози', 'Goat tamer'], ['Продай козі, поки вона жує', 'Sell to the goat while she is chewing']],
    home: [['Вечір із дідом', 'Evening with Grandpa'], ['Закінчи день, не продавши діда', 'Finish a day without selling Grandpa']],
    places: [['Мандрівник', 'The traveller'], ['Знайди діда в п’яти різних місцях', 'Find Grandpa in five different places']],
    photos: [['Повний фотоальбом', 'Full photo album'], ['Збери всі шістнадцять приземлень', 'Collect all sixteen landings']],
    wardrobe: [['Дід при повному параді', 'Fully dressed'], ['Отримай чотири дідові подарунки за одну гру', 'Get four presents for Grandpa in one game']],
    demand: [['Гарячий товар', 'Hot goods'], ['Продай товар дня втричі дорожче', 'Sell the goods of the day for three times the price']],
    winner: [['Чемпіон базару', 'Market champion'], ['Виграй змагання сіл', 'Win the village competition']],
    fast: [['Швидкі гроші', 'Fast money'], ['Зароби мільйон за 8 днів або швидше', 'Make a million in 8 days or fewer']],
    both: [['І дід, і гроші', 'Two lives'], ['Побач обидва фінали', 'See both endings']],
    guests: [['Усе село в гостях', 'Full guest book'], ['Познайомся з усіма таємними гостями', 'Meet every secret guest']],
    closet: [['Дід на всі випадки', 'A Grandpa for every occasion'], ['Збери всі костюми діда', 'Collect every Grandpa outfit']],
    calendar: [['Календар базару', 'Market calendar'], ['Переживи всі вісім особливих днів', 'Live through all eight special days']],
    daily: [['Виклик прийнято', 'Challenge accepted'], ['Заверши виклик дня', 'Finish a daily challenge']],
    week: [['Завсідник', 'A regular'], ['Заверши виклики трьох різних днів', 'Finish challenges on three different days']],
    marathon: [['Базар без вихідних', 'No days off'], ['Проживи 10 днів у нескінченному базарі', 'Last 10 days in the endless market']],
    // hidden until earned
    gold: [['Дід на вагу золота', 'Worth his weight in gold'], ['Продай діда за ×8', 'Sell Grandpa at ×8'], 1],
    zero: [['Порожній прилавок', 'An empty counter'], ['Закінчи день без жодного продажу', 'Finish a day without a single sale'], 1],
    doorbell: [['Дзвінок не працює', 'The doorbell is broken'], ['Потицяй діда десять разів', 'Poke Grandpa ten times'], 1],
    moon: [['Торговець Місяцем', 'Moon dealer'], ['Продай Місяць', 'Sell the Moon'], 1],
    secret: [['Чек із 1970-го', 'The 1970 receipt'], ['Знайди третій фінал', 'Find the third ending'], 1]
  };
  const RETURNS = [
    ['Хропе так, що кіт пішов з дому.', 'He snores so loudly the cat moved out.'],
    ['Полагодив пральну машину. Тепер вона літає.', 'He repaired the washing machine. Now it flies.'],
    ['Виграв нашу квартиру в доміно.', 'He won our apartment in a domino game.'],
    ['Чека немає, але заберіть, будь ласка.', 'There is no receipt, but please take him.'],
    ['Навчив сільського півня співати оперу.', 'He taught the village rooster to sing opera.'],
    ['Продав наш паркан і купив другий паркан.', 'He sold our fence and bought a second fence.'],
    ['Став головою місцевого шахового клубу. Засідають у нас на кухні.', 'He became chairman of the local chess club. They meet in our kitchen.'],
    ['З’їв увесь весільний торт. Разом із фігурками.', 'He ate the entire wedding cake. Figurines included.'],
    ['Викликав голову на змагання з армреслінгу. Голова досі тримає ложку лівою.', 'He challenged the mayor to arm wrestling. The mayor still eats left-handed.'],
    ['Навчив гуску водити трактор. Гуска не має прав.', 'He taught a goose to drive a tractor. The goose has no license.'],
    ['Щоранку о п’ятій вмикає радіо й сперечається з ним.', 'He turns the radio on at five every morning and argues with it.'],
    ['Розповів одну історію сорок разів. Щоразу з новим фіналом.', 'He told one story forty times. With a new ending every time.'],
    ['Посадив картоплю у ванні. Уже цвіте.', 'He planted potatoes in the bathtub. They are blooming.'],
    ['Каже, що раніше сніг був біліший. Перефарбував наш холодильник, щоб довести.', 'He says snow used to be whiter. He repainted our fridge to prove it.'],
    ['Закрутив огірки разом із моїм телефоном. Дзвонить із банки.', 'He pickled cucumbers together with my phone. The jar keeps ringing.'],
    ['Поміняв нашу машину на козу. Коза краще паркується.', 'He swapped our car for a goat. The goat parks better.'],
    ['Організував хор із сусідів. Репетиції опівночі.', 'He started a choir of neighbors. Rehearsals are at midnight.'],
    ['Подружився з нашим пилососом. Тепер вони обидва не працюють.', 'He befriended our vacuum cleaner. Now neither of them works.'],
    ['Побудував на балконі лазню. Черга до першого поверху.', 'He built a sauna on the balcony. The queue reaches the ground floor.'],
    ['Навчив папугу торгуватися. Папуга продав клітку.', 'He taught the parrot to haggle. The parrot sold its cage.'],
    ['Виправив рецепт борщу моєї мами. Мама поїхала думати.', 'He corrected my mother’s borscht recipe. She has gone away to think.'],
    ['Записав кота на курси водіння.', 'He signed the cat up for driving lessons.'],
    ['Засолив кавун, диню і мій кросівок.', 'He pickled a watermelon, a melon and my sneaker.'],
    ['Відремонтував ліфт. Ліфт тепер їздить у сусіднє село.', 'He fixed the elevator. It now goes to the next village.'],
    ['Переміг у дитячому конкурсі малюнка. Не хоче віддавати олівці.', 'He won the children’s drawing contest. He refuses to return the crayons.'],
    ['Заснував у нашій коморі музей цвяхів. Квиток десять гривень.', 'He opened a nail museum in our closet. Tickets are ten hryvnias.'],
    ['Перевів усі годинники на «час обіду».', 'He set every clock to “lunchtime”.'],
    ['Пішов по хліб, повернувся з оркестром.', 'He went out for bread and came back with an orchestra.'],
    ['Навчив бджіл шикуватися по двоє.', 'He trained the bees to line up in pairs.'],
    ['Зробив із моєї парасолі супутникову антену. Ловить лише весілля.', 'He turned my umbrella into a satellite dish. It only picks up weddings.'],
    ['Влаштував турнір із доміно на гроші. Банкомат програв.', 'He ran a domino tournament for money. The cash machine lost.'],
    ['Зв’язав светр для холодильника. Холодильнику тепло, а нам сумно.', 'He knitted a sweater for the fridge. The fridge is warm and we are sad.'],
    ['Вирішив, що наш хом’як недогодований. Хом’як тепер кабан.', 'He decided our hamster was underfed. The hamster is now a boar.'],
    ['Провів екскурсію нашою спальнею. Туристи залишили відгук.', 'He gave a guided tour of our bedroom. The tourists left a review.'],
    ['Зібрав у сараї таємничу машину. Вона робить компот. Дуже багато компоту.', 'He built a mysterious machine in the shed. It makes compote. So much compote.'],
    ['Щовечора виє разом із собакою. Собака просить тиші.', 'He howls with the dog every evening. The dog is asking for quiet.'],
    ['Прибив килим до стелі. Каже, там не затопчуть.', 'He nailed the carpet to the ceiling. He says nobody will step on it there.'],
    ['Виграв наш город у карти в нас самих.', 'He won our garden at cards. From us. At our own table.'],
    ['Навчив онука свистіти. Онук не зупиняється третю добу.', 'He taught our kid to whistle. It has been three days.'],
    ['Домовився з кротами. Кроти вимагають зарплату.', 'He made a deal with the moles. The moles want wages.'],
    ['Замінив мій будильник на живого півня. Кнопки «пізніше» немає.', 'He replaced my alarm clock with a live rooster. There is no snooze button.'],
    ['Збудував човен у вітальні. Двері завузькі.', 'He built a boat in the living room. The door is too narrow.'],
    ['Познайомився з усією вулицею. Тепер у нас щодня гості.', 'He met the whole street. Now we have guests every day.'],
    ['Зіграв на баяні колискову. Прокинулося три села.', 'He played a lullaby on the accordion. Three villages woke up.'],
    ['Позичив у коня підкову на щастя. Кінь прийшов по неї сам.', 'He borrowed a lucky horseshoe from a horse. The horse came to get it back.'],
    ['Пересадив кактус у капці. Капці були мої.', 'He repotted the cactus into slippers. They were my slippers.'],
    ['Виступив на весіллі тамадою. Ми це весілля не планували.', 'He hosted a wedding at our place. We had not planned a wedding.'],
    ['Навчив качок ходити строєм. Вони патрулюють двір.', 'He taught the ducks to march. They patrol the yard.'],
    ['Сказав, що купить сірники. Купив мотузку, цвяхи й поні.', 'He went to buy matches. He bought rope, nails and a pony.'],
    ['Посварився з навігатором. Навігатор вибачився.', 'He argued with the satnav. The satnav apologized.'],
    ['Зварив варення з усього, що було. Диван теж був.', 'He made jam out of everything we had. We used to have a sofa.'],
    ['Записався в мій спортзал. Тепер він тренер.', 'He joined my gym. He is the coach now.'],
    ['Лагодив кран. Тепер у нас фонтан і лебеді.', 'He fixed the tap. Now we have a fountain and swans.'],
    ['Переконав листоношу, що сьогодні субота. Вже тиждень субота.', 'He convinced the postman it was Saturday. It has been Saturday all week.'],
    ['Подарував сусідам нашу хату. Сусіди дякують.', 'He gave our house to the neighbors. They say thank you.'],
    ['Просто сидів і посміхався. Ми не витримали.', 'He just sat there smiling. We could not take it.']
  ];
  SG.data = { PEOPLE, SELLERS, CROWD, GOODS, UPGRADE_TEXT, GRANDPA, RETURNS, ACHIEVEMENTS, SPECIALS, OUTFITS, ZERO, GOAT_TASTE };
})();

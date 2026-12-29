/* People, goods, jokes. Every text is [Ukrainian, English]. */
(function () {
  'use strict';
  const SG = window.SG = window.SG || {};

  // face: eye and brow positions as shares of the picture; w is the width share on the stage
  const PEOPLE = {
    edik: { name: ['Едік', 'Edik'], trait: ['Не видно, коли злиться', 'Never shows his anger'], face: null, anim: 'sway', exit: 'slide',
      ask: [['Беру за нал. Скільки?', 'Cash in hand. How much?'], ['Без зайвих питань. Ціна?', 'No questions asked. Price?'], ['Своїм дешевше?', 'Discount for a friend?']],
      hold: [['Угу.', 'Uh-huh.'], ['Цікаво...', 'Interesting...'], ['Кажи, кажи.', 'Go on.']],
      yes: [['По руках, босе.', 'Deal, boss.'], ['Чисто спрацювали.', 'Smooth work.']], no: [['Усе. Мене тут не було.', 'I was never here.'], ['Усе, я пішов. Без образ.', 'I am out. No hard feelings.']] },
    khrystia: { name: ['Баба Христя', 'Granny Khrystia'], trait: ['Щедра, але нервова', 'Generous but nervous'], face: { x: [0.38, 0.60], y: 0.30, brow: 0.228, s: 0.9 }, anim: 'fidget', exit: 'hop',
      ask: [['Ой, яке гарне! Почім?', 'Oh, how lovely! How much?'], ['Швиденько, у мене борщ на плиті!', 'Quick, my borscht is on the stove!'], ['Дам добру ціну, тільки не тягни!', 'I pay well, just don’t dawdle!']],
      hold: [['Ой, серце!', 'Oh, my heart!'], ['Та скільки ж можна!', 'How much longer?!'], ['Борщ википає!', 'The borscht is boiling over!']],
      yes: [['Тримай, дитино, і пиріжок візьми.', 'Here, dear, and take a pie.'], ['Ой, взяла!', 'Oh, I got it!']], no: [['Та щоб тобі дощ на сіно!', 'May it rain on your hay!'], ['Усе, борщ збіг!', 'Too late, the borscht boiled over!']] },
    olesia: { name: ['Олеся', 'Olesia'], trait: ['Блогерка, драматизує без причини', 'Blogger, a drama queen'], face: { x: [0.49, 0.71], y: 0.352, brow: 0.268, s: 0.95 }, anim: 'bounce', exit: 'spin',
      ask: [['Це для контенту. Скільки?', 'It is for content. How much?'], ['Я в ефірі! Яка ціна?', 'I am live! What is the price?'], ['Підписники просять купити!', 'My followers told me to buy it!']],
      hold: [['Я зараз розплачуся!', 'I am going to cry!'], ['Чат, ви це бачите?', 'Chat, are you seeing this?'], ['Це драма!', 'This is drama!']],
      yes: [['Лайк тобі й підписка!', 'You get a like and a follow!'], ['Розпаковка сьогодні ввечері!', 'Unboxing tonight!']], no: [['Я це в сторіс викладу!', 'This is going in my stories!'], ['Блокую тебе в реальному житті!', 'I am blocking you in real life!']] },
    mayor: { name: ['Сільський голова', 'Village mayor'], trait: ['Повільний і дуже терплячий', 'Slow and very patient'], face: { x: [0.42, 0.59], y: 0.277, brow: 0.228, s: 0.75 }, anim: 'breathe', exit: 'march',
      ask: [['Розглянемо вашу пропозицію.', 'We shall consider your proposal.'], ['Громада зацікавлена. Ціна?', 'The community is interested. Price?'], ['Внесіть це до порядку денного.', 'Put it on the agenda.']],
      hold: [['Так-так, записую.', 'Yes, yes, I am writing it down.'], ['Треба зібрати комісію.', 'We need a committee.'], ['Продовжуйте засідання.', 'Continue the session.']],
      yes: [['Ухвалено одноголосно!', 'Approved unanimously!'], ['Поставте тут печатку.', 'Stamp it here.']], no: [['Засідання закрито!', 'The session is closed!'], ['Перенесемо на наступний квартал.', 'Postponed to next quarter.']] },
    farmer: { name: ['Фермер', 'Farmer'], trait: ['Простий дядько', 'A simple man'], face: { x: [0.45, 0.68], y: 0.355, brow: 0.28, s: 1 }, anim: 'nod', exit: 'walk',
      ask: [['Мені б у господарство. Почім?', 'I could use one on the farm. How much?'], ['Добра річ. Скільки?', 'Good stuff. How much?'], ['На картоплю поміняєш? Ні? Тоді почім?', 'Trade for potatoes? No? How much, then?']],
      hold: [['Гм...', 'Hmm...'], ['Це ж два мішки картоплі!', 'That is two sacks of potatoes!'], ['Трактор чекає.', 'My tractor is waiting.']],
      yes: [['По руках!', 'Shake on it!'], ['Гарний торг, люблю таке.', 'Good haggling, I like it.']], no: [['Піду краще трактор помию.', 'I’d rather go and wash my tractor.'], ['За такі гроші сам зроблю!', 'For that money I’ll make my own!']] },
    goat: { name: ['Коза', 'The goat'], trait: ['Розсердиш, і з’їсть товар', 'Annoy her and she eats the goods'], face: null, anim: 'chew', exit: 'hop',
      ask: [['Ме-е? (Скільки?)', 'Meh? (How much?)'], ['Ме! (Мені подобається.)', 'Meh! (I like it.)'], ['Ме-е-е. (Пахне смачно.)', 'Me-e-eh. (Smells tasty.)']],
      hold: [['Ме...', 'Meh...'], ['Ме?! (Серйозно?!)', 'Meh?! (Seriously?!)'], ['Хрум... (Я голодна.)', 'Crunch... (I am hungry.)']],
      yes: [['Ме! (Мудре рішення.)', 'Meh! (Wise choice.)'], ['Ме-е. (Здачі не треба.)', 'Me-eh. (Keep the change.)']], no: [['МЕ! (Досить.)', 'MEH! (Enough.)'], ['ХРУМ!', 'CRUNCH!']] },
    // Secret guests. how: what to do to meet them; gift: what makes them special
    rich: { name: ['Пан Гонорій', 'Mister Honorius'], trait: ['Бере лише найдорожче, часу не має', 'Buys only the dearest thing, no time to waste'], face: { x: [0.457, 0.69], y: 0.41, brow: 0.335, s: 1 }, anim: 'breathe', exit: 'march',
      how: ['Продай щось за 100 000 ₴ або дорожче', 'Sell something for 100 000 ₴ or more'], gift: ['З усього товару обирає найдорожчий і одразу дає майже повну ціну.', 'Picks your dearest goods and opens near the full price.'],
      ask: [['Дешевого не показуйте.', 'Do not show me anything cheap.'], ['Мій кучер чекає. Ціна?', 'My coachman is waiting. Price?'], ['Це пасуватиме до мого другого палацу.', 'It will suit my second palace.']],
      hold: [['Гроші? Їх у мене більше, ніж часу.', 'Money? I have more of it than time.'], ['Хутчіш, мій чай холоне.', 'Hurry, my tea is getting cold.']],
      yes: [['Загорніть. І базар теж загорніть.', 'Wrap it up. Wrap up the market too.'], ['Дрібниця.', 'A trifle.']], no: [['Мій час коштує дорожче!', 'My time costs more than that!'], ['Куплю сусіднє село.', 'I will buy the next village instead.']] },
    seer: { name: ['Ворожка Зоряна', 'Zoriana the seer'], trait: ['Після угоди розкаже майбутнє', 'Tells the future after a deal'], face: { x: [0.435, 0.624], y: 0.33, brow: 0.25, s: 0.9 }, anim: 'sway', exit: 'spin',
      how: ['Погадай на огірках двічі', 'Get two cucumber readings'], gift: ['Після угоди з нею видно, коли піде наступний, і який завтра день.', 'After a deal you see when the next one leaves and what tomorrow brings.'],
      ask: [['Я знала, що ти це скажеш.', 'I knew you would say that.'], ['Зірки кажуть: торгуйся.', 'The stars say: haggle.'], ['Бачу гроші. Твої чи мої?', 'I see money. Yours or mine?']],
      hold: [['Кришталь темніє...', 'The crystal darkens...'], ['Бачу, як ти жадібнієш.', 'I see you getting greedy.']],
      yes: [['Так і мало статися.', 'It was meant to be.'], ['Лови передбачення!', 'Catch your prophecy!']], no: [['Я ще вранці знала, що піду.', 'I knew this morning I would leave.'], ['Меркурій проти!', 'Mercury is against it!']] },
    postman: { name: ['Листоноша Юрко', 'Yurko the postman'], trait: ['До кожної угоди додає посилку', 'Adds a parcel to every deal'], face: { x: [0.473, 0.70], y: 0.37, brow: 0.29, s: 1 }, anim: 'bounce', exit: 'walk',
      how: ['Дочекайся, щоб діда повернули 10 разів', 'Have Grandpa returned 10 times'], gift: ['Разом із грошима віддає посилку без адреси. Терплячий.', 'Hands over a parcel with no address on top of the money. Patient.'],
      ask: [['Знову до діда! Я вже й адресу вивчив.', 'Grandpa again! I know the address by heart.'], ['Розпишіться тут. І тут. Почім?', 'Sign here. And here. How much?'], ['Маю посилку, не знаю чию.', 'I have a parcel and no idea whose.']],
      hold: [['Не поспішаю, пошта ж.', 'No hurry, it is the post.'], ['Ще два села обійти...', 'Two more villages to go...']],
      yes: [['Доставлено!', 'Delivered!'], ['Посилка ваша, я нічого не бачив.', 'The parcel is yours, I saw nothing.']], no: [['Не застав удома!', 'Nobody home!'], ['Поверну відправнику.', 'Return to sender.']] },
    colonel: { name: ['Полковник у відставці', 'Retired colonel'], trait: ['Рахує до трьох і йде рівно на «один»', 'Counts down from three and leaves exactly on “one”'], face: { x: [0.45, 0.64], y: 0.335, brow: 0.255, s: 0.95 }, anim: 'nod', exit: 'march',
      how: ['Уклади п’ять угод поспіль', 'Close five deals in a row'], gift: ['Ціна злітає швидко, а йде він завжди в ту саму мить. Лови «один»!', 'The price flies up and he always leaves at the same moment. Catch the “one”!'],
      ask: [['Струнко! Доповідай ціну!', 'Attention! Report the price!'], ['Товар рівняйсь!', 'Goods, fall in!'], ['На рахунок три ухвалюю рішення.', 'I decide on the count of three.']],
      hold: [['Не мимрити!', 'No mumbling!']],
      yes: [['Вільно! Беру.', 'At ease! I will take it.'], ['Служу базару!', 'I serve the market!']], no: [['Кругом! Кроком руш!', 'About face! Forward march!'], ['Операцію скасовано!', 'Operation cancelled!']] },
    tourist: { name: ['Туристка Глорія', 'Gloria the tourist'], trait: ['Може помилитися на цілий нуль', 'May add an extra zero by mistake'], face: { x: [0.44, 0.67], y: 0.38, brow: 0.29, s: 1 }, anim: 'bounce', exit: 'hop',
      how: ['Продай діда на 40% дорожче за звичайну ціну', 'Sell Grandpa 40% above his fair price'], gift: ['Інколи плутає купюри, і ціна раптом стрибає. Тоді відпускай!', 'Sometimes she mixes up the banknotes and the price jumps. Then let go!'],
      ask: [['Вау! Автентично! Скільки це в монетках?', 'Wow! So authentic! How many coins is that?'], ['У путівнику такого немає!', 'This is not in my guidebook!'], ['Можна фото? І це теж куплю!', 'Can I take a photo? And buy it too!']],
      hold: [['Це багато чи мало? Я не розумію курсу.', 'Is that a lot? I do not get the rate.'], ['Секунду, рахую нулі...', 'One second, counting zeros...']],
      yes: [['Найкраща відпустка!', 'Best holiday ever!'], ['Мама не повірить!', 'My mom will never believe it!']], no: [['Ой, мій автобус!', 'Oh no, my bus!'], ['Напишу відгук!', 'I am writing a review!']] }
  };
  const ZERO = [['Ой, це ж зайвий нуль!', 'Oops, is that an extra zero?'], ['Тримайте всю пачку!', 'Here, take the whole stack!']];
  const COUNT = [['Три!', 'Three!'], ['Два!', 'Two!'], ['Один!', 'One!']];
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
  const SELLER_LINES = {
    ask: [['Майже нове, бабуся лише у свята користувалася!', 'Almost new! Granny only used it on holidays!'], ['Від серця відриваю!', 'It breaks my heart to sell it!'], ['Останній екземпляр на весь район!', 'The last one in the whole district!'], ['Беріть, поки сусід не побачив!', 'Take it before my neighbor sees!'], ['Гарантія: до того стовпа.', 'Warranty: as far as that pole.']],
    hold: [['Собі у збиток продаю!', 'I’m losing money here!'], ['Ви мене без штанів лишите!', 'You’ll take the shirt off my back!'], ['Ох, ріжете...', 'Oh, you are killing me...']],
    yes: [['Забирай, поки я не передумав!', 'Take it before I change my mind!'], ['Умовили! Носіть на здоров’я.', 'You win! Enjoy it.']],
    no: [['Іншому продам!', 'I will sell it to someone else!'], ['Нехай краще вдома стоїть!', 'It can stay at home then!']]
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
    hat: { name: ['Капелюх', 'Hat'], line: ['Тепер я турист преміумкласу!', 'Now I am a premium tourist!'] },
    medal: { name: ['Медаль', 'Medal'], line: ['За перше місце в черзі!', 'For first place in the queue!'] },
    accordion: { name: ['Баян', 'Accordion'], line: ['Сусіди вже пакують валізи!', 'The neighbors are packing already!'] },
    glasses: { name: ['Темні окуляри', 'Shades'], line: ['Світ став темніший, а я яскравіший!', 'The world got darker, and I got brighter!'] },
    blogger: { name: ['Набір блогера', 'Blogger kit'], line: ['Привіт, мої любі підписники!', 'Hello, my dear followers!'] }
  };
  const GRANDPA = {
    ask: [['Скільки за діда?', 'How much for Grandpa?'], ['А гарантія на діда є?', 'Does Grandpa come with a warranty?'], ['Беру діда! Почім?', 'I will take Grandpa! How much?'], ['Він хоч борщ варить?', 'Can he cook borscht?']],
    hold: [['Дорожче! Я ще ого-го!', 'Higher! I am still in great shape!'], ['Скажи, що я співаю!', 'Tell them I can sing!'], ['Торгуйся, я того вартий!', 'Haggle, I am worth it!'], ['Зуби свої! Майже всі!', 'My own teeth! Almost all of them!']],
    goods: [['Я б за це не дав і ґудзика.', 'I would not give a button for that.'], ['У наш час це було дешевше.', 'It was cheaper in my day.'], ['Бери, бери, пригодиться!', 'Take it, it will come in handy!'], ['Це я сам у сімдесятому зробив!', 'I made that with my own hands in 1970!'], ['Не продавай, воно з нами росло!', 'Do not sell it, we grew up together!']],
    stay: [['Сьогодні я не продаюся!', 'I am not for sale today!'], ['Ура! Йду дивитися футбол.', 'Hooray! Off to watch football.']],
    unsold: [['Ну й добре, я тут уже звик.', 'Fine, I am used to it here.']]
  };
  // What Grandpa says in special moments
  Object.assign(GRANDPA, {
    great: [['Оце торг! Моя школа!', 'Now that is haggling! I taught you that!'], ['Танцюють усі!', 'Everybody dance!'], ['Треба було просити ще й курку!', 'You should have asked for a chicken too!'], ['Я плачу. Від щастя!', 'I am crying. Happy tears!']],
    dear: [['Оце так! А де в нього педалі?', 'Wow! Where are the pedals?'], ['За ці гроші я б і сам полетів!', 'For that money I could fly myself!'], ['Тихо! Не дихай на нього!', 'Quiet! Do not breathe on it!'], ['А в сарай воно влізе?', 'Will it fit in the shed?']],
    hot: [['Сьогодні за цим черга!', 'Everyone wants one today!'], ['Проси вдвічі більше!', 'Ask for double!']],
    goat: [['Я тій козі не довіряю.', 'I do not trust that goat.'], ['Не дивись їй в очі!', 'Do not look her in the eye!'], ['Вона мені ще за капелюх винна!', 'She still owes me for the hat!']],
    goatBuys: [['Тільки не козі! Вона хропе!', 'Not the goat! She snores!'], ['Знову до кози? Я ще солому не витрусив!', 'The goat again? I still have straw in my beard!']],
    lost: [['Нічого, іншого знайдемо.', 'Never mind, there will be others.'], ['Я ж казав: відпускай!', 'I told you to let go!'], ['У мене так перша теща пішла.', 'My first mother-in-law left just like that.']],
    advice: [['Порада: купуй дешево, продавай дорого. З тебе гривня.', 'Advice: buy low, sell high. That will be one hryvnia.'], ['Едік усміхається? Тікай!', 'Edik is smiling? Run!'], ['Олеся труситься просто так. Не вір!', 'Olesia shakes for no reason. Do not fall for it!'], ['Голова нікуди не поспішає. Тисни!', 'The mayor is never in a hurry. Push him!'], ['Христя платить одразу. Не жадібнич!', 'Khrystia pays well at once. Do not be greedy!'], ['Не чіпай, я думаю.', 'Hands off, I am thinking.'], ['Лоскотно!', 'That tickles!']],
    poked: [['Десятий раз! Я тобі що, дверний дзвінок?', 'Ten times! Do I look like a doorbell?']],
    streak: [['П’ять угод поспіль! Я тобою пишаюся!', 'Five deals in a row! I am proud of you!']],
    sold: [['Не сумуй, я скоро!', 'Do not miss me, I will be right back!'], ['Чек не викидай!', 'Keep the receipt!'], ['Борщ мені лишіть!', 'Save me some borscht!']],
    home: [['Я вдома! Сумували?', 'I am home! Did you miss me?'], ['Вони мене не витримали. Знову.', 'They could not handle me. Again.'], ['Ноги самі привели.', 'My feet brought me here.']],
    low: [['За ці гроші я й усміхатися не буду!', 'I would not even smile for that!'], ['Продешевив... Розкажу онукам.', 'Too cheap... The grandkids will hear about this.']],
    broke: [['Нуль гривень. Зате здорові!', 'Zero hryvnias. But we have our health!']],
    full: [['Шостий товар! Мені вже ніде стояти!', 'Six things! There is no room left for me!']],
    fails: [['Другий пішов. Може, це через мій спів?', 'Two gone. Could it be my singing?'], ['Відпускай раніше, жаднюго!', 'Let go sooner, greedy!']],
    goatFriend: [['Їж, рогата, їж. Може, подобрішаєш.', 'Eat, horns, eat. It may soften you.'], ['Ми з нею граємо в доміно. Вона махлює.', 'We play dominoes. She cheats.']],
    goatAngry: [['Вона дивиться на мої вуса! На мої вуса!', 'She is looking at my mustache! My mustache!'], ['Ховай капусту!', 'Hide the cabbage!']],
    endless: [['Мільйон є, а спокою немає. Торгуймо далі!', 'We have a million but no peace. Let us trade on!'], ['Продаємо Місяць? Я на ньому дачу хотів!', 'Selling the Moon? I wanted a cottage there!'], ['У наш час динозаври були дешевші.', 'In my day dinosaurs were cheaper.'], ['Ще одна зірвана угода, і я закриваю базар!', 'One more lost deal and I close the market!']],
    paid: [['Дядько Степан повернув борг із подякою!', 'Uncle Stepan paid you back with thanks!']]
  });
  // Said once on a special day
  GRANDPA.special = {
    festival: ['Свято! Де мої танцювальні капці?', 'A festival! Where are my dancing slippers?'], big: ['Людей! Як на моєму третьому весіллі!', 'What a crowd! Just like my third wedding!'], rich: ['Стій рівно, тут пахне грошима.', 'Stand up straight, I smell money.'],
    goats: ['Їх багато! Я знав, що цей день настане!', 'So many of them! I knew this day would come!'], crazy: ['Ціни сказилися! Нарешті хтось, крім мене!', 'Prices have gone mad! Finally someone besides me!'], birthday: ['Мені сьогодні... багато! Де торт?', 'Today I turn... many! Where is the cake?'],
    inspect: ['Усміхайся інспекторові. Ширше. Ні, це вже лячно.', 'Smile at the inspector. Wider. No, that is scary.'], contest: ['Сусіднє село дивиться. Не осором мене!', 'The next village is watching. Do not embarrass me!']
  };
  // Secret pairs: who came + what Grandpa wears or what is on the counter
  GRANDPA.combo = {
    'colonel+king': ['Перед королем шапку знімають, полковнику!', 'Hats off before the king, colonel!'], 'goat+chef': ['Сьогодні в меню... не дивись так, козо!', 'On the menu today... do not look at me like that, goat!'], 'goat+farmer': ['Курка на голові, коза за прилавком. Ферма!', 'A hen on my head, a goat at the counter. A farm!'],
    'tourist+pirate': ['Селфі з піратом: пів ціни!', 'Selfie with a pirate: half price!'], 'rich+tycoon': ['У мене циліндр вищий.', 'My top hat is taller.'], 'olesia+rocker': ['Зніми, як я граю! Обома ногами!', 'Film me playing! With both feet!'], 'farmer+cowboy': ['Це місто замале для нас двох. А, ні, це село.', 'This town is too small for both of us. Oh wait, it is a village.'],
    'mayor+hero': ['Голово, я полечу над селом. Дозвіл не потрібен!', 'Mayor, I will fly over the village. No permit needed!'], 'seer+space': ['Зірки? Я щойно звідти.', 'Stars? I have just been there.'], 'khrystia+birthday': ['Христю, а де мій торт?', 'Khrystia, where is my cake?'], 'edik+cossack': ['Едіку, на шаблях чи на гривнях?', 'Edik, sabres or hryvnias?'],
    'goat+cabbage': ['Не дай їй нюхати! Тільки не нюхати!', 'Do not let her sniff it! No sniffing!'], 'goat+sofa': ['Минулий диван теж вона доїла.', 'She finished the last sofa too.'], 'olesia+tv': ['Доню, мене колись у телевізорі показували. Стояв за ним.', 'I was on TV once, dear. I stood on it.']
  };
  GRANDPA.about = { edik: ['Окуляри в нього гарні. Мені б такі.', 'Nice shades. I want a pair.'], khrystia: ['Христю, а борщ лишився?', 'Khrystia, any borscht left?'], olesia: ['Доню, зніми мене з лівого боку!', 'Film my left side, dear!'], mayor: ['Я за нього не голосував!', 'I did not vote for him!'], farmer: ['Свій чоловік! Дай знижку. Жартую!', 'He is one of us! Give him a discount. Kidding!'], rich: ['Я теж колись був багатий. У четвер.', 'I was rich once too. On a Thursday.'], seer: ['Спитай, чи забув я вимкнути праску!', 'Ask her if I left the iron on!'], postman: ['Юрку, мені листа не було? З 1974-го чекаю.', 'Yurko, any letter for me? I have waited since 1974.'], colonel: ['Я теж служив. У їдальні.', 'I served too. In the canteen.'], tourist: ['Хелоу! Май нейм із дід!', 'Hello! I am a tourist attraction!'] };

  // Shown over the buyer's words: what is special about this deal and what it changes. {g} is the extra goods.
  const TWISTS = {
    suitcase: ['Едік із валізою: платить більше, та поспішає', 'Edik brought a suitcase: pays more, waits less'], cousin: ['Едік привів кума: чекатиме довше', 'Edik brought a pal: he will wait longer'],
    pension: ['Христя отримала пенсію: одразу дає більше', 'Khrystia got her pension: opens higher'], borscht: ['Борщ кипить: ціна росте швидко, терпіння мало', 'Borscht is boiling: fast price, little patience'],
    selfie: ['Олеся робить селфі: +1 секунда терпіння', 'Olesia is taking a selfie: +1 second of patience'], live: ['Олеся в ефірі: ціна росте швидше', 'Olesia is live: the price climbs faster'],
    council: ['Голова веде засідання: повільно, зате довго', 'The mayor holds a session: slow but long'], grant: ['Голова отримав грант: платить на 25% більше', 'The mayor got a grant: pays 25% more'],
    barter: ['Фермер додасть до ціни: {g}', 'The farmer will add this on top: {g}'], rain: ['Суне хмара: дає більше, та чекає менше', 'A storm is coming: opens higher, waits less'],
    hungry: ['Коза голодна: торгується швидко й нервово', 'The goat is hungry: quick and nervous'], full: ['Коза щойно поїла: товар сьогодні не з’їсть', 'The goat has just eaten: your goods are safe'],
    friend: ['Привели друга, і він теж хоче: ціна росте швидше', 'A friend wants it too: the price climbs faster'], debt: ['Згадали старий борг: +12% понад ціну', 'Remembered an old debt: +12% on top'],
    gossip: ['Сусідка відволікає: ціна нижча, зате є час', 'A chatty neighbor: lower start, more time'], goatwalk: ['Повз іде коза, усі дивляться: +0,8 секунди', 'The goat walks by, everyone stares: +0.8 seconds'],
    bus: ['Поспішає на автобус: дешевше, але швидко піде', 'Has a bus to catch: cheaper, but leaves soon'], two: ['Два за ціною одного! У подарунок: {g}', 'Two for one! Comes with: {g}'],
    glasses: ['Без окулярів цін не бачить: ціна падає швидше', 'Forgot the glasses: the price drops faster'], stubborn: ['Впертий продавець: ціна падає повільно, зате довго', 'A stubborn seller: slow price, long patience'],
    collector: ['Рідкісний гість! Колекціонер платить майже вдвічі', 'A rare guest! A collector pays almost double'], noble: ['Щедра душа: +25% понад ціну', 'A generous soul: +25% on top'],
    parcel: ['У сумці посилка без адреси: {g}', 'A parcel with no address: {g}'],
    thanks: ['Коза пам’ятає пригощання: платить на 20% більше', 'The goat remembers the treat: pays 20% more']
  };
  // who: pictures on the scene; title, text, two (or three) buttons and what Grandpa says after each choice
  const CHOICES = {
    ransom: { who: 'goat_annoyed', title: ['Коза вкрала товар: {i}!', 'The goat stole your goods: {i}!'], text: ['Дивиться в очі й жує край.', 'She stares at you and chews a corner.'], a: ['Викупити за {s}', 'Buy it back for {s}'], b: ['Хай їсть', 'Let her eat it'], after: [['Шантажистка з рогами!', 'Blackmail with horns!'], ['Хоч смачно було?', 'Was it tasty, at least?']] },
    pair: { who: 's24', title: ['Толик: «Бери одне, друге вже обіцяв!»', 'Tolik: “Pick one, the other is promised!”'], text: ['Обидва дешевші, ніж на базарі.', 'Both are cheaper than at the market.'], a: ['{i} за {s}', '{i} for {s}'], b: ['{i2} за {s2}', '{i2} for {s2}'], c: ['Нічого не треба', 'Nothing, thanks'], after: [['Я б узяв друге.', 'I would have taken the other one.'], ['Я б узяв перше.', 'I would have taken the first one.'], ['Правильно, сарай не гумовий.', 'Right, the shed is not made of rubber.']] },
    contest: { who: 'mayor', title: ['Голова оголошує конкурс торгу!', 'The mayor announces a haggling contest!'], text: ['Продай наступне хоча б на 15% дорожче за звичайну ціну. Приз: {p}.', 'Make your next sale at least 15% above the fair price. Prize: {p}.'], a: ['Участь за {s}', 'Enter for {s}'], b: ['Я просто подивлюся', 'Just watching'], after: [['Не осором родину!', 'Do not shame the family!'], ['Злякався, так і скажи.', 'Scared? Just say so.']] },
    loan: { who: 's33', title: ['Степан просить позичити до завтра', 'Stepan asks for a loan until tomorrow'], text: ['Клянеться вусами, що поверне {p}.', 'He swears on his mustache to return {p}.'], a: ['Позичити {s}', 'Lend {s}'], b: ['Вибач, Степане', 'Sorry, Stepan'], after: [['Вуса в нього чесні.', 'It is an honest mustache.'], ['Тепер він зі мною не вітається.', 'Now he will not say hello to me.']] },
    teller: { who: 's31', title: ['Баба Ганя гадає на огірках', 'Granny Hania reads cucumbers'], text: ['Покаже на шкалі, коли піде наступний клієнт.', 'She will mark on the bar when the next person leaves.'], a: ['Погадати за {s}', 'Reading for {s}'], b: ['Не вірю огіркам', 'I do not trust cucumbers'], after: [['Огірки не брешуть!', 'Cucumbers never lie!'], ['А дарма. Мені вони нагадали козу.', 'Your loss. They predicted a goat for me.']] },
    storm: { who: 's34', title: ['Над базаром чорна хмара', 'A black cloud over the market'], text: ['Без плівки намокне весь товар і втратить 15% ціни.', 'With no cover, all your goods get wet and lose 15% of their value.'], a: ['Накрити за {s}', 'Cover them for {s}'], b: ['Саме висохне', 'They will dry'], after: [['Сухо, як у моєму анекдоті.', 'Dry as my jokes.'], ['Помилося. Теж користь.', 'At least it got a wash.']] },
    song: { who: 'olesia', title: ['Дід хоче заспівати для Олесі', 'Grandpa wants to sing for Olesia'], text: ['Захрипне, і сьогодні за нього дадуть на 10% менше. А якщо відпочине, то на 15% більше.', 'He will go hoarse and sell for 10% less today. If he rests, 15% more.'], a: ['Співай! Отримай {s}', 'Sing! Get {s}'], b: ['Краще відпочинь', 'Better rest'], after: [['Кхе... Вони плакали. Певно, від щастя.', 'Ahem... They cried. Of joy, I think.'], ['Полежу. Краса потребує спокою.', 'I will lie down. Beauty needs rest.']] },
    scales: { who: 'edik', title: ['Едік пропонує «перевірити» ваги', 'Edik offers to “check” your scales'], text: ['Каже, що він інспектор. Посвідчення намальоване.', 'He says he is an inspector. His badge is hand-drawn.'], a: ['Заплатити {s}', 'Pay {s}'], b: ['Прогнати: клієнт нервуватиме', 'Chase him off: next buyer gets nervous'], after: [['Гарно малює, до речі.', 'He draws well, by the way.'], ['Біжить! Диви, як біжить!', 'Look at him run!']] },
    advert: { who: 'olesia', title: ['Олеся зніме про тебе рекламу', 'Olesia will film an ad for you'], text: ['Два наступні покупці одразу дадуть більше.', 'The next two buyers will open higher.'], a: ['Знімай за {s}', 'Film it for {s}'], b: ['Я соромлюся', 'I am camera-shy'], after: [['Я в кадрі! Я в кадрі!', 'I am in the shot! I am in the shot!'], ['А я вже вуса розчесав...', 'And I had combed my mustache...']] },
    repair: { who: 's43', title: ['Орест підфарбує: {i}', 'Orest will touch up your goods: {i}'], text: ['Після його пензля річ коштує на 35% більше.', 'After his brush it is worth 35% more.'], a: ['Фарбуй за {s}', 'Paint it for {s}'], b: ['Лиши як є', 'Leave it as it is'], after: [['Гарно! Навіть на бджолу схоже.', 'Lovely! It even looks like a bee.'], ['Іржа теж колір.', 'Rust is a color too.']] },
    treat: { who: 'goat', title: ['Коза просить їсти', 'The goat wants a snack'], text: ['Нагодуєш, і вона прийде купувати: заплатить на 20% більше й товару не чіпатиме.', 'Feed her and she comes back to buy: pays 20% more and leaves your goods alone.'], a: ['Пригостити за {s}', 'Treat her for {s}'], b: ['Сама собі знайде', 'She will find something'], after: [['Мене ти так не годуєш!', 'You never feed me like that!'], ['Вона запам’ятала твоє обличчя.', 'She memorized your face.']] }
  };
  // two more visits of the goat
  Object.assign(CHOICES, {
    goatgift: { who: 'goat_sly', title: ['Коза щось притягла: {i}!', 'The goat dragged in something: {i}!'], text: ['Звідки, не каже. Коштує {v}. Хоче на капусту.', 'She will not say where from. Worth {v}. She wants cabbage money.'], a: ['Узяти за {s}', 'Take it for {s}'], b: ['Віднеси, де взяла', 'Put it back'], after: [['Не питай звідки. Я не питаю.', 'Do not ask where from. I never do.'], ['Чесність! Аж незвично.', 'Honesty! How unusual.']] },
    domino: { who: 'goat_annoyed', title: ['Дід і коза грають у доміно', 'Grandpa plays dominoes with the goat'], text: ['Коза ще ніколи не програвала. Але дід образиться, якщо поставиш на неї.', 'The goat has never lost. But Grandpa will sulk if you bet on her.'], a: ['На діда {s}. Він розквітне: +20% до ціни', '{s} on Grandpa. He will glow: +20% to his price'], b: ['На козу! +{s}, а дід −5%', 'On the goat! +{s}, but Grandpa −5%'], after: [['Програв, зате з гідністю!', 'I lost, but with dignity!'], ['Зрадник! Вона ж махлює!', 'Traitor! She cheats!']] }
  });
  // Special days: title, what changes today
  const SPECIALS = {
    festival: { icon: 'accordion', name: ['Свято села', 'Village festival'], text: ['Усі веселі: покупці одразу дають більше.', 'Everyone is merry: buyers open higher.'] },
    big: { icon: 'field', name: ['Великий базар', 'Big market day'], text: ['Три продавці замість двох і на одного покупця більше.', 'Three sellers instead of two and one more buyer.'] },
    rich: { icon: 'castle', name: ['День багатіїв', 'Rich customer day'], text: ['Платять на 15% більше, але чекають менше.', 'They pay 15% more but wait less.'] },
    goats: { icon: 'cabbage', name: ['Навала кіз', 'Goat invasion'], text: ['Щодругий покупець сьогодні з рогами. Сьогодні вони добріші, але їдять так само.', 'Every other buyer is a goat. They are kinder today but just as hungry.'] },
    crazy: { icon: 'rocket', name: ['День шалених цін', 'Crazy price day'], text: ['Товар продається на 60% дорожче, а купується на 30% дорожче.', 'Goods sell for 60% more and cost 30% more to buy.'] },
    birthday: { icon: 'cucumbers', name: ['День народження діда', 'Grandpa’s birthday'], text: ['Сьогодні за діда дають на 25% більше. І ковпак у подарунок!', 'Grandpa sells for 25% more today. And he gets a party hat!'] },
    inspect: { icon: 'kettle', name: ['Інспекція усмішок', 'Smile inspection'], text: ['Відпустив у зеленому: премія 6%. У червоному: штраф 6%.', 'Release in the green: 6% bonus. In the red: 6% fine.'] },
    contest: { icon: 'boar', name: ['Змагання сіл', 'Village competition'], text: ['Не зірви сьогодні жодної угоди. Увечері приз: 20% ранкових грошей.', 'Lose no deals today. The evening prize: 20% of your morning money.'] }
  };
  // name, how to get it, what Grandpa says when he puts it on
  const OUTFITS = {
    plain: [['Рідна вишиванка', 'Good old vyshyvanka'], ['Завжди з ним. Тут видно й куплені речі', 'Always his. Shows the things you bought'], ['Класика. Прасована в 1985-му.', 'A classic. Last ironed in 1985.']],
    birthday: [['Дід-іменинник', 'Birthday Grandpa'], ['Доживи до дня народження діда', 'Reach Grandpa’s birthday'], ['Свічок було забагато, викликали пожежників!', 'Too many candles, they called the fire brigade!']],
    farmer: [['Дід-фермер', 'Farmer Grandpa'], ['Продай фермерові п’ять разів', 'Sell to the farmer five times'], ['Це Зіна. Вона головна.', 'This is Zina. She is in charge.']],
    fisher: [['Дід-рибалка', 'Fisherman Grandpa'], ['Купи товар за половину ціни або дешевше', 'Buy goods for half price or less'], ['Отака була! Ні, отака!', 'It was this big! No, THIS big!']],
    rocker: [['Дід-рокер', 'Rocker Grandpa'], ['Дозволь дідові заспівати для Олесі', 'Let Grandpa sing for Olesia'], ['Гучність? Одинадцять!', 'Volume? Eleven!']],
    cowboy: [['Дід-ковбой', 'Cowboy Grandpa'], ['Уклади п’ять угод поспіль', 'Close five deals in a row'], ['Коня немає. Є коза. Не дається.', 'No horse. There is a goat. She refuses.']],
    chef: [['Дід-кухар', 'Chef Grandpa'], ['Дай козі з’їсти твій товар', 'Let the goat eat your goods'], ['Сьогодні борщ. Завтра теж борщ.', 'Today: borscht. Tomorrow: also borscht.']],
    cossack: [['Дід-козак', 'Cossack Grandpa'], ['Виграй конкурс голови або змагання сіл', 'Win the mayor’s contest or the village competition'], ['Перо справжнє. Гуска досі злиться.', 'The feather is real. The goose is still angry.']],
    koliada: [['Дід-колядник', 'Caroler Grandpa'], ['Заверши один виклик дня', 'Finish one daily challenge'], ['Добрий вечір тобі! Давай ковбасу!', 'Good evening to you! Hand over the sausage!']],
    pirate: [['Дід-пірат', 'Pirate Grandpa'], ['Викупи товар у кози', 'Buy your goods back from the goat'], ['Арр! Це не папуга, але він старається!', 'Arr! He is not a parrot, but he tries!']],
    hero: [['Супердід', 'Super Grandpa'], ['Продай за мить до втечі покупця', 'Sell a split second before the buyer leaves'], ['Моя сила: сплю сидячи!', 'My power: I sleep sitting up!']],
    king: [['Дід-король', 'King Grandpa'], ['Продай діда на 40% дорожче за звичайну ціну', 'Sell Grandpa 40% above his fair price'], ['Указую: обід двічі на день!', 'I decree: lunch twice a day!']],
    tycoon: [['Дід-мільйонер', 'Millionaire Grandpa'], ['Зароби мільйон', 'Earn a million'], ['Купіть мені ще один циліндр. Для циліндра.', 'Buy me another top hat. For the top hat.']],
    space: [['Дід-космонавт', 'Astronaut Grandpa'], ['Продай ракету або щось неземне', 'Sell a rocket or something unearthly'], ['Г’юстоне, у нас борщ!', 'Houston, we have borscht!']]
  };
  const ACHIEVEMENTS = {
    million: [['Перший мільйон', 'First million'], ['Зароби мільйон гривень', 'Earn a million hryvnias']],
    perfect: [['По самому краю', 'On the edge'], ['Продай за мить до того, як покупець утече', 'Sell a split second before the buyer leaves']],
    streak: [['П’ять із п’яти', 'Five for five'], ['Уклади п’ять угод поспіль', 'Close five deals in a row']],
    star: [['Зірковий дід', 'Star Grandpa'], ['Продай діда на 40% дорожче за звичайну ціну', 'Sell Grandpa 40% above his fair price']],
    lunch: [['Обід для кози', 'Goat lunch'], ['Дай козі з’їсти твій товар', 'Let the goat eat your goods']],
    home: [['Вечір із дідом', 'Evening with Grandpa'], ['Закінчи день, не продавши діда', 'Finish a day without selling Grandpa']],
    wardrobe: [['Дід при повному параді', 'Fully dressed'], ['Купи дідові всі п’ять речей', 'Buy Grandpa all five upgrades']],
    bargain: [['Майже задарма', 'Practically free'], ['Купи товар за половину ціни або дешевше', 'Buy goods for half price or less']],
    demand: [['Гарячий товар', 'Hot goods'], ['Продай товар дня за подвійною ціною або дорожче', 'Sell the goods of the day at double price or more']],
    winner: [['Чемпіон базару', 'Market champion'], ['Виграй конкурс голови', 'Win the mayor’s contest']],
    fast: [['Швидкі гроші', 'Fast money'], ['Зароби мільйон за 10 днів або швидше', 'Make a million in 10 days or fewer']],
    both: [['І дід, і гроші', 'Two lives'], ['Побач обидва фінали', 'See both endings']],
    guests: [['Усе село в гостях', 'Full guest book'], ['Познайомся з усіма таємними гостями', 'Meet every secret guest']],
    closet: [['Дід на всі випадки', 'A Grandpa for every occasion'], ['Збери всі костюми діда', 'Collect every Grandpa outfit']],
    tamer: [['Приборкувач кози', 'Goat tamer'], ['Продай козі, коли вона вже трясеться', 'Sell to the goat while she is already shaking']],
    calendar: [['Календар базару', 'Market calendar'], ['Переживи всі вісім особливих днів', 'Live through all eight special days']],
    daily: [['Виклик прийнято', 'Challenge accepted'], ['Заверши виклик дня', 'Finish a daily challenge']],
    week: [['Завсідник', 'A regular'], ['Заверши виклики трьох різних днів', 'Finish challenges on three different days']],
    marathon: [['Базар без вихідних', 'No days off'], ['Проживи 10 днів у нескінченному базарі', 'Last 10 days in the endless market']],
    // hidden until earned
    gold: [['Дід на вагу золота', 'Worth his weight in gold'], ['Продай діда на 70% дорожче за звичайну ціну', 'Sell Grandpa 70% above his fair price'], 1],
    zero: [['Чиста кишеня', 'Clean pockets'], ['Витрать усе до останньої гривні', 'Spend every last hryvnia'], 1],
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
  SG.data = { PEOPLE, SELLERS, SELLER_LINES, GOODS, UPGRADE_TEXT, GRANDPA, RETURNS, TWISTS, CHOICES, ACHIEVEMENTS, SPECIALS, OUTFITS, ZERO, COUNT, GOAT_TASTE };
})();

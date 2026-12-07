"use strict";

const lessons = [
  {
    title: "Что такое аура",
    image: "aura.webp",
    alt: "Бирюзовое свечение окружает светлую точку. У края ореола цвет постепенно темнеет.",
    introduction: "В этом курсе аура — художественный образ состояния. Представьте светлый круг на тёмном фоне. Точка в центре может напоминать тихую минуту, а расходящиеся от неё линии — то, как это чувство постепенно меняется.",
    example: "Посмотрите на иллюстрацию. Взгляд может сначала остановиться на светлом центре и только потом заметить внешний ореол. Кто-то увидит в этом спокойствие, а кто-то — ожидание. У одного рисунка бывает несколько прочтений.",
    steps: ["Вспомните один момент сегодняшнего дня. Подберите к нему слово, например «интерес».", "На листе нарисуйте точку и окружите её одним пятном света или цвета. Вы сами выбираете размер пятна.", "Сравните рисунок со своим словом. Что в рисунке помогло передать ваше ощущение?"],
    prompt: "Какое слово вы выбрали и каким получился ваш образ?",
    placeholder: "Моё слово… В центре моего рисунка…"
  },
  {
    title: "Цвет и настроение",
    image: "color.webp",
    alt: "По тёмному фону проходят диагональные полосы кораллового, медного и золотистого цветов.",
    introduction: "Цвет может напомнить о конкретном месте или событии. Тёплая охра для одного человека связана с осенней прогулкой, для другого — со светом настольной лампы. Здесь важны ваши собственные ассоциации.",
    example: "На иллюстрации светлая золотистая полоса соседствует с приглушённой медной. Прикройте одну из них ладонью, затем другую. Заметьте, меняется ли впечатление от оставшегося цвета.",
    steps: ["Вспомните начало и конец одного дня. Назовите по одному чувству для каждого момента.", "Выберите для каждого чувства цвет. Положите два цветных предмета рядом или нарисуйте два пятна.", "Добавьте между ними третий оттенок. Представьте, какой момент дня он мог бы обозначать."],
    prompt: "Какие оттенки вошли в вашу палитру и с чем вы их связали?",
    placeholder: "Утро у меня связано с… К вечеру цвет стал…"
  },
  {
    title: "Контур и движение",
    image: "contour.webp",
    alt: "Тонкие светлые линии повторяют волнистый контур, то приближаясь друг к другу, то расходясь.",
    introduction: "Линия бывает плавной, прерывистой, ровной или угловатой. Даже неподвижный контур может создавать ощущение движения. Попробуем показать одно переживание двумя разными линиями.",
    example: "Проведите пальцем в воздухе по одной из линий на обложке. Теперь повторите движение короткими штрихами. Подумайте, какой вариант лучше передаёт ваш сегодняшний темп.",
    steps: ["Нарисуйте два одинаковых круга. Внутри первого проведите три плавные линии, внутри второго — три ломаные.", "Выберите круг, который больше похож на ритм вашего дня. Измените расстояние между линиями в одном месте.", "Дайте рисунку название. Посмотрите на него ещё раз и решите, какую деталь вы хотите оставить."],
    prompt: "Как называется ваш рисунок? Какая деталь лучше всего передаёт движение?",
    placeholder: "Я назвал(а) рисунок… Его ритм виден в…"
  }
];

const readState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("waywhales-aura-notebook") || "{}") || {};
    return {
      notes: lessons.map((_, i) => typeof saved.notes?.[i] === "string" ? saved.notes[i] : ""),
      done: lessons.map((_, i) => saved.done?.[i] === true)
    };
  } catch { return {notes: ["", "", ""], done: [false, false, false]}; }
};
const state = readState();
let storageOK = true;
function persist() {
  try {
    localStorage.setItem("waywhales-aura-notebook", JSON.stringify(state));
    storageOK = true;
  } catch { storageOK = false; }
  return storageOK;
}

const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const q = (selector, root = document) => root.querySelector(selector);
const dialog = q("#reader");
const content = q("#dialog-content");
function showLesson(i) {
  const l = lessons[i];
  content.innerHTML = '<img class="modal-cover" src="./assets/'+l.image+'" alt="'+l.alt+'"><div class="modal-body"><div class="eyebrow">Урок '+(i+1)+' из 3</div><h2 id="dialog-title" tabindex="-1">'+l.title+'</h2><p>'+l.introduction+'</p><h3>Рассмотрите образ</h3><p>'+l.example+'</p><div class="practice"><h3>Попробуйте сами</h3><ol>'+l.steps.map(s => "<li>"+s+"</li>").join("")+'</ol></div><label class="note-label" for="lesson-note">'+l.prompt+'</label><textarea class="note-input" id="lesson-note" rows="3" placeholder="'+l.placeholder+'"></textarea><span class="note-status" aria-live="polite"></span><div class="modal-actions"><button class="button gold done-button"></button><a class="button outline next-link"></a></div></div>';
  const note = q("#lesson-note", content);
  const status = q(".note-status", content);
  const done = q(".done-button", content);
  function showStatus() {
    status.textContent = !storageOK ? "Эта запись доступна до закрытия страницы. Браузер заблокировал сохранение." : state.notes[i] ? "Заметка сохранена в этом браузере." : "Заметка сохранится в вашем блокноте в этом браузере.";
  }
  function showDone() {
    done.disabled = state.done[i];
    done.innerHTML = icon("check") + (state.done[i] ? "Урок пройден" : "Отметить пройденным");
  }
  note.value = state.notes[i];
  showStatus();
  showDone();
  note.addEventListener("input", () => { state.notes[i] = note.value; persist(); showStatus(); });
  done.addEventListener("click", () => {
    state.done[i] = true; persist(); showDone(); showStatus(); q(".next-link",content).focus();
  });
  const next = q(".next-link", content);
  next.href = i < 2 ? "#lesson-"+(i+2) : "#notebook";
  next.textContent = i < 2 ? "Следующий урок" : "Открыть блокнот";
}

function showNotebook() {
  content.innerHTML = '<div class="modal-body notebook-body"><div class="eyebrow">'+icon("note")+'Личные записи</div><h2 id="dialog-title" tabindex="-1">Мой блокнот</h2><p>Пройдено уроков: '+state.done.filter(Boolean).length+' из 3. Здесь собраны ваши ответы на задания. Записи хранятся в этом браузере.</p><div class="book-list"></div></div>';
  const list = q(".book-list", content);
  lessons.forEach((lesson, i) => {
    const entry = document.createElement("section");
    entry.className = "book-entry";
    entry.innerHTML = '<h3>'+lesson.title+'</h3><p></p><a href="#lesson-'+(i+1)+'"></a>';
    q("p",entry).textContent = state.notes[i] || "Записей пока нет.";
    q("a",entry).textContent = state.notes[i] ? "Открыть и изменить запись" : "Перейти к заданию";
    list.append(entry);
  });
}


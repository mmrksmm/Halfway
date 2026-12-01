# Как подать Halfway на FRONTIER//26 — пошагово

Дедлайн: **11 декабря 2026, AoE** (часовой пояс UTC−12, то есть по Москве это 12 декабря около 15:00).
Хакатон стартует **4 декабря**. Всё ниже можно подготовить заранее, но отправить форму можно только
когда откроется приём работ.

## Что требуют правила для трека SHIP

| Требование | Что у нас есть | Где лежит |
|---|---|---|
| Описание проекта | Готовый текст на английском | `submission/DEVPOST.md` |
| Демонстрационные материалы | Сценарий видео + скриншоты + презентация | `submission/VIDEO_SCRIPT.md`, `submission/screenshots/`, презентация-артефакт |
| Рабочий прототип / ссылка на демо | Приложение | https://mmrksmm.github.io/Halfway/ |
| Репозиторий с кодом | Весь проект | https://github.com/mmrksmm/Halfway |
| Раскрытие сторонних инструментов и ИИ | Раздел Disclosure | конец `DEVPOST.md` |

## Шаг 1. Репозиторий на GitHub

**Готово:** https://github.com/mmrksmm/Halfway (публичный).

## Шаг 2. Демо-ссылка

**Готово:** https://mmrksmm.github.io/Halfway/ (GitHub Pages). Обновляется сам после каждой отправки
изменений на GitHub. Голос там готовится чуть медленнее, чем на хостинге с заголовками из `_headers`
(Netlify, Cloudflare) или `vercel.json` (Vercel), в остальном всё то же.

После этого откройте ссылку в Chrome и проверьте: приветствие → Try a conversation → нажать фразу
→ звучит голос. Голос в первый раз скачивается ~20–40 секунд.

## Шаг 3. Видео

**Готово:** `submission/halfway-demo.mp4` (~1:39, 1080p, 30 fps). Анимационный ролик на Remotion
(код в папке `video/`): 3D-мокапы, курсор нажимает подсказки, переходы, кинетическая типографика,
голос диктора (Kokoro, af_heart), голос Daniel (Kokoro, am_michael), синтезированные звуки и музыка.
**Загружено на YouTube (Unlisted):** https://youtu.be/L99IDOaJzyc — эту ссылку вставить в Devpost.
Чтобы что-то поменять в ролике, попросите Claude: правки вносятся в `video/src/scenes.tsx`.

Если захотите записать живую версию с мышкой (по желанию):
- Сценарий и таймкоды: `submission/VIDEO_SCRIPT.md`.
- Запись экрана со звуком: **Win + G** (Xbox Game Bar) или OBS Studio.
- Удобные демо-ссылки (подставьте свой адрес вместо localhost):
  - `/?heard=How%20did%20you%20sleep%20last%20night%3F&hints=bad,leg&partner=Anna&tab=body`
  - `/?open=urgent`

## Шаг 4. Форма на Devpost

| Поле Devpost | Что вставить |
|---|---|
| Project name | Halfway |
| Elevator pitch | строка «Tagline» из `DEVPOST.md` |
| About the project | всё от «## Inspiration» до «## Built with» из `DEVPOST.md` |
| Built with | список из раздела «Built with» |
| Try it out | https://mmrksmm.github.io/Halfway/ и https://github.com/mmrksmm/Halfway |
| Video demo | https://youtu.be/L99IDOaJzyc |
| Image gallery | файлы из `submission/screenshots/` (1, 2, 3, 5, 6) |
| Track | SHIP — The Buildathon |
| Дополнительно | PDF презентации (в презентации: Share → Export → PDF) |

Перед отправкой:
- [x] В `DEVPOST.md` вписаны ссылки на демо и репозиторий.
- [ ] В разделе Disclosure вписано, что сделано **в период 4–11 декабря** (правила требуют явно
      отделить работу во время хакатона от сделанного раньше).
- [ ] На последнем слайде презентации заменены `[DEMO LINK]` и `[REPOSITORY LINK]` — скажите мне ссылки, я обновлю.
- [ ] Демо-ссылка открывается в режиме инкогнито (без ваших сохранённых данных).
- [ ] Презентация открыта для просмотра (Share), если даёте на неё ссылку.

## Что важно помнить

- Правила требуют раскрыть использование ИИ — это сделано, скрывать не нужно и нельзя.
- Если вам меньше 18 — нужно согласие родителей.
- Призы могут быть недоступны в некоторых странах — уточните у организаторов, если это важно.

## План на 4–11 декабря (для раздела Disclosure)

Строку «During the event I …» в `DEVPOST.md` заполняем **после** того, как работа сделана, и только тем, что
действительно сделано в эти дни. Коммиты на GitHub с датами 4–11 декабря это подтвердят.

| Что сделать | Кто | Черновик фразы (вставлять, только если сделано) |
|---|---|---|
| Запоминать выбранные фразы на устройстве и предлагать их снова | с Claude | added on-device learning: Halfway remembers the sentences a person chooses and offers them again |
| Картинки-символы рядом со словами | с Claude | added picture symbols next to the hint words |
| Дать попробовать 2–3 людям и записать, что мешало | вы | tested the app with [N] people and changed [WHAT] because of what they said |
| Сравнить время ответа: набор текста и Halfway | вы | measured answer time: typing [X] s, Halfway [Y] s, over [N] sentences |

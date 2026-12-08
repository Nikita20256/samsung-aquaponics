from pathlib import Path
import re
import sys
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'outputs' / 'Отчёт_веб_и_мобильное_приложение.docx'
SHOTS = Path('C:/Users/Nikita/Pictures/Screenshots')
MOBILE = Path('C:/Users/Nikita/Downloads/Telegram Desktop')
doc = Document()
pending_page = False
sec = doc.sections[0]
sec.page_width = Inches(8.5)
sec.page_height = Inches(11)
sec.top_margin = sec.bottom_margin = Inches(1)
sec.left_margin = sec.right_margin = Inches(1)
sec.footer_distance = Inches(.45)

for name in ['Normal', 'Title', 'Heading 1', 'Heading 2', 'Caption', 'Footer']:
    style = doc.styles[name]
    style.font.name = 'Times New Roman'
    style.font.color.rgb = RGBColor(0, 0, 0)
    style.font.size = Pt(12)
    rpr = style.element.get_or_add_rPr()
    fonts = rpr.find(qn('w:rFonts'))
    if fonts is not None:
        for key in list(fonts.attrib):
            if 'Theme' in key:
                del fonts.attrib[key]
        for key in ['ascii', 'hAnsi', 'eastAsia', 'cs']:
            fonts.set(qn('w:' + key), 'Times New Roman')
    lang = OxmlElement('w:lang')
    lang.set(qn('w:val'), 'ru-RU')
    rpr.append(lang)

normal = doc.styles['Normal'].paragraph_format
normal.line_spacing = 1.1
normal.space_before = Pt(0)
normal.space_after = Pt(6)
normal.widow_control = True
for name, size in [('Heading 1', 15), ('Heading 2', 13)]:
    s = doc.styles[name]
    s.font.size = Pt(size)
    s.font.bold = True
    s.paragraph_format.space_before = Pt(10)
    s.paragraph_format.space_after = Pt(6)
    s.paragraph_format.keep_with_next = True
capstyle = doc.styles['Caption']
capstyle.font.size = Pt(11)
capstyle.font.italic = False
capstyle.font.bold = False
capstyle.paragraph_format.line_spacing = 1
capstyle.paragraph_format.space_after = Pt(8)
capstyle.paragraph_format.keep_together = True

def field(p, code, display):
    f = OxmlElement('w:fldSimple')
    f.set(qn('w:instr'), code)
    r = OxmlElement('w:r')
    t = OxmlElement('w:t')
    t.text = display
    r.append(t)
    f.append(r)
    p._p.append(f)

footer = sec.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
field(footer, 'PAGE', '1')

def para(text, keep=False):
    global pending_page
    p = doc.add_paragraph()
    if pending_page:
        p.paragraph_format.page_break_before = True
        pending_page = False
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.keep_with_next = keep
    # Internal links retain the requested literal placeholder in the visible text.
    for token in re.split(r'(\[\[\d+\]\]|\[\[FN_[A-Z]+\]\])', text):
        if token.startswith('[[FN_'):
            p.add_run(token)
        elif token.startswith('[['):
            n = int(token[2:-2])
            h = OxmlElement('w:hyperlink')
            h.set(qn('w:anchor'), f'fig_{n}')
            h.set(qn('w:history'), '1')
            r = OxmlElement('w:r')
            t = OxmlElement('w:t')
            t.text = '2.х'
            r.append(t)
            h.append(r)
            p._p.append(h)
        else:
            p.add_run(token)
    return p

def heading(text, level=1):
    global pending_page
    p = doc.add_heading(text, level=level)
    if pending_page:
        p.paragraph_format.page_break_before = True
        pending_page = False

def page():
    global pending_page
    pending_page = True

def caption(container, n, title):
    p = container.add_paragraph(style='Caption')
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    start = OxmlElement('w:bookmarkStart')
    start.set(qn('w:id'), str(n))
    start.set(qn('w:name'), f'fig_{n}')
    end = OxmlElement('w:bookmarkEnd')
    end.set(qn('w:id'), str(n))
    p._p.append(start)
    p.add_run('Рисунок 2.х')
    p._p.append(end)
    p.add_run(' — ' + title)

def picture(container, path, maxw, maxh):
    with Image.open(path) as im:
        w, h = im.size
    scale = min(maxw / w, maxh / h)
    p = container.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1
    p.paragraph_format.keep_with_next = True
    shape = p.add_run().add_picture(str(path), width=Inches(w*scale), height=Inches(h*scale))
    shape._inline.docPr.set('descr', path.stem)

def shot(time):
    return SHOTS / f'Снимок экрана 2026-12-06 {time}.png'

def phone(n):
    return MOBILE / f'photo_{n}_2026-12-07_01-08-08.jpg'

def fig(n, path, title, maxh=2.6, maxw=6.4):
    picture(doc, path, maxw, maxh)
    caption(doc, n, title)

def pair(items, height=5.0, width=2.32):
    for n, path, title in items:
        picture(doc, path, 4.5, height)
        caption(doc, n, title)

def theme_pair(items, title, height=5.3, width=2.45):
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for column in table.columns:
        column.width = Inches(3.2)
    borders = OxmlElement('w:tblBorders')
    for edge in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
        border = OxmlElement('w:' + edge)
        border.set(qn('w:val'), 'nil')
        borders.append(border)
    table._tbl.tblPr.append(borders)
    table.rows[0]._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))
    for cell, (n, path, screen_title) in zip(table.rows[0].cells, items):
        cell.width = Inches(3.2)
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
        empty = cell.paragraphs[0]
        empty.paragraph_format.space_before = Pt(0)
        empty.paragraph_format.space_after = Pt(0)
        empty.paragraph_format.line_spacing = Pt(1)
        empty.paragraph_format.keep_with_next = True
        empty.add_run().font.size = Pt(1)
        picture(cell, path, width, height)
    caption(doc, items[0][0], title)

def comparison_table():
    p = doc.add_paragraph('Таблица 2.х — Сравнение технологий мобильной разработки', style='Caption')
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.keep_with_next = True
    rows = [
        ['Критерий', 'React Native + Expo', 'Flutter', 'Нативная разработка'],
        ['Языки', 'JavaScript и TypeScript', 'Dart', 'Kotlin для Android, Swift для iOS'],
        ['Код для Android и iOS', 'Общие компоненты и логика; отдельные адаптации при необходимости',
         'Общий код на Dart; отдельные адаптации при необходимости',
         'Два отдельных клиента: Android и iOS'],
        ['Связь с веб-частью проекта', 'Общий подход React: компоненты, Hooks и JavaScript',
         'Нужно освоить Dart и систему виджетов Flutter',
         'Нужно освоить инструменты и подходы обеих платформ'],
        ['Проверка на телефоне', 'Expo Go для поддерживаемых модулей; собственная сборка для остальных',
         'Запуск через Flutter SDK; изменения интерфейса проверяются с hot reload',
         'Отдельная сборка и запуск средствами Android Studio и Xcode'],
        ['Создание интерфейса', 'Компоненты React, связанные с нативными элементами платформы',
         'Собственная система виджетов и отрисовки',
         'Jetpack Compose для Android и SwiftUI для iOS'],
        ['Работа с функциями платформы', 'Модули Expo и React Native; для своего нативного кода нужна отдельная сборка',
         'Плагины и вызовы нативного кода через платформенные каналы',
         'Прямое использование API соответствующей платформы'],
        ['Затраты на развитие Fish & Greens', 'Общая мобильная кодовая база и знакомый подход React',
         'Общая кодовая база, но отдельные язык и экосистема',
         'Изменения интерфейса нужно реализовывать в двух клиентах'],
    ]
    table = doc.add_table(rows=0, cols=4)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    widths = [1.2, 1.8, 1.7, 1.8]
    for col, width in zip(table.columns, widths):
        col.width = Inches(width)
    borders = OxmlElement('w:tblBorders')
    for edge in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
        b = OxmlElement('w:' + edge)
        b.set(qn('w:val'), 'single')
        b.set(qn('w:sz'), '4')
        b.set(qn('w:color'), '000000')
        borders.append(b)
    table._tbl.tblPr.append(borders)
    for i, values in enumerate(rows):
        row = table.add_row()
        row._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))
        if i == 0:
            row._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
        for j, (cell, text) in enumerate(zip(row.cells, values)):
            cell.width = Inches(widths[j])
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
            margins = OxmlElement('w:tcMar')
            for edge in ['top', 'left', 'bottom', 'right']:
                m = OxmlElement('w:' + edge)
                m.set(qn('w:w'), '80')
                m.set(qn('w:type'), 'dxa')
                margins.append(m)
            cell._tc.get_or_add_tcPr().append(margins)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1
            p.paragraph_format.keep_with_next = i == 0
            r = p.add_run(text)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(11)
            r.font.bold = False

heading('1. Вёрстка редизайна макета веб-приложения')
heading('1.1. Страница «О проекте»', 2)
para('В рамках редизайна веб-приложения Fish & Greens выполнена вёрстка страницы «О проекте». На ней размещены описание установки, схема её работы и планируемые характеристики. Для оформления использованы светлый фон, тёмно-зелёные карточки и зелёные кнопки.')
para('Первый блок знакомит посетителя с назначением проекта. Слева расположены заголовок, описание и кнопка «Оформить предзаказ». Справа представлена визуализация модуля для установки на аквариум (рисунок [[1]]).', True)
fig(1, shot('161559'), 'Начальный блок страницы «О проекте»', 2.35)
para('В разделе «Что делает Fish & Greens» размещены три карточки: показания датчиков в приложении, управление помпой и подсветкой, выращивание растений над аквариумом. В каждой карточке используются иконка, заголовок и пояснение (рисунок [[2]]).', True)
fig(2, shot('161607'), 'Описание возможностей проекта', 2.35)

page()
para('Принцип циркуляции воды представлен схемой из четырёх этапов: аквариум, растения, фильтрация и возврат воды. Этапы пронумерованы и соединены стрелками. В нижней части обозначена помпа, поддерживающая движение воды (рисунок [[3]]).', True)
fig(3, shot('161612'), 'Схема движения воды в установке', 2.6)
para('Следующий блок посвящён контролю условий в установке. Слева приведено описание измеряемых параметров и функций, находящихся в разработке. Справа расположены карточки температуры среды, освещённости и уровня воды (рисунок [[4]]).', True)
fig(4, shot('161616'), 'Контролируемые параметры установки', 2.5)

page()
para('Планируемые характеристики вынесены в отдельный раздел. Слева указано, что проект находится на стадии прототипа, а значения будут уточнены после испытаний. Справа размещена сетка с параметрами установки. Внизу страницы расположен подвал с названием проекта (рисунок [[5]]).', True)
fig(5, shot('161626'), 'Планируемые характеристики и подвал страницы', 2.65)
para('Для оформления предзаказа предусмотрено модальное окно. Форма содержит поля ФИО, телефона, города и необязательной электронной почты, а также флажок согласия на обработку персональных данных. На рисунке [[6]] показана пустая форма, на рисунке [[7]] — заполненная форма с активной кнопкой отправки.', True)
pair([(6, shot('161634'), 'Форма оформления предзаказа'), (7, shot('161716'), 'Заполненная форма предзаказа')], height=3.35, width=3.0)

page()
para('После успешной отправки вместо полей появляется сообщение «Заявка принята». Пользователю сообщается о предстоящей обратной связи. Для завершения работы с окном предусмотрена кнопка «Закрыть» (рисунок [[8]]).', True)
fig(8, shot('161721'), 'Подтверждение отправки заявки', 2.5)
para('Полученные заявки отображаются во вкладке «Предзаказы» панели администратора. Таблица содержит контакты заявителя и дату отправки. Над ней расположена строка поиска по ФИО, телефону, городу или почте. Для каждой записи предусмотрена кнопка удаления (рисунок [[9]]).', True)
fig(9, shot('161752'), 'Заявки в панели администратора', 2.6)

page()
heading('1.2. Страница «Наши растения»', 2)
para('Каталог растений оформлен в виде сетки карточек с фотографиями и названиями. Кнопка со стрелкой открывает подробное описание. В режиме управления доступны редактирование и удаление записей, а добавление нового растения вынесено в отдельную карточку со знаком «плюс» (рисунок [[10]]).', True)
fig(10, shot('162059'), 'Обновлённая страница «Наши растения»', 2.6)
para('На странице растения размещены фотография, название и описание. Над изображением находится ссылка для возврата в каталог. Ниже расположены карточки температуры выращивания, продолжительности освещения и сведений о витаминах. Пример страницы базилика представлен на рисунке [[11]].', True)
fig(11, shot('162107'), 'Страница подробного описания растения', 2.6)

page()
para('Для пополнения каталога предусмотрено модальное окно «Новое растение». В форме можно указать название, загрузить изображение и ввести описание. Отдельные поля отведены для сведений о витаминах и минералах, температуре и освещении. Внизу расположены кнопки «Отмена» и «Добавить растение». При открытии окна основная страница затемняется и размывается (рисунок [[12]]).', True)
fig(12, shot('162135'), 'Форма добавления растения в каталог', 5.5, 4.8)

page()
heading('2. Выбор инструментов разработки мобильного приложения')
para('Для Fish & Greens требовалось мобильное приложение для Android и iOS с показаниями датчиков, управлением оборудованием и настройками пользователя. При выборе инструментов учитывались общая кодовая база для двух платформ, проверка интерфейса на телефоне и возможность использовать подходы уже существующей веб-части на React.')
para('Рассмотрены React Native[[FN_RN]] с Expo[[FN_EXPO]], Flutter[[FN_FLUTTER]] и отдельная нативная разработка на Kotlin для Android[[FN_KOTLIN]] и Swift для iOS[[FN_SWIFT]]. Сравнение приведено в таблице 2.х. Оценка затрат относится к условиям Fish & Greens и основана на используемых языках и количестве поддерживаемых клиентов.')
comparison_table()
para('Для реализации выбран React Native с Expo. Его преимущество для Fish & Greens связано с веб-частью проекта: в обоих клиентах применяются компоненты React и JavaScript. Это позволяет использовать знакомый способ построения интерфейса и организации состояния. Мобильные компоненты при этом создаются отдельно. Общая база кода Android и iOS упрощает внесение одинаковых изменений, а Expo предоставляет инструменты проверки приложения на устройстве.')
para('Flutter также позволяет поддерживать общий мобильный код и подходит для собственного оформления экранов, но потребовал бы перехода к Dart и другой системе виджетов. Отдельные приложения на Kotlin и Swift дают прямой доступ к API платформ, однако требуют двух реализаций интерфейса. Для клиента, основные задачи которого связаны с показом данных и обращением к серверу, преимущества React Native с Expo лучше соответствуют условиям проекта.')
para('В выбранном стеке используется TypeScript для проверки типов устройств, показаний и ответов API. Состояние экранов управляется через React Hooks, общая сессия — через Context API. Мобильный клиент обращается к REST API с помощью fetch, получает JSON и передаёт JWT-токен при авторизованных запросах. В веб-части для запросов применяется Axios.')

page()
heading('3. Реализация мобильного приложения')
para('Интерфейс Fish & Greens оформлен в зелёных тонах с растительными элементами на фоне. Информация размещена на полупрозрачных карточках со скруглёнными углами. Для основных экранов предусмотрены светлая и тёмная темы.')
heading('3.1. Загрузка и авторизация', 2)
para('При запуске отображается экран с названием приложения, изображением рыб и надписью «Загрузка» (рисунок [[13]]). Для входа предусмотрены поля логина и пароля, переключатель видимости пароля и кнопка «Войти». Ниже размещены ссылки для восстановления доступа и создания аккаунта (рисунок [[14]]).', True)
pair([(13, phone(13), 'Загрузочный экран приложения'), (14, phone(12), 'Экран авторизации')], height=4.95)

page()
heading('3.2. Просмотр показаний датчиков', 2)
para('Экран «Датчики» содержит четыре карточки: влажность почвы, температура среды, освещённость и наличие воды. Значения дополнены графическими шкалами. В карточке температуры также отображаются минимум и максимум. Внизу расположена панель перехода между разделами «Датчики», «Управление» и «Профиль». Светлый и тёмный варианты оформления представлены на рисунке [[15]].', True)
theme_pair([(15, phone(11), ''), (16, phone(4), '')], 'Экран датчиков в светлой и тёмной темах')

page()
heading('3.3. Управление оборудованием', 2)
para('Раздел «Управление» содержит блоки освещения и аэрации. В первом отображаются освещённость и счётчик включений, во втором — состояние аэрации. Для оборудования доступны режимы «Выкл», «Авто» и «Вкл». Экран в светлой и тёмной темах показан на рисунке [[18]]. В обоих вариантах сохраняются расположение блоков и порядок переключателей.', True)
theme_pair([(18, phone(7), ''), (21, phone(3), '')], 'Экран управления в светлой и тёмной темах')

page()
heading('3.4. Профиль пользователя', 2)
para('В профиле размещены имя пользователя и сведения об электронной почте. Ниже находятся форма изменения контактного адреса и блок безопасности. Для смены пароля предусмотрены поля текущего пароля, нового пароля и его подтверждения. Под формой расположена кнопка выхода из аккаунта. Оба варианта оформления профиля представлены на рисунке [[22]].', True)
theme_pair([(22, phone(6), ''), (23, phone(2), '')], 'Профиль пользователя в светлой и тёмной темах')

page()
heading('3.5. Настройка уведомлений', 2)
para('Вкладка «Уведомления» содержит настройки отправки писем и отдельный переключатель уведомлений для выбранного устройства. В блоке «Пороги датчиков» можно задать нижнюю и верхнюю границы показаний с помощью числовых полей и ползунков. Ниже расположены кнопки сохранения изменений и проверки почты. Светлая и тёмная темы экрана показаны на рисунке [[24]].', True)
theme_pair([(24, phone(5), ''), (25, phone(1), '')], 'Настройки уведомлений в светлой и тёмной темах')

doc.core_properties.title = 'Веб-приложение и мобильное приложение Fish & Greens'
doc.core_properties.subject = 'Редизайн веб-приложения, инструменты разработки и реализация мобильного приложения'
doc.core_properties.author = ''
doc.core_properties.keywords = ''
OUT.parent.mkdir(exist_ok=True)
from add_bibliography import add_bibliography
add_bibliography(doc)
doc.save(OUT)
sys.path.insert(0, 'C:/Users/Nikita/.codex/plugins/cache/openai-primary-runtime/documents/26.1207.11428/skills/documents/scripts')
from insert_note import insert_note
notes = [
    ('RN', 'Meta, «React Native», документация, дата обращения: 8 декабря 2026 г.', 'React Native', 'https://reactnative.dev/'),
    ('EXPO', 'Expo, «Introduction to development builds», документация, дата обращения: 8 декабря 2026 г.', 'Introduction to development builds', 'https://docs.expo.dev/develop/development-builds/introduction/'),
    ('FLUTTER', 'Flutter, «Flutter architectural overview», документация, дата обращения: 8 декабря 2026 г.', 'Flutter architectural overview', 'https://docs.flutter.dev/resources/architectural-overview'),
    ('KOTLIN', 'Google, «Kotlin and Android», Android Developers, дата обращения: 8 декабря 2026 г.', 'Kotlin and Android', 'https://developer.android.com/kotlin'),
    ('SWIFT', 'Apple, «SwiftUI», документация, дата обращения: 8 декабря 2026 г.', 'SwiftUI', 'https://developer.apple.com/documentation/swiftui'),
]
source = OUT
for i, (key, text, link_title, url) in enumerate(notes, 1):
    target = ROOT / 'work/report' / f'comparison-notes-{i}.docx'
    insert_note(str(source), str(target), 'footnote', f'[[FN_{key}]]', text, link_text=link_title, link_url=url)
    source = target
OUT.write_bytes(source.read_bytes())
from cite_bibliography import make_intext_citations
make_intext_citations(OUT)
print(OUT)
print('Figures:', len(doc.inline_shapes))

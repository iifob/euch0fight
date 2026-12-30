// تلوين كود بايثون وجافاسكربت + شرح الأخطاء بالعربي
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PY = /(#[^\n]*)|([rfbRFB]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|\b(\d[\d_]*\.?\d*)\b|\b(False|None|True|and|as|assert|async|await|break|case|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|match|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(print|input|len|range|int|str|float|bool|list|dict|set|tuple|type|sum|min|max|sorted|enumerate|zip|abs|round|open|super|isinstance|next|iter)(?=\()|(@\w+)/g;

const JS = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|\b(\d[\d_]*\.?\d*)\b|\b(async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|from|function|get|if|import|in|instanceof|let|new|null|of|return|set|static|super|switch|this|throw|true|try|typeof|undefined|var|while)\b|\b(console|document|Math|JSON|Object|Array|Number|String|Promise|Map|Set|Date|Error|fetch|prompt|setTimeout|setInterval|clearTimeout|clearInterval|requestAnimationFrame)\b|(#\w+)/g;
const RULES = { py: PY, js: JS };

function paint(code, lang = 'py') {
  let html = '', at = 0;
  for (const m of code.matchAll(RULES[lang])) {
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'd' : m[4] ? 'k' : 'b';
    html += esc(code.slice(at, m.index)) + `<span class="${cls}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return html + esc(code.slice(at));
}

// [النوع، وش يعني، كيف ينحل، مثال غلط، مثال صح]
const PY_ERRORS = [
  ['SyntaxError', 'فيه غلط في كتابة الكود نفسه، فما بدأ التنفيذ', 'راجع السطر واللي قبله: قوس ناقص، أو نقطتين بعد if و for و def، أو علامة تنصيص ما تقفلت', 'if x > 5\n    print(x)', 'if x > 5:\n    print(x)'],
  ['IndentationError', 'المسافات في بداية السطر مو مضبوطة', 'اللي داخل if أو for أو def لازم يكون قدامه 4 مسافات، وكل الأسطر اللي معه نفس المسافة', 'for i in range(3):\nprint(i)', 'for i in range(3):\n    print(i)'],
  ['NameError', 'استخدمت اسم ما يعرفه بايثون', 'تأكد إنك عرّفته قبل، وإن الإملاء نفسه بالحرف. والنص لازم يكون بين علامتي تنصيص', 'totl = 5\nprint(total)', 'total = 5\nprint(total)'],
  ['UnboundLocalError', 'استخدمت متغير داخل الدالة قبل ما تعطيه قيمة فيها', 'أعطه قيمة أول داخل الدالة، أو مرره لها كمعامل', 'n = 0\ndef up():\n    n += 1', 'def up(n):\n    return n + 1'],
  ['TypeError', 'العملية ما تناسب نوع القيمة، أو أعطيت الدالة عدد قيم غلط', 'غالباً تجمع نص مع رقم. حوّل النوع بـ int أو str، وراجع عدد معاملات الدالة', '"العمر " + 20', '"العمر " + str(20)'],
  ['ValueError', 'النوع صح بس القيمة نفسها ما تنفع', 'مثل تحويل حروف لرقم. افحص المدخل قبل، أو استخدم try و except', 'int("abc")', 'int("12")'],
  ['IndexError', 'طلبت مكان مو موجود في القائمة', 'العد يبدأ من 0، وآخر مكان هو len - 1', 'a = [1, 2]\na[2]', 'a = [1, 2]\na[1]'],
  ['KeyError', 'المفتاح مو موجود في القاموس', 'تأكد من اسمه، أو استخدم get وتعطيها قيمة احتياطية', 'd = {"a": 1}\nd["b"]', 'd = {"a": 1}\nd.get("b", 0)'],
  ['AttributeError', 'هالقيمة ما عندها الدالة أو الخاصية اللي طلبتها', 'راجع الإملاء. وإذا مكتوب NoneType فالمتغير طلع None، يعني فيه دالة ما رجعت شي', '"hi".append("x")', '"hi" + "x"'],
  ['ZeroDivisionError', 'قسمت على صفر', 'افحص الرقم بـ if قبل القسمة', '10 / 0', 'if n != 0:\n    print(10 / n)'],
  ['RecursionError', 'الدالة تنادي نفسها بدون ما توقف', 'أضف حالة توقف، وتأكد إن كل استدعاء يقرب منها', 'def f(n):\n    return f(n - 1)', 'def f(n):\n    if n == 0:\n        return 0\n    return f(n - 1)'],
  ['FileNotFoundError', 'الملف مو موجود في هالمكان', 'راجع اسم الملف والمجلد اللي تشغّل منه البرنامج', 'open("notes.tx")', 'open("notes.txt")'],
  ['ModuleNotFoundError', 'المكتبة مو مثبتة أو اسمها غلط', 'على جهازك ثبتها بـ python -m pip install. هنا في الموقع مكتبات بايثون الأساسية بس', 'import maths', 'import math'],
  ['AssertionError', 'شرط assert طلع خطأ', 'اطبع القيمة قبل الشرط وقارنها باللي توقعته', 'assert 1 + 1 == 3', 'assert 1 + 1 == 2']
];
const JS_ERRORS = [
  ['SyntaxError', 'فيه غلط في كتابة الكود نفسه، فما بدأ التنفيذ', 'راجع السطر واللي قبله: قوس `)` أو `}` ناقص، أو علامة تنصيص ما تقفلت، أو كلمة مكتوبة غلط', 'if (x > 5 {\n  console.log(x);\n}', 'if (x > 5) {\n  console.log(x);\n}'],
  ['ReferenceError', 'استخدمت اسم مو معرّف، أو قبل سطر تعريفه', 'تأكد من الإملاء بالحرف الكبير والصغير، وإن سطر let أو const قبله. والنص لازم بين علامتي تنصيص', 'let total = 5;\nconsole.log(totl);', 'let total = 5;\nconsole.log(total);'],
  ['TypeError', 'استخدمت القيمة بطريقة ما تنفع معها', 'إذا مكتوب undefined أو null فالمتغير اللي قبل النقطة فاضي. وإذا مكتوب is not a function فالاسم اللي ناديته مو دالة. وإذا constant variable فغيّر const إلى let', 'const user = undefined;\nuser.name;', 'const user = { name: "ريم" };\nuser.name;'],
  ['RangeError', 'رقم برا الحد المسموح، أو دالة تنادي نفسها بدون توقف', 'إذا مكتوب call stack فأضف حالة توقف للدالة. وإلا راجع الرقم اللي أعطيته', 'function f(n) {\n  return f(n - 1);\n}', 'function f(n) {\n  if (n === 0) return 0;\n  return f(n - 1);\n}'],
  ['Error', 'الكود رمى خطأ بنفسه بـ throw', 'اقرأ الرسالة تحت، وامسكه بـ try و catch إذا تبي البرنامج يكمل', 'throw new Error("ما ضبط");', 'try {\n  risky();\n} catch (e) {\n  console.log(e.message);\n}']
].map(e => e.map((x, i) => i === 2 ? x.replaceAll('`', '') : x));
const explain = (kinds, lang) => { const ERRORS = lang === 'js' ? JS_ERRORS : PY_ERRORS; for (const k of kinds) { const e = ERRORS.find(x => x[0] === k); if (e) return e; } return null; };

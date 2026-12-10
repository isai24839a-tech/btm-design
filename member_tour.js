/* "?" tour of the members page (member login only). Uses coach-tour.js and the page's own globals
   (currentCategory, selectedDate, selectDate). Admin keeps the text manual (admin-manual.html). */
function startMemberTour() {
  var future = currentCategory === 'future';
  var manualUrl = future ? 'member-manual-future.html' : 'member-manual-kids.html';
  var accent = '#ff6b35';  // page coral; a dark accent would vanish on the dimmed overlay
  var prevDate = selectedDate;

  function tabBtn(t) { return '#tabs [data-tab="' + t + '"]'; }
  function openTab(t) {
    return function () {
      var b = document.querySelector(tabBtn(t));
      if (b && !b.classList.contains('active')) b.click();
    };
  }
  // Show a day that has lessons (today or later), so the lesson card and buttons can be pointed at
  function showLessonDay() {
    openTab('schedule')();
    if (document.querySelector('#day-lessons .slot-card')) return;
    var now = new Date();
    var today = now.getFullYear() + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + String(now.getDate()).padStart(2, '0');
    var days = document.querySelectorAll('#calendar-grid .calendar-day.has-lessons, #calendar-grid .calendar-day.has-regular');
    var first = null, upcoming = null;
    for (var k = 0; k < days.length; k++) {
      var m = (days[k].getAttribute('onclick') || '').match(/'(\d{4}\/\d{2}\/\d{2})'/);
      if (!m) continue;
      if (!first) first = m[1];
      if (m[1] >= today) { upcoming = m[1]; break; }
    }
    var d = upcoming || first;
    if (d) selectDate(d);
  }
  function inLessons(test) {
    return function () {
      var bs = document.querySelectorAll('#day-lessons button');
      for (var k = 0; k < bs.length; k++) if (test(bs[k])) return bs[k];
      return null;
    };
  }
  var bookBtn = inLessons(function (b) { return b.classList.contains('slot-book-btn') && /予約する|登録スタジオ生/.test(b.textContent); });
  var cancelBtn = inLessons(function (b) { return /memberCancelBooking/.test(b.getAttribute('onclick') || ''); });
  var waitBtn = inLessons(function (b) { return /openWaitlistModal/.test(b.getAttribute('onclick') || ''); });
  var absBtn = inLessons(function (b) { return /openAbsenceModal/.test(b.getAttribute('onclick') || ''); });
  // Top part of the first lesson card (time/place/seats) — the whole card can be very tall with 20 names
  function firstCard() {
    return document.querySelector('#day-lessons .slot-card .slot-card-info') || document.querySelector('#day-lessons .slot-card');
  }

  var steps = [
    { title: (future ? 'FUTURE' : 'KIDS') + ' 会員ページへようこそ 👋',
      text: 'レッスンの<b>予定の確認・予約</b>と、スタジオからの<b>お知らせ</b>がこのページで見られます。<br>「つぎへ」で、ボタンの場所と使い方をひとつずつ案内します。' },
    { sel: '#navbar-switch-cat', title: 'クラスの切りかえ',
      text: 'いま見ているクラスです。<b>「切替」</b>を押すと、KIDS と FUTURE を切りかえられます。' },
    { sel: '#tabs', before: openTab('schedule'), title: '2つのタブ',
      text: '<b>スケジュール</b>＝レッスンの予定と予約<br><b>お知らせ</b>＝スタジオからの連絡' },
    { sel: '#calendar-container', title: 'カレンダー',
      text: future
        ? '<b>色のついた日</b>がレッスンのある日です（色＝チームの色。下に色の意味があります）。<br><b>グレーで「休」</b>の日はお休み。「満」は満員、「空き」「残N」はまだ入れます。<br>左右の矢印で月を切りかえます。'
        : '<b>色のついた日</b>がレッスンのある日です。<br><b>グレーで「休」</b>の日はお休み、「満」は満員です。<br>左右の矢印で月を切りかえます。' },
    { sel: firstCard, before: showLessonDay, title: '日にちを押すとレッスンが出ます',
      text: 'カレンダーの日にちを押すと、その日の<b>時間・場所・残りの枠</b>が下に出ます。<br>（いまは見本として、近いレッスンの日をひらいています）' },
    { sel: bookBtn, title: '予約する',
      text: '<b>「予約する」</b>を押す → ' + (future ? '<b>ニックネーム</b>' : '<b>お名前</b>') + 'とメールアドレスを入れて<b>「予約する」</b>。<br>「予約が完了しました」と出たらOK。確認メールも届きます。<br>2回目からは前回の入力が自動で入ります。' +
        (future ? '<br>満員の定期レッスンでも、登録スタジオの生徒は<b>「登録スタジオ生の方はこちら」</b>から予約できます。' : '') }
  ];

  if (future) {
    steps.push(
      { sel: function () { return cancelBtn() || firstCard(); }, title: '予約のキャンセル',
        text: '予約した日をひらくと、予約者の中の<b>自分の名前の横に「キャンセル」</b>が出ます。押して「OK」でキャンセルできます。<br>※予約したときと<b>同じスマホ</b>でだけ出ます。出ないときはLINEで先生へ。' },
      { sel: function () { return waitBtn() || firstCard(); }, title: '満員のときは「キャンセル待ち」',
        text: '満員のレッスンには<b>「🔔 キャンセル待ち登録」</b>が出ます。登録すると、空きが出たときに<b>メールでお知らせ</b>が届きます。<br>自動では予約されないので、メールが来たら早めに予約してください。' },
      { sel: function () { return absBtn() || firstCard(); }, title: 'お休みするときは「欠席連絡」',
        text: '<b>「🙋 欠席連絡」</b>を押してニックネームを入れると、先生にお休みが伝わります。<br>予約していた場合は、予約が自動で取り消されて欠席に変わります。' }
    );
  } else {
    steps.push(
      { sel: firstCard, title: '予約のキャンセル・お休み',
        text: 'キャンセルやお休みは、<b>LINEで先生に直接</b>ご連絡ください。<br>レッスンの前日までに連絡してもらえると助かります。' }
    );
  }

  steps.push(
    { sel: '#panel-announcements .announcements-container', before: openTab('announcements'), title: 'お知らせ',
      text: 'スタジオからの連絡です。<b>📌がついたもの</b>は大事なお知らせで、いちばん上に出ます。<br>写真は押すと大きく見られます。<b>「更新」</b>で最新にできます。' },
    { sel: '#help-btn', before: openTab('schedule'), title: 'こまったら「? ヘルプ」',
      text: 'この案内は、右下の<b>「? ヘルプ」</b>でいつでも見直せます。<br>文章でくわしく読みたいときは、下の「マニュアル」から。' }
  );

  CoachTour.start({
    accent: accent, accent2: '#ff8a65',
    manualUrl: manualUrl, manualLabel: '文章のくわしいマニュアルを開く',
    onClose: function () {
      openTab('schedule')();
      if (prevDate !== selectedDate) {
        if (prevDate) selectDate(prevDate);
        else { selectedDate = null; document.getElementById('day-lessons').innerHTML = ''; renderCalendar(); }
      }
      window.scrollTo(0, 0);
    },
    steps: steps
  });
}

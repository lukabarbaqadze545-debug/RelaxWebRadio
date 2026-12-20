const relaxMoods: readonly (readonly [string, string, RelaxTrackId])[] = [
  ['დასვენება', 'relax', 'waves'], ['კონცენტრაცია', 'studio', 'drift'], ['მშვიდი საღამო', 'vine', 'horizon'],
  ['ღამის მუსიკა', 'tbilisi', 'horizon'], ['მოგზაურობა', 'passage', 'drift'], ['დილის განწყობა', 'hereti', 'waves']
]
function relaxHome() {
  return publicHeader('relax') + '<main id="main" class="relax-home"><section class="shell relax-hero" aria-labelledby="relax-title">' +
    '<div class="relax-hero-art">' + relaxArtwork(true) + '</div><div class="relax-hero-copy">' +
    '<p class="eyebrow">Relax Web Radio · ონლაინ რადიო</p><h1 id="relax-title">მუსიკა მშვიდი წუთებისთვის</h1>' +
    '<p>მოუსმინე ატმოსფერული აუდიოს სადემონსტრაციო ფრაგმენტებს.</p>' +
    '<div class="relax-hero-track"><span class="relax-playing-title" data-relax-title></span><span data-relax-status role="status"></span></div>' +
    relaxMeter() + relaxControls() +
    '<button type="button" class="text-link relax-expand-link" data-relax-expand>' + icon('expand', 16) + ' პლეერის გახსნა</button></div></section>' +
    '<section class="shell relax-moods" id="moods"><div class="section-title"><h2>განწყობის მიხედვით</h2><span class="section-note">დემო პლეილისტები · ერთი ჩანაწერის ფრაგმენტები</span></div>' +
    '<div class="relax-mood-grid">' + relaxMoods.map(([name, artwork, track]) =>
      '<button type="button" class="relax-mood" data-relax-track="' + track + '"><img src="' + image(artwork) +
      '" alt="" width="260" height="142" loading="lazy" decoding="async"><span>' + name + icon('play', 18) + '</span></button>').join('') +
    '</div></section><div class="shell relax-library" data-relax-library>' + relaxLibrary() + '</div>' +
    '<section class="shell content-section" id="news"><div class="section-title"><h2>მუსიკის აღმოჩენა</h2></div>' +
    discovery('relax') + '</section><section class="shell engagement-section" id="engagement">' + engagementSection('relax') +
    '</section>' + broadcasting('relax') +
    '<section class="shell relax-commercial"><div><span class="eyebrow">ციფრული რეკლამა · დემო</span><h2>რეკლამა Relax Web Radio-ზე</h2></div>' +
    '<a class="button button-outline" href="#relax/advertise">სარეკლამო შეთავაზება ' + icon('arrows', 16) + '</a></section></main>' +
    bottom('relax') + relaxDock()
}

function relaxArticleExtras(article: Article) {
  const minutes = Math.max(1, Math.ceil(article.body.trim().split(/\s+/).length / 180))
  return '<div class="relax-article-info"><span>' + minutes + ' წთ საკითხავი</span>' +
    '<button class="text-link" type="button" data-relax-share>ბმულის კოპირება</button></div>'
}
function relaxRelated(article: Article) {
  const related = articlesFor('relax').filter(card => card.id !== article.id)
    .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category)).slice(0, 3)
  return related.length ? '<section class="relax-related"><div class="section-title"><h2>მსგავსი მასალები</h2></div><div class="story-grid">' +
    related.map(storyCard).join('') + '</div></section>' : ''
}
async function shareRelaxArticle() {
  const url = location.href
  try {
    await navigator.clipboard.writeText(url)
    showNotice('სტატიის ბმული დაკოპირდა.')
  } catch {
    openModal('<div class="modal-head">' + modalClose() + '<h2 id="modal-title">სტატიის ბმული</h2>' +
      '<label for="relax-article-url">დააკოპირე ბმული</label><input id="relax-article-url" readonly value="' +
      escapeHtml(url) + '"></div>')
    modal.querySelector<HTMLInputElement>('#relax-article-url')?.select()
  }
}

const relaxQuizzes = {
  knowledge: {
    title: 'რამდენად კარგად იცნობ მუსიკის სამყაროს?',
    questions: [
      ['რას აღნიშნავს BPM?', ['დარტყმების რაოდენობას წუთში', 'სიმღერის ხანგრძლივობას', 'ბგერის სიმაღლეს'], 0, 'BPM ტემპის საზომია და წუთში დარტყმების რაოდენობას გამოხატავს.'],
      ['რომელ საკრავში წარმოქმნის ხმას ჩაქუჩის სიმზე დარტყმა?', ['კლარნეტში', 'ფორტეპიანოში', 'საყვირში'], 1, 'ფორტეპიანოს კლავიში ჩაქუჩს ამოძრავებს, ჩაქუჩი კი სიმს ურტყამს.'],
      ['რომელმა შემსრულებელმა გამოუშვა Ambient 1: Music for Airports?', ['მაილს დევისმა', 'ნინა სიმონმა', 'ბრაიან ინომ'], 2, 'ეს ალბომი ბრაიან ინომ 1978 წელს გამოუშვა.']
    ]
  },
  genre: {
    title: 'რომელი მუსიკალური ჟანრი შეგეფერება?',
    questions: [
      ['რის მოსმენა გირჩევნია საღამოს?', ['რბილი და გაწელილი ხმების', 'ცოცხალი იმპროვიზაციის', 'მშვიდი ელექტრონული რიტმის']],
      ['რას ამჩნევ პირველად?', ['ხმოვან სივრცეს', 'ინსტრუმენტების დიალოგს', 'რიტმის ცვლილებას']],
      ['როგორი სელექცია გინდა დასვენებისთვის?', ['სივრცული და ნელი', 'თბილი და აკუსტიკური', 'თანაბარი ტემპით']]
    ]
  }
} as const
type RelaxQuiz = keyof typeof relaxQuizzes
const relaxGenres = [
  ['ემბიენტი', 'შენს პასუხებში სივრცული ტემბრი და ნელი განვითარება ჭარბობს. სცადე ატმოსფერული მუსიკა.'],
  ['ჯაზი', 'შენს პასუხებში ინსტრუმენტების დიალოგი და იმპროვიზაცია ჭარბობს. სცადე რბილი ჯაზი.'],
  ['დაუნტემპო', 'შენს პასუხებში თანაბარი ელექტრონული რიტმი ჭარბობს. სცადე დაუნტემპო.']
] as const
function relaxQuizCards() {
  return '<div class="relax-quiz-cards">' + Object.entries(relaxQuizzes).map(([id, quiz]) => '<article class="interaction-card">' +
    '<span class="eyebrow">ქვიზი · ' + quiz.questions.length + ' კითხვა</span><h3>' + quiz.title + '</h3>' +
    '<button class="button button-outline" type="button" data-relax-quiz="' + id + '">დაწყება ' + icon('arrows', 15) + '</button></article>').join('') + '</div>'
}
function openRelaxQuiz(id: RelaxQuiz) {
  const quiz = relaxQuizzes[id]
  openModal('<div class="modal-head">' + modalClose() + '<h2 id="modal-title" tabindex="-1">' + quiz.title + '</h2></div>' +
    '<form id="relax-quiz" class="relax-quiz-form" data-quiz="' + id + '">' + quiz.questions.map(([question, choices], i) =>
      '<fieldset><legend>' + question + '</legend>' + choices.map((choice, j) =>
        '<label><input type="radio" name="answer-' + i + '" value="' + j + '" required> ' + choice + '</label>').join('') +
      '</fieldset>').join('') + '<button class="button primary" type="submit">შედეგის ნახვა</button></form>')
  modal.querySelector<HTMLElement>('#modal-title')?.focus()
}
function scoreRelaxQuiz(form: HTMLFormElement) {
  const id = form.dataset.quiz as RelaxQuiz
  const data = new FormData(form)
  const answers = relaxQuizzes[id].questions.map((_, i) => data.get('answer-' + i))
  if (!answers.every(answer => typeof answer === 'string' && /^[0-2]$/.test(answer))) return
  let title: string
  let feedback: string
  if (id === 'knowledge') {
    const questions = relaxQuizzes.knowledge.questions
    title = questions.filter(([, , correct], i) => correct === Number(answers[i])).length + ' / ' + questions.length + ' სწორი პასუხი'
    feedback = '<ol>' + questions.map(([, choices, correct, reason], i) => '<li><strong>' +
      (correct === Number(answers[i]) ? 'სწორია' : 'სწორი პასუხი') + ' · ' + choices[correct] +
      '</strong><p>' + reason + '</p></li>').join('') + '</ol>'
  } else {
    const scores = relaxGenres.map((_, i) => answers.filter(answer => Number(answer) === i).length)
    const winners = relaxGenres.filter((_, i) => scores[i] === Math.max(...scores))
    title = winners.map(([genre]) => genre).join(' · ')
    feedback = '<ul>' + relaxGenres.map(([genre], i) => '<li>' + genre + ' · ' + scores[i] + ' ქულა</li>').join('') + '</ul>' +
      (winners.length === 1 ? '<p>' + winners[0][1] + '</p>' : '<p>ამ ჟანრებმა თანაბარი ქულები მიიღეს. სცადე თითოეული და შეარჩიე შენი განწყობის მიხედვით.</p>')
  }
  recordActivity('relax', activity => { activity.quiz ??= 0 })
  openModal('<div class="modal-head">' + modalClose() + '<p>' + relaxQuizzes[id].title + '</p><h2 id="modal-title" tabindex="-1">' +
    title + '</h2></div><div class="relax-quiz-form">' + feedback + '<button type="button" class="button button-outline" data-relax-quiz="' +
    id + '">თავიდან ცდა</button></div>')
  modal.querySelector<HTMLElement>('#modal-title')?.focus()
}

const relaxAdFormats = {
  audio: ['ციფრული აუდიორგოლი', 'მოკლე აუდიორგოლი ვებრადიოს პროგრამაში.'],
  banner: ['ვებბანერი', 'ვიზუალური განთავსება საიტის სარედაქციო გვერდზე.'],
  playlist: ['პლეილისტის სპონსორობა', 'ბრენდის მოხსენიება თემატურ სელექციაში.'],
  programme: ['გადაცემის სპონსორობა', 'პარტნიორის მოხსენიება ონლაინ გადაცემის დასაწყისში ან ბოლოს.'],
  partnership: ['ბრენდთან თანამშრომლობა', 'თემატური სელექციის ან მუსიკალური მასალის ერთობლივი კონცეფცია.'],
  network: ['ჰერეთის ქსელის პაკეტი', 'რამდენიმე სადგურის ციფრული განთავსების დაგეგმვა ცალკე შეთანხმებით.']
} as const
const relaxAdPlacements = ['აუდიორგოლი და ვებბანერი', relaxAdFormats.audio[0], relaxAdFormats.banner[0]] as const
const relaxAdAudiences = ['ონლაინ მსმენელები', 'მუსიკალური კონტენტის მკითხველები', 'სადგურის საიტის ვიზიტორები'] as const

function relaxAdPreview(format: keyof typeof relaxAdFormats) {
  const [label, info] = relaxAdFormats[format]
  const artwork = format === 'banner' ? 'relax' : 'vinyl'
  return '<div class="ad-preview relax-ad-preview"><div><span class="section-note">განთავსების სადემონსტრაციო მაგალითი</span>' +
    '<strong>' + label + '</strong><span>' + info + '</span></div>' +
    (format === 'audio' ? waveform() : '<img src="' + image(artwork) + '" alt="">') + '</div>'
}
function relaxAdOffer() {
  return publicHeader('relax') + '<main id="main"><section class="shell offer-page relax-offer">' +
    '<div class="offer-intro"><div>' + demoTag() + '<h1>რეკლამა Relax Web Radio-ზე</h1>' +
    '<p>დაგეგმე ციფრული კამპანია ვებრადიოს მსმენელებისა და საიტის ვიზიტორებისთვის. კალკულატორი გაჩვენებს ილუსტრაციულ ღირებულებას.</p></div>' +
    '<button class="button primary" type="button" data-ad>კამპანიის აწყობა ' + icon('arrows', 16) + '</button></div>' +
    '<section aria-labelledby="relax-format-title"><div class="section-title"><h2 id="relax-format-title">ციფრული განთავსების ფორმატები</h2></div>' +
    '<div class="format-grid">' + Object.entries(relaxAdFormats).map(([id, [label, info]], index) =>
      '<button class="format-option" type="button" data-relax-format="' + id + '" aria-pressed="' + (index === 0) + '">' +
      '<b>' + label + '</b><span>' + info + '</span></button>').join('') + '</div><div id="relax-format-preview" aria-live="polite">' +
    relaxAdPreview('audio') + '</div><p class="dash-note">კალკულატორი იყენებს ციფრული პაკეტის სატესტო ტარიფს. სპონსორობისა და ქსელის პაკეტები ცალკე შეთავაზებას საჭიროებს.</p></section>' +
    '<a class="text-link" href="' + deployment.managerUrl + '">Hereti Ads Manager ' + icon('diagonal', 15) +
    '</a></section></main>' + bottom('relax') + relaxDock()
}

function relaxCampaignSummary(current: Brief, form: HTMLFormElement) {
  const data = new FormData(form)
  const audience = escapeHtml(String(data.get('audience') ?? ''))
  const placement = escapeHtml(String(data.get('placement') ?? ''))
  return '<dl class="relax-campaign-summary"><div><dt>მიზანი</dt><dd>' + current.goal + '</dd></div>' +
    '<div><dt>სამიზნე აუდიტორია</dt><dd>' + audience + ' · ' + current.region + '</dd></div>' +
    '<div><dt>პერიოდი და ბიუჯეტი</dt><dd>' + current.days + ' დღე · ' + money(current.budget) + '</dd></div>' +
    '<div><dt>სასურველი ციფრული განთავსება</dt><dd>' + placement + '</dd></div></dl>'
}

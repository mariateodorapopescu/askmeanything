/**
 * Toate textele editabile ale paginilor, cu valorile implicite.
 *
 * Fiecare text are o cheie (ex. „about.intro.heading” = pagina Despre, secțiunea intro,
 * titlul). Ce schimbi din cont sau direct pe pagină se salvează pe server sub aceeași
 * cheie și înlocuiește valoarea de aici. „Revino la implicit” șterge schimbarea și
 * textul de aici apare din nou.
 *
 * Ca să faci un text nou editabil: îl adaugi aici, îl citești în pagină cu content.t('cheia')
 * și pui pe secțiune appEditSection="prefixul" (sau data-field pe element).
 */
export interface ContentField {
  key: string;
  label: string;
  value: string;
  long?: boolean; // paragraf (căsuță mare în editor)
}

export interface ContentPage {
  id: string;
  name: string;
  path: string;
  fields: ContentField[];
}

const f = (key: string, label: string, value: string, long = false): ContentField => ({ key, label, value, long });

export const CONTENT_PAGES: ContentPage[] = [
  {
    id: 'home',
    name: 'Acasă',
    path: '/',
    fields: [
      f('home.hero.title', 'Titlul mare (hero)', 'Ask me anything'),
      f('home.latest.eyebrow', 'Articole noi: textul mic', 'Ask me anything'),
      f('home.latest.heading', 'Articole noi: titlul', 'Articole noi'),
      f('home.welcome.eyebrow', 'Bun venit: textul mic', 'Bun venit'),
      f('home.welcome.heading', 'Bun venit: titlul', 'The quick fox jumped out of the box'),
      f('home.welcome.text', 'Bun venit: textul', 'Studentă la master la Poli, curioasă de psihologie, baze de date, inteligență artificială și web. Aici răspund la întrebările voastre și las note din laboratoarele pe care le predau.', true),
      f('home.welcome.cta', 'Bun venit: butonul', 'Mai mult'),
      f('home.banner.eyebrow', 'Banner School: textul mic', 'School'),
      f('home.banner.heading', 'Banner School: titlul', 'Rezumate de laborator'),
      f('home.banner.text', 'Banner School: textul', 'Notițele din laboratoarele pe care le predau, pe materii, ca să le ai la îndemână înainte de colocviu.', true),
      f('home.banner.cta', 'Banner School: butonul', 'Vezi laboratoarele'),
      f('home.video.heading', 'Video: titlul', 'Uite ce mai fac în timpul liber!'),
      f('home.video.text', 'Video: textul', 'Proiecte, design și cod: o parte din ele sunt în portofoliu.', true),
      f('home.video.cta', 'Video: butonul', 'Vezi galeria'),
    ],
  },
  {
    id: 'about',
    name: 'Despre',
    path: '/despre',
    fields: [
      f('about.banner.kicker', 'Banner: textul mic', 'Ask Me Anything'),
      f('about.banner.heading', 'Banner: titlul', 'Cine sunt eu?'),
      f('about.intro.heading', 'Prezentare: titlul', 'Omul din spatele blogului'),
      f('about.intro.text', 'Prezentare: textul', 'Sunt o tânără creativă și ambițioasă, studentă la master la Poli, cu abilități interpersonale puternice. În timpul liber, îmi place să învăț despre psihologie, relațiile interumane, dar și despre baze de date, inteligență artificială și machine learning, dezvoltare software și web.', true),
      f('about.columns.lead', 'Două coloane: textul mare', 'Ask Me Anything e locul unde răspund la întrebările voastre, povestesc ce mi se întâmplă și las notițe din laboratoarele pe care le predau.', true),
      f('about.columns.body', 'Două coloane: textul lung', 'Totul a pornit de la întrebările pe care le primeam pe Tell: unele amuzante, altele atât de serioase încât un răspuns de două rânduri nu le făcea dreptate. Așa că le-am adunat aici și le răspund pe îndelete, cu ce am citit, cu ce am trăit și, uneori, cu ce am greșit. Pe lângă asta, sunt studentă la master la Poli și predau laboratoare, așa că în School găsești rezumatele și cheat sheet-urile pe care le fac pentru studenții mei. Scriu fără grabă și revin des la ce am scris: mă schimb și eu, iar odată cu mine și răspunsurile.', true),
      f('about.video.heading', 'Video: titlul', 'Scris pentru tine'),
      f('about.video.cta', 'Video: butonul', 'CITEȘTE BLOGUL'),
      f('about.team.heading', 'Ce găsești aici: titlul', 'Ce găsești aici'),
      f('about.team.items.1.title', 'Coloana 1: titlul', 'Întrebări și răspunsuri'),
      f('about.team.items.1.text', 'Coloana 1: textul', 'Relații, oameni, alegeri grele. Întrebările voastre, anonime, și răspunsurile mele, sincere și pe îndelete.', true),
      f('about.team.items.2.title', 'Coloana 2: titlul', 'Povești și gânduri'),
      f('about.team.items.2.text', 'Coloana 2: textul', 'Story time, citate și articole mai lungi despre ce am învățat, din cărți, din studii sau pe pielea mea.', true),
      f('about.team.items.3.title', 'Coloana 3: titlul', 'School'),
      f('about.team.items.3.text', 'Coloana 3: textul', 'Rezumate și cheat sheet-uri din laboratoarele pe care le predau, pe materii, gata de recapitulat înainte de colocviu.', true),
      f('about.explore.heading', 'Articole: titlul', 'Explorează blogul'),
    ],
  },
  {
    id: 'collaborations',
    name: 'Colaborări',
    path: '/colaborari',
    fields: [
      f('collab.intro.heading', 'Titlul paginii', 'Colaborări'),
      f('collab.intro.text', 'Introducerea', 'Pe lângă articole, poți lucra cu mine în câteva feluri. Textul acesta e temporar: aici scrii, pe scurt, ce oferi și pentru cine.', true),
      f('collab.offer1.heading', 'Oferta 1: titlul', 'Ateliere'),
      f('collab.offer1.text', 'Oferta 1: textul', 'Aici descrii pe scurt primul lucru pe care îl oferi: ce face, pentru cine e și cât durează. Textul este temporar.', true),
      f('collab.offer2.heading', 'Oferta 2: titlul', 'Consultanță'),
      f('collab.offer2.text', 'Oferta 2: textul', 'Al doilea serviciu, în două-trei fraze. Spune ce primește omul la final și cum arată o întâlnire.', true),
      f('collab.offer3.heading', 'Oferta 3: titlul', 'Colaborări'),
      f('collab.offer3.text', 'Oferta 3: textul', 'Al treilea, de exemplu colaborări cu branduri: ce fel de proiecte accepți și cum te pot contacta.', true),
      f('collab.offers.cta', 'Ofertele: butonul', 'SCRIE-MI'),
      f('collab.steps.heading', 'Pași: titlul', 'Cum funcționează'),
      f('collab.steps.items.1.title', 'Pasul 1: titlul', 'Pasul unu'),
      f('collab.steps.items.1.text', 'Pasul 1: textul', 'Îmi scrii un mesaj pe pagina de contact și îmi spui ce te interesează.', true),
      f('collab.steps.items.2.title', 'Pasul 2: titlul', 'Pasul doi'),
      f('collab.steps.items.2.text', 'Pasul 2: textul', 'Stabilim împreună detaliile: data, durata și ce vrei să obții.', true),
      f('collab.steps.items.3.title', 'Pasul 3: titlul', 'Pasul trei'),
      f('collab.steps.items.3.text', 'Pasul 3: textul', 'Ne vedem, lucrăm împreună și primești un rezumat cu tot ce am discutat.', true),
      f('collab.about.heading', 'Despre mine: titlul', 'Omul din spatele blogului'),
      f('collab.about.text', 'Despre mine: textul', 'Câteva rânduri despre tine: ce te-a adus aici și de ce îți place să-i ajuți pe alții. Textul este temporar.', true),
      f('collab.about.cta', 'Despre mine: butonul', 'CITEȘTE MAI MULT'),
    ],
  },
  {
    id: 'faq',
    name: 'FAQ',
    path: '/intrebari',
    fields: [
      f('faq.blog.heading', 'Grupul 1: titlul', 'Întrebări despre blog'),
      f('faq.blog.items.1.q', 'Întrebarea 1', 'Cât de des apar articole noi?'),
      f('faq.blog.items.1.a', 'Răspunsul 1', 'Aici scrii ritmul tău, de exemplu un articol nou în fiecare săptămână.', true),
      f('faq.blog.items.2.q', 'Întrebarea 2', 'Pot folosi materialele de pe blog?'),
      f('faq.blog.items.2.a', 'Răspunsul 2', 'Spune ce permiți: de exemplu, poți distribui articolele cu link către ele.', true),
      f('faq.blog.items.3.q', 'Întrebarea 3', 'Cum mă abonez la newsletter?'),
      f('faq.blog.items.3.a', 'Răspunsul 3', 'Scrii adresa de email în câmpul din josul paginii și confirmi din emailul primit. Primești un email doar când apare un articol nou.', true),
      f('faq.blog.items.4.q', 'Întrebarea 4', 'Pot propune un subiect?'),
      f('faq.blog.items.4.a', 'Răspunsul 4', 'Da, îmi poți scrie pe pagina de contact. Citesc toate mesajele.', true),
      f('faq.blog.items.5.q', 'Întrebarea 5', 'Unde găsesc rezumatele de laborator?'),
      f('faq.blog.items.5.a', 'Răspunsul 5', 'În meniu, la Articole → School, sunt grupate pe materii.', true),
      f('faq.blog.items.6.q', 'Întrebarea 6', 'Pot comenta la articole?'),
      f('faq.blog.items.6.a', 'Răspunsul 6', 'Deocamdată nu, dar îmi poți scrie oricând pe pagina de contact.', true),
      f('faq.collab.heading', 'Grupul 2: titlul', 'Întrebări despre colaborări'),
      f('faq.collab.items.1.q', 'Întrebarea 1', 'Ce fel de colaborări accepți?'),
      f('faq.collab.items.1.a', 'Răspunsul 1', 'Descrie pe scurt proiectele care ți se potrivesc. Textul este temporar.', true),
      f('faq.collab.items.2.q', 'Întrebarea 2', 'Cât durează un atelier?'),
      f('faq.collab.items.2.a', 'Răspunsul 2', 'De exemplu: două ore, cu toate materialele incluse.', true),
      f('faq.collab.items.3.q', 'Întrebarea 3', 'Cum te contactez pentru o colaborare?'),
      f('faq.collab.items.3.a', 'Răspunsul 3', 'Prin pagina de contact. Spune-mi pe scurt ce ai în minte și când.', true),
      f('faq.collab.items.4.q', 'Întrebarea 4', 'Lucrezi și online?'),
      f('faq.collab.items.4.a', 'Răspunsul 4', 'Aici spui dacă oferi consultanță online și cum se desfășoară.', true),
    ],
  },
  {
    id: 'contact',
    name: 'Contact',
    path: '/contact',
    fields: [
      f('contact.banner.kicker', 'Banner: textul mic', 'scrie-mi'),
      f('contact.banner.heading', 'Banner: titlul', 'Contact'),
      f('contact.intro.heading', 'Formular: titlul', 'Completează formularul'),
      f('contact.intro.text', 'Formular: textul', 'Ai o întrebare sau o idee de articol? Lasă un mesaj și îți răspund în câteva zile.', true),
    ],
  },
  {
    id: 'gallery',
    name: 'Galerie',
    path: '/galerie',
    fields: [
      f('gallery.intro.heading', 'Titlul paginii', 'Galerie'),
      f('gallery.intro.text', 'Introducerea', 'Proiecte, design și lucruri pe care le fac în timpul liber.', true),
      f('gallery.grid.heading', 'Galeria: titlul', 'Din timpul liber'),
    ],
  },
  {
    id: 'common',
    name: 'Pe toate paginile',
    path: '/',
    fields: [
      f('newsletter.heading', 'Newsletter: titlul', 'Primește articolele noi pe email'),
      f('newsletter.text', 'Newsletter: textul', 'Câte un email doar când apare un articol nou. Te poți dezabona oricând, dintr-un click.', true),
      f('footer.about', 'Footer: „Cine sunt eu?”', 'Sunt o tânără creativă și ambițioasă, studentă la master la Poli, cu abilități interpersonale puternice. În timpul liber, îmi place să învăț despre psihologie, relațiile interumane, dar și despre baze de date, inteligență artificială și machine learning, dezvoltare software și web.', true),
    ],
  },
];

/** Toate valorile implicite, după cheie. */
export const CONTENT_DEFAULTS: Record<string, string> = Object.fromEntries(
  CONTENT_PAGES.flatMap((p) => p.fields.map((field) => [field.key, field.value])),
);

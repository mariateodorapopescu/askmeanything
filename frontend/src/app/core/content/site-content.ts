import { CATEGORIES } from '../categories';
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
  image?: boolean; // adresa unei poze (în editor: previzualizare + „Schimbă poza”)
}

export interface ContentPage {
  id: string;
  name: string;
  path: string;
  fields: ContentField[];
}

const f = (key: string, label: string, value: string, long = false): ContentField => ({ key, label, value, long });
/** O poză editabilă: valoarea e adresa ei (ex. /images/about.svg sau /uploads/.../poza.webp). */
const img = (key: string, label: string, value: string): ContentField => ({ key, label, value, image: true });
const homeCards = CATEGORIES.filter((c) => ['qa', 'blog', 'school'].includes(c.slug));

export const CONTENT_PAGES: ContentPage[] = [
  {
    id: 'home',
    name: 'Acasă',
    path: '/',
    fields: [
      f('home.hero.title', 'Titlul mare (hero)', 'Ask me anything'),
      img('home.hero.image', 'Hero: poza din mijloc (arcada)', '/images/post-2.svg'),
      img('home.hero.side1', 'Hero: poza din stânga', '/images/post-5.svg'),
      f('home.hero.link1', 'Hero: linkul din stânga', 'Citește acum'),
      img('home.hero.side2', 'Hero: poza din dreapta', '/images/post-7.svg'),
      f('home.hero.link2', 'Hero: linkul din dreapta', 'Citește acum'),
      f('home.marquee.items', 'Banda care curge (câte un text pe rând)', 'Articole noi', true),
      f('home.latest.eyebrow', 'Articole noi: textul mic', 'Ask me anything'),
      f('home.latest.heading', 'Articole noi: titlul', 'Articole noi'),
      f('home.latest.all', 'Articole noi: butonul de jos', 'Toate articolele'),
      f('home.welcome.eyebrow', 'Bun venit: textul mic', 'Bun venit'),
      f('home.welcome.heading', 'Bun venit: titlul', 'The quick fox jumped out of the box'),
      f('home.welcome.text', 'Bun venit: textul', 'Studentă la master la Poli, curioasă de psihologie, baze de date, inteligență artificială și web. Aici răspund la întrebările voastre și las note din laboratoarele pe care le predau.', true),
      f('home.welcome.cta', 'Bun venit: butonul', 'Mai mult'),
      img('home.welcome.image', 'Bun venit: poza', '/images/about.svg'),
      ...homeCards.flatMap((c, i) => [
        f(`home.cards.items.${i + 1}.title`, `Cardul ${i + 1}: titlul`, c.name),
        f(`home.cards.items.${i + 1}.text`, `Cardul ${i + 1}: textul`, c.description, true),
        img(`home.cards.items.${i + 1}.image`, `Cardul ${i + 1}: poza`, c.image),
      ]),
      f('home.cards.cta', 'Carduri: textul linkului', 'Vezi articolele'),
      f('home.banner.eyebrow', 'Banner Facultate: textul mic', 'Facultate'),
      f('home.banner.heading', 'Banner Facultate: titlul', 'Rezumate de laborator'),
      f('home.banner.text', 'Banner Facultate: textul', 'Notițele din laboratoarele pe care le predau, pe materii, ca să le ai la îndemână înainte de colocviu.', true),
      f('home.banner.cta', 'Banner Facultate: butonul', 'Vezi laboratoarele'),
      img('home.banner.image', 'Banner Facultate: poza de fundal', '/images/banner.svg'),
      f('home.reviews.heading', 'Păreri: titlul', 'Cititorii spun'),
      f('home.reviews.items.1.quote', 'Părerea 1', 'Rezumatele de laborator de la USO m-au ajutat să înțeleg mult mai bine materia.', true),
      f('home.reviews.items.1.name', 'Părerea 1: cine', 'Cititoare 1'),
      img('home.reviews.items.1.image', 'Părerea 1: poza', '/images/reader-1.svg'),
      f('home.reviews.items.2.quote', 'Părerea 2', 'Răspunsurile sunt sincere și explicate pe înțelesul tuturor.', true),
      f('home.reviews.items.2.name', 'Părerea 2: cine', 'Cititoare 2'),
      img('home.reviews.items.2.image', 'Părerea 2: poza', '/images/reader-2.svg'),
      f('home.reviews.items.3.quote', 'Părerea 3', 'Îmi place mult designul și felul în care e organizat blogul.', true),
      f('home.reviews.items.3.name', 'Părerea 3: cine', 'Cititor 3'),
      img('home.reviews.items.3.image', 'Părerea 3: poza', '/images/reader-3.svg'),
      f('home.video.heading', 'Video: titlul', 'Uite ce mai fac în timpul liber!'),
      f('home.video.text', 'Video: textul', 'Proiecte, design și cod: o parte din ele sunt în portofoliu.', true),
      f('home.video.cta', 'Video: butonul', 'Vezi galeria'),
      img('home.video.image', 'Video: poza', '/images/video-poster.svg'),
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
      f('about.columns.body', 'Două coloane: textul lung', 'Totul a pornit de la întrebările pe care le primeam pe Tell: unele amuzante, altele atât de serioase încât un răspuns de două rânduri nu le făcea dreptate. Așa că le-am adunat aici și le răspund pe îndelete, cu ce am citit, cu ce am trăit și, uneori, cu ce am greșit. Pe lângă asta, sunt studentă la master la Poli și predau laboratoare, așa că la Facultate găsești rezumatele și cheat sheet-urile pe care le fac pentru studenții mei. Scriu fără grabă și revin des la ce am scris: mă schimb și eu, iar odată cu mine și răspunsurile.', true),
      f('about.video.heading', 'Video: titlul', 'Scris pentru tine'),
      f('about.video.cta', 'Video: butonul', 'CITEȘTE BLOGUL'),
      f('about.team.heading', 'Ce găsești aici: titlul', 'Ce găsești aici'),
      f('about.team.items.1.title', 'Coloana 1: titlul', 'Întrebări și răspunsuri'),
      f('about.team.items.1.text', 'Coloana 1: textul', 'Relații, oameni, alegeri grele. Întrebările voastre, anonime, și răspunsurile mele, sincere și pe îndelete.', true),
      f('about.team.items.2.title', 'Coloana 2: titlul', 'Povești și gânduri'),
      f('about.team.items.2.text', 'Coloana 2: textul', 'Story time, citate și articole mai lungi despre ce am învățat, din cărți, din studii sau pe pielea mea.', true),
      f('about.team.items.3.title', 'Coloana 3: titlul', 'Facultate'),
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
      f('collab.intro.text', 'Introducerea', 'Pe lângă blog, lucrez ca freelancer în câteva direcții care îmi plac la fel de mult ca scrisul: site-uri, fotografie, grafică și editare de carte. Dacă ai un proiect și cauți pe cineva atent la detalii, scrie-mi.', true),
      f('collab.offer1.heading', 'Oferta 1: titlul', 'Pagini web'),
      f('collab.offer1.text', 'Oferta 1: textul', 'Site-uri de prezentare, portofolii și bloguri, de la design până la cod: rapide, ușor de folosit pe telefon și ușor de găsit pe Google. Le fac de la zero, pe măsura ta, nu din șabloane.', true),
      f('collab.offer2.heading', 'Oferta 2: titlul', 'Fotografie'),
      f('collab.offer2.text', 'Oferta 2: textul', 'Fotografie de portret, de produs și de atmosferă: locuri, obiecte, oameni în lumina lor. Sunt fotograf amator, așa că nu fac nunți și botezuri, dar fac cu drag sesiuni mici și poze pentru site-ul sau proiectul tău.', true),
      f('collab.offer3.heading', 'Oferta 3: titlul', 'Grafică și ilustrație'),
      f('collab.offer3.text', 'Oferta 3: textul', 'Desene, postere, coperți și interioare de carte: de la o schiță de idee până la fișierul gata de tipar. Îmi place să găsesc imaginea care spune povestea dintr-o privire.', true),
      f('collab.offer4.heading', 'Oferta 4: titlul', 'Editare de carte'),
      f('collab.offer4.text', 'Oferta 4: textul', 'Editare pentru beletristică: structură, ritm, personaje, coerență și limbă. Citesc manuscrisul cu atenție și îți spun sincer ce funcționează și ce mai poate crește, păstrând vocea ta.', true),
      f('collab.offers.cta', 'Ofertele: butonul', 'SCRIE-MI'),
      f('collab.steps.heading', 'Pași: titlul', 'Cum lucrăm'),
      f('collab.steps.items.1.title', 'Pasul 1: titlul', 'Îmi scrii'),
      f('collab.steps.items.1.text', 'Pasul 1: textul', 'Îmi spui pe pagina de contact ce ai în minte: ce fel de proiect, pentru ce e, până când și, dacă ai, câteva exemple care îți plac.', true),
      f('collab.steps.items.2.title', 'Pasul 2: titlul', 'Stabilim detaliile'),
      f('collab.steps.items.2.text', 'Pasul 2: textul', 'Discutăm ce include proiectul, termenul și prețul, ca să fie totul clar de la început, fără surprize.', true),
      f('collab.steps.items.3.title', 'Pasul 3: titlul', 'Lucrăm împreună'),
      f('collab.steps.items.3.text', 'Pasul 3: textul', 'Îți arăt variante pe parcurs, ajustăm ce e de ajustat și primești la final fișierele sau site-ul gata de folosit.', true),
      f('collab.about.heading', 'Despre mine: titlul', 'Omul din spatele blogului'),
      f('collab.about.text', 'Despre mine: textul', 'Sunt studentă la master la Poli, predau laboratoare și îmi petrec timpul liber între cod, aparatul foto, desen și cărți. Fiecare proiect e, pentru mine, încă o poveste de spus cât mai frumos.', true),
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
      f('faq.blog.items.5.a', 'Răspunsul 5', 'În meniu, la Articole → Facultate, sunt grupate pe materii.', true),
      f('faq.blog.items.6.q', 'Întrebarea 6', 'Pot comenta la articole?'),
      f('faq.blog.items.6.a', 'Răspunsul 6', 'Deocamdată nu, dar îmi poți scrie oricând pe pagina de contact.', true),
      f('faq.collab.heading', 'Grupul 2: titlul', 'Întrebări despre colaborări'),
      f('faq.collab.items.1.q', 'Întrebarea 1', 'Ce fel de proiecte accepți?'),
      f('faq.collab.items.1.a', 'Răspunsul 1', 'Site-uri de prezentare, portofolii și bloguri, fotografie (fără nunți și botezuri), grafică (desene, postere, coperți și interioare de carte) și editare de beletristică.', true),
      f('faq.collab.items.2.q', 'Întrebarea 2', 'Cât durează un proiect?'),
      f('faq.collab.items.2.a', 'Răspunsul 2', 'Depinde de proiect: o copertă sau o sesiune foto, de obicei câteva zile; un site sau editarea unei cărți, câteva săptămâni. Stabilim termenul împreună, de la început.', true),
      f('faq.collab.items.3.q', 'Întrebarea 3', 'Cum te contactez pentru o colaborare?'),
      f('faq.collab.items.3.a', 'Răspunsul 3', 'Prin pagina de contact. Spune-mi pe scurt ce ai în minte, pentru ce e și până când ai nevoie.', true),
      f('faq.collab.items.4.q', 'Întrebarea 4', 'Lucrezi și la distanță?'),
      f('faq.collab.items.4.a', 'Răspunsul 4', 'Da. Site-urile, grafica și editarea le fac integral online. Pentru fotografie ne vedem, evident, la locul pozelor.', true),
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
      f('contact.info.items.1.title', 'Cardul 1: titlul', 'Mă găsești online'),
      f('contact.info.items.1.text', 'Cardul 1: textul', 'Lucrez de la distanță, deci nu contează unde ești. Portofoliul, CV-ul și proiectele mele sunt online.', true),
      f('contact.info.items.1.cta', 'Cardul 1: linkul (spre portofoliu)', 'Vezi portofoliul'),
      f('contact.info.items.2.title', 'Cardul 2: titlul', 'Scrie-mi un mesaj'),
      f('contact.info.items.2.text', 'Cardul 2: textul', 'Lasă-mi un mesaj în formularul de mai sus. Răspund de obicei în câteva zile.', true),
      f('contact.info.items.2.cta', 'Cardul 2: linkul (spre formular)', 'Mergi la formular'),
      f('contact.info.items.3.title', 'Cardul 3: titlul', 'Hai să lucrăm împreună'),
      f('contact.info.items.3.text', 'Cardul 3: textul', 'Pagini web, fotografie, grafică (desene, postere, coperți) sau editare de carte. Vezi ce fac și cum lucrăm.', true),
      f('contact.info.items.3.cta', 'Cardul 3: linkul (spre Colaborări)', 'Vezi colaborările'),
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
      f('common.announcements', 'Banda de sus (câte un mesaj pe rând)', 'Ask me anything\nÎntrebările voastre, răspunsurile mele\nRezumate de laborator la Facultate\nAbonează-te și află primul când apare ceva nou', true),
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

// Instalační stránka, stejný soubor pro všechny aplikace. Název, popis, barvy a ikony jsou v instalace.html (window.APLIKACE).
// Android a počítač: jedno tlačítko. iPhone: obrázkový návod, ikona si s sebou nese i kód z odkazu, takže se nic neopisuje.
(()=>{
const A=window.APLIKACE;
const TX={
cs:{title:'Nainstalovat {n}',other:'Máte jiné zařízení? Vyberte ho:',
 s_iphone:'📱 iPhone nebo iPad',s_android:'📱 Telefon s Androidem (Samsung, Xiaomi…)',s_pc:'💻 Počítač s Windows (Chrome nebo Edge)',s_mac:'🖥️ Mac (iMac, MacBook)',
 more:'Více',share:'Sdílet',addHome:'Přidat na plochu',add:'Přidat',menu:'Nabídka',installApp:'Instalovat aplikaci',install:'Instalovat',addPageTo:'Přidat stránku na',homeScreen:'Domovská obrazovka',btnInstall:'Nainstalovat',addDock:'Přidat do Docku…',
 ios1:'Dole na obrazovce klepněte na tři tečky <b>⋯</b>. Pokud tam vidíte rovnou čtvereček se šipkou, klepněte na něj a přeskočte na krok 3.',ios2:'Klepněte na <b>Sdílet</b>.',ios3:'Posuňte nabídku prstem nahoru a klepněte na <b>Přidat na plochu</b>.',ios4:'Vpravo nahoře klepněte na <b>Přidat</b>. Hotovo, ikona {n} je na ploše.',
 iosNote:'Funguje to jen v Safari (modrý kompas). Když jste stránku otevřeli z e-mailu a tečky ani Sdílet nevidíte, zkopírujte odkaz a vložte ho do Safari:',
 sam1:'Dole vpravo klepněte na tři čárky <b>≡</b>.',sam2:'Klepněte na <b>Přidat stránku na</b>.',sam3:'Vyberte <b>Domovská obrazovka</b> a potvrďte <b>Přidat</b>.',
 and1:'Vpravo nahoře klepněte na tři tečky <b>⋮</b>.',and2:'Klepněte na <b>Instalovat aplikaci</b> (nebo <b>Přidat na plochu</b>).',and3:'Potvrďte <b>Instalovat</b>. Ikona se objeví na ploše.',
 andNote:'Nejlépe to jde v Chromu. Když jste stránku otevřeli z e-mailu, zkopírujte odkaz a vložte ho do Chromu:',
 pc1:'V adresním řádku úplně vpravo klepněte na ikonku <b>monitoru se šipkou</b>.',pc2:'Potvrďte <b>Nainstalovat</b>. Aplikace se otevře ve vlastním okně a ikona bude na ploše a v nabídce Start.',
 pcNote:'Ikonku nevidíte? V Chromu klepněte vpravo nahoře na <b>⋮</b> → <b>Uložit, sdílet a odeslat</b> → <b>Instalovat stránku jako aplikaci</b>. V Edge na <b>⋯</b> → <b>Aplikace</b> → <b>Nainstalovat tento web jako aplikaci</b>. Ve Firefoxu to nejde, otevřete stránku v Chromu nebo Edge.',
 macOld:'<b>Váš Safari je na to příliš starý.</b> Použijte Chrome (postup níže).',inSafari:'V Safari:',inChrome:'V Chromu:',mac1:'Nahoře v liště klepněte na <b>Soubor</b>.',mac2:'Vyberte <b>Přidat do Docku…</b>',mac3:'Potvrďte <b>Přidat</b>. Ikona bude v Docku a v Launchpadu.',mac4:'Potvrďte <b>Nainstalovat</b>. Aplikace bude v Launchpadu. Do Docku: pravým tlačítkem na ikonu → Volby → <b>Ponechat v Docku</b>.',
 done:'Hotovo!',doneTxt:'{n} je nainstalovaná. Najdete ji na ploše jako ikonu s logem.',open:'Otevřít aplikaci',few:'Stačí pár klepnutí, postupujte podle obrázků:',
 oneTap:'Jedno klepnutí a máte to',oneTapTxt:'Klepněte na tlačítko a pak potvrďte <b>Instalovat</b>.',iconDesk:'Ikona se objeví na ploše a aplikace se otevře ve vlastním okně.',iconPhone:'Ikona se objeví na ploše.',
 manual:'Nainstalujte ručně',notMind:'Nevadí, jde to i ručně',openIn:'Otevřete stránku v ',safari:'Safari',chrome:'Chromu',inAppTxt:'Stránka je otevřená uvnitř jiné aplikace (třeba e-mailu) a odtud instalace nejde.',
 inAppIos:'Dole vpravo klepněte na ikonku <b>kompasu</b> nebo na <b>Otevřít v Safari</b>. Pokud ji nevidíte, klepněte na <b>Kopírovat</b> níže, otevřete Safari a odkaz vložte do adresy.',
 inAppAnd:'Vpravo nahoře klepněte na <b>⋮</b> a vyberte <b>Otevřít v Chromu</b>. Pokud to tam není, klepněte na <b>Kopírovat</b> níže, otevřete Chrome a odkaz vložte do adresy.',then:'Pak už jen podle návodu, který se ukáže.',
 tIos:'Přidejte si aplikaci na plochu',tFf:'Ve Firefoxu instalace nejde',ffTxt:'Otevřete tuto stránku v Chromu nebo Edge. Pak stačí jedno tlačítko.',tMac:'Přidejte si aplikaci do Docku',tGen:'Nainstalujte si aplikaci',wait:'Chvilku strpení…',copy:'Kopírovat',copied:'Odkaz zkopírován',link:'Odkaz na tuto stránku',uz:'Už ji máte?'},
en:{title:'Install {n}',other:'Different device? Choose it:',
 s_iphone:'📱 iPhone or iPad',s_android:'📱 Android phone (Samsung, Xiaomi…)',s_pc:'💻 Windows computer (Chrome or Edge)',s_mac:'🖥️ Mac (iMac, MacBook)',
 more:'More',share:'Share',addHome:'Add to Home Screen',add:'Add',menu:'Menu',installApp:'Install app',install:'Install',addPageTo:'Add page to',homeScreen:'Home screen',btnInstall:'Install',addDock:'Add to Dock…',
 ios1:'At the bottom of the screen tap the three dots <b>⋯</b>. If you see a square with an arrow instead, tap it and skip to step 3.',ios2:'Tap <b>Share</b>.',ios3:'Swipe the menu up and tap <b>Add to Home Screen</b>.',ios4:'Tap <b>Add</b> at the top right. Done, the {n} icon is on your home screen.',
 iosNote:'This only works in Safari (blue compass). If you opened this page from an email and see neither the dots nor Share, copy the link and paste it into Safari:',
 sam1:'Tap the three lines <b>≡</b> at the bottom right.',sam2:'Tap <b>Add page to</b>.',sam3:'Choose <b>Home screen</b> and confirm <b>Add</b>.',
 and1:'Tap the three dots <b>⋮</b> at the top right.',and2:'Tap <b>Install app</b> (or <b>Add to Home screen</b>).',and3:'Confirm <b>Install</b>. The icon will appear on your home screen.',
 andNote:'Works best in Chrome. If you opened this page from an email, copy the link and paste it into Chrome:',
 pc1:'At the far right of the address bar click the <b>monitor with an arrow</b> icon.',pc2:'Confirm <b>Install</b>. The app opens in its own window and the icon will be on your desktop and in the Start menu.',
 pcNote:'No icon? In Chrome click <b>⋮</b> at the top right → <b>Cast, save and share</b> → <b>Install page as app</b>. In Edge click <b>⋯</b> → <b>Apps</b> → <b>Install this site as an app</b>. Firefox cannot do this, open the page in Chrome or Edge.',
 macOld:'<b>Your Safari is too old for this.</b> Use Chrome (steps below).',inSafari:'In Safari:',inChrome:'In Chrome:',mac1:'In the menu bar at the top click <b>File</b>.',mac2:'Choose <b>Add to Dock…</b>',mac3:'Confirm <b>Add</b>. The icon will be in the Dock and Launchpad.',mac4:'Confirm <b>Install</b>. The app will be in Launchpad. To keep it in the Dock: right-click the icon → Options → <b>Keep in Dock</b>.',
 done:'Done!',doneTxt:'{n} is installed. You will find it on your home screen as an icon with the logo.',open:'Open the app',few:'Just a few taps, follow the pictures:',
 oneTap:'One tap and it is yours',oneTapTxt:'Tap the button and then confirm <b>Install</b>.',iconDesk:'The icon will appear on your desktop and the app opens in its own window.',iconPhone:'The icon will appear on your home screen.',
 manual:'Install it manually',notMind:'No problem, you can do it manually',openIn:'Open this page in ',safari:'Safari',chrome:'Chrome',inAppTxt:'This page is open inside another app (such as email), which cannot install it.',
 inAppIos:'At the bottom right tap the <b>compass</b> icon or <b>Open in Safari</b>. If you cannot see it, tap <b>Copy</b> below, open Safari and paste the link into the address bar.',
 inAppAnd:'At the top right tap <b>⋮</b> and choose <b>Open in Chrome</b>. If it is not there, tap <b>Copy</b> below, open Chrome and paste the link into the address bar.',then:'Then just follow the steps shown.',
 tIos:'Add the app to your home screen',tFf:'Firefox cannot install apps',ffTxt:'Open this page in Chrome or Edge. Then it takes a single button.',tMac:'Add the app to your Dock',tGen:'Install the app',wait:'One moment…',copy:'Copy',copied:'Link copied',link:'Link to this page',uz:'Already have it?'},
de:{title:'{n} installieren',other:'Anderes Gerät? Bitte wählen:',
 s_iphone:'📱 iPhone oder iPad',s_android:'📱 Android-Handy (Samsung, Xiaomi…)',s_pc:'💻 Windows-Computer (Chrome oder Edge)',s_mac:'🖥️ Mac (iMac, MacBook)',
 more:'Mehr',share:'Teilen',addHome:'Zum Home-Bildschirm',add:'Hinzufügen',menu:'Menü',installApp:'App installieren',install:'Installieren',addPageTo:'Seite hinzufügen zu',homeScreen:'Startbildschirm',btnInstall:'Installieren',addDock:'Zum Dock hinzufügen…',
 ios1:'Tippen Sie unten auf die drei Punkte <b>⋯</b>. Sehen Sie dort direkt ein Quadrat mit Pfeil, tippen Sie darauf und springen Sie zu Schritt 3.',ios2:'Tippen Sie auf <b>Teilen</b>.',ios3:'Wischen Sie das Menü nach oben und tippen Sie auf <b>Zum Home-Bildschirm</b>.',ios4:'Oben rechts auf <b>Hinzufügen</b> tippen. Fertig, das Symbol {n} ist auf dem Home-Bildschirm.',
 iosNote:'Das funktioniert nur in Safari (blauer Kompass). Wenn Sie die Seite aus einer E-Mail geöffnet haben und weder Punkte noch Teilen sehen, kopieren Sie den Link und fügen Sie ihn in Safari ein:',
 sam1:'Unten rechts auf die drei Striche <b>≡</b> tippen.',sam2:'Auf <b>Seite hinzufügen zu</b> tippen.',sam3:'<b>Startbildschirm</b> wählen und mit <b>Hinzufügen</b> bestätigen.',
 and1:'Oben rechts auf die drei Punkte <b>⋮</b> tippen.',and2:'Auf <b>App installieren</b> (oder <b>Zum Startbildschirm hinzufügen</b>) tippen.',and3:'Mit <b>Installieren</b> bestätigen. Das Symbol erscheint auf dem Startbildschirm.',
 andNote:'Am besten klappt es in Chrome. Wenn Sie die Seite aus einer E-Mail geöffnet haben, kopieren Sie den Link und fügen Sie ihn in Chrome ein:',
 pc1:'Ganz rechts in der Adressleiste auf das Symbol <b>Bildschirm mit Pfeil</b> klicken.',pc2:'Mit <b>Installieren</b> bestätigen. Die App öffnet sich im eigenen Fenster, das Symbol ist auf dem Desktop und im Startmenü.',
 pcNote:'Kein Symbol? In Chrome oben rechts auf <b>⋮</b> → <b>Streamen, speichern und teilen</b> → <b>Seite als App installieren</b>. In Edge auf <b>⋯</b> → <b>Apps</b> → <b>Diese Website als App installieren</b>. Firefox kann das nicht, öffnen Sie die Seite in Chrome oder Edge.',
 macOld:'<b>Ihr Safari ist dafür zu alt.</b> Verwenden Sie Chrome (Schritte unten).',inSafari:'In Safari:',inChrome:'In Chrome:',mac1:'Oben in der Menüleiste auf <b>Ablage</b> klicken.',mac2:'<b>Zum Dock hinzufügen…</b> wählen',mac3:'Mit <b>Hinzufügen</b> bestätigen. Das Symbol ist im Dock und im Launchpad.',mac4:'Mit <b>Installieren</b> bestätigen. Die App ist im Launchpad. Fürs Dock: Rechtsklick auf das Symbol → Optionen → <b>Im Dock behalten</b>.',
 done:'Fertig!',doneTxt:'{n} ist installiert. Sie finden es als Symbol mit dem Logo auf dem Home-Bildschirm.',open:'App öffnen',few:'Nur ein paar Fingertipps, folgen Sie den Bildern:',
 oneTap:'Ein Tipp und fertig',oneTapTxt:'Tippen Sie auf die Taste und bestätigen Sie dann <b>Installieren</b>.',iconDesk:'Das Symbol erscheint auf dem Desktop und die App öffnet sich im eigenen Fenster.',iconPhone:'Das Symbol erscheint auf dem Startbildschirm.',
 manual:'Manuell installieren',notMind:'Kein Problem, es geht auch manuell',openIn:'Seite öffnen in ',safari:'Safari',chrome:'Chrome',inAppTxt:'Die Seite ist in einer anderen App (z. B. E-Mail) geöffnet, dort ist keine Installation möglich.',
 inAppIos:'Unten rechts auf das <b>Kompass</b>-Symbol oder <b>In Safari öffnen</b> tippen. Wenn Sie es nicht sehen, unten auf <b>Kopieren</b> tippen, Safari öffnen und den Link in die Adresse einfügen.',
 inAppAnd:'Oben rechts auf <b>⋮</b> tippen und <b>In Chrome öffnen</b> wählen. Wenn es fehlt, unten auf <b>Kopieren</b> tippen, Chrome öffnen und den Link einfügen.',then:'Dann einfach der angezeigten Anleitung folgen.',
 tIos:'App zum Home-Bildschirm hinzufügen',tFf:'In Firefox geht die Installation nicht',ffTxt:'Öffnen Sie diese Seite in Chrome oder Edge. Dann genügt eine Taste.',tMac:'App zum Dock hinzufügen',tGen:'App installieren',wait:'Einen Moment…',copy:'Kopieren',copied:'Link kopiert',link:'Link zu dieser Seite',uz:'Schon installiert?'},
it:{title:'Installa {n}',other:'Un altro dispositivo? Sceglilo:',
 s_iphone:'📱 iPhone o iPad',s_android:'📱 Telefono Android (Samsung, Xiaomi…)',s_pc:'💻 Computer Windows (Chrome o Edge)',s_mac:'🖥️ Mac (iMac, MacBook)',
 more:'Altro',share:'Condividi',addHome:'Aggiungi alla schermata Home',add:'Aggiungi',menu:'Menu',installApp:'Installa app',install:'Installa',addPageTo:'Aggiungi pagina a',homeScreen:'Schermata Home',btnInstall:'Installa',addDock:'Aggiungi al Dock…',
 ios1:'In basso tocca i tre puntini <b>⋯</b>. Se vedi direttamente un quadrato con la freccia, toccalo e passa al punto 3.',ios2:'Tocca <b>Condividi</b>.',ios3:'Scorri il menu verso l’alto e tocca <b>Aggiungi alla schermata Home</b>.',ios4:'In alto a destra tocca <b>Aggiungi</b>. Fatto, l’icona {n} è nella schermata Home.',
 iosNote:'Funziona solo in Safari (bussola blu). Se hai aperto la pagina da un’e-mail e non vedi né i puntini né Condividi, copia il link e incollalo in Safari:',
 sam1:'In basso a destra tocca le tre linee <b>≡</b>.',sam2:'Tocca <b>Aggiungi pagina a</b>.',sam3:'Scegli <b>Schermata Home</b> e conferma <b>Aggiungi</b>.',
 and1:'In alto a destra tocca i tre puntini <b>⋮</b>.',and2:'Tocca <b>Installa app</b> (o <b>Aggiungi a schermata Home</b>).',and3:'Conferma <b>Installa</b>. L’icona apparirà nella schermata Home.',
 andNote:'Funziona meglio in Chrome. Se hai aperto la pagina da un’e-mail, copia il link e incollalo in Chrome:',
 pc1:'All’estrema destra della barra degli indirizzi clicca l’icona <b>monitor con freccia</b>.',pc2:'Conferma <b>Installa</b>. L’app si apre in una finestra propria e l’icona sarà sul desktop e nel menu Start.',
 pcNote:'Non vedi l’icona? In Chrome clicca <b>⋮</b> in alto a destra → <b>Trasmetti, salva e condividi</b> → <b>Installa pagina come app</b>. In Edge clicca <b>⋯</b> → <b>App</b> → <b>Installa questo sito come app</b>. Firefox non lo permette, apri la pagina in Chrome o Edge.',
 macOld:'<b>Il tuo Safari è troppo vecchio.</b> Usa Chrome (passaggi sotto).',inSafari:'In Safari:',inChrome:'In Chrome:',mac1:'Nella barra dei menu in alto clicca <b>Archivio</b>.',mac2:'Scegli <b>Aggiungi al Dock…</b>',mac3:'Conferma <b>Aggiungi</b>. L’icona sarà nel Dock e nel Launchpad.',mac4:'Conferma <b>Installa</b>. L’app sarà nel Launchpad. Per il Dock: clic destro sull’icona → Opzioni → <b>Mantieni nel Dock</b>.',
 done:'Fatto!',doneTxt:'{n} è installata. La trovi nella schermata Home come icona con il logo.',open:'Apri l’app',few:'Bastano pochi tocchi, segui le immagini:',
 oneTap:'Un tocco ed è fatta',oneTapTxt:'Tocca il pulsante e poi conferma <b>Installa</b>.',iconDesk:'L’icona apparirà sul desktop e l’app si aprirà in una finestra propria.',iconPhone:'L’icona apparirà nella schermata Home.',
 manual:'Installa manualmente',notMind:'Nessun problema, si può fare a mano',openIn:'Apri la pagina in ',safari:'Safari',chrome:'Chrome',inAppTxt:'La pagina è aperta dentro un’altra app (per esempio l’e-mail), da lì non si può installare.',
 inAppIos:'In basso a destra tocca l’icona della <b>bussola</b> o <b>Apri in Safari</b>. Se non la vedi, tocca <b>Copia</b> qui sotto, apri Safari e incolla il link nell’indirizzo.',
 inAppAnd:'In alto a destra tocca <b>⋮</b> e scegli <b>Apri in Chrome</b>. Se non c’è, tocca <b>Copia</b> qui sotto, apri Chrome e incolla il link.',then:'Poi segui le istruzioni che appaiono.',
 tIos:'Aggiungi l’app alla schermata Home',tFf:'In Firefox l’installazione non è possibile',ffTxt:'Apri questa pagina in Chrome o Edge. Poi basta un pulsante.',tMac:'Aggiungi l’app al Dock',tGen:'Installa l’app',wait:'Un momento…',copy:'Copia',copied:'Link copiato',link:'Link a questa pagina',uz:'Ce l’hai già?'}
};
const qs=new URLSearchParams(location.search).get('lang');
const nav=(navigator.language||'cs').slice(0,2);
const JAZ=A.jazyky||['cs'];const LANG=JAZ.includes(qs)?qs:JAZ.includes(nav)?nav:JAZ[0];
const T=Object.fromEntries(Object.entries(TX[LANG]).map(([k,v])=>[k,v.replaceAll('{n}',A.nazev)]));T.intro=typeof A.popis==='string'?A.popis:A.popis[LANG]||A.popis.cs;
document.documentElement.lang=LANG;document.title=T.title;
document.querySelectorAll('[data-t]').forEach(e=>e.textContent=T[e.dataset.t]);
document.querySelectorAll('[data-l]').forEach(a=>{if(a.dataset.l===LANG)a.className='on'});

const ua=navigator.userAgent;
const isIOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
const isAndroid=/Android/.test(ua);
const isSamsung=/SamsungBrowser/.test(ua);
const isFirefox=/Firefox|FxiOS/.test(ua);
const isMac=/Macintosh/.test(ua)&&!isIOS;
const isSafari=/Safari/.test(ua)&&!/Chrome|CriOS|FxiOS|EdgiOS|OPiOS|Chromium|Edg\//.test(ua);
// prohlížeče uvnitř aplikací (Gmail, Facebook, Seznam…) neumí přidat na plochu
const inApp=/FBAN|FBAV|Instagram|Line\/|GSA\/|Seznam|wv\)/.test(ua)||(isIOS&&!isSafari&&!/CriOS|EdgiOS|FxiOS/.test(ua));
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const safariVer=(ua.match(/Version\/(\d+)/)||[])[1]|0;
const APP=new URL(A.adresa||'./',location.href).href;
// kód z odkazu (#p= pozvánka, #z= vlastní zařízení): zapamatovat pro aplikaci a z adresy smazat
const KM=/^#([pz])=([A-Za-z0-9-]+)$/.exec(location.hash),KOD=KM?{k:KM[1],c:KM[2].toUpperCase().replace(/[^A-Z0-9]/g,''),t:Date.now()}:null;
if(KOD){if(!isIOS)try{localStorage.setItem(A.prefix+'kod',JSON.stringify(KOD))}catch(e){}history.replaceState(null,'',location.pathname+location.search)}
// iPhone: ikona má vlastní oddělenou paměť. Bez manifestu si ale uloží celou adresu, tedy i s kódem, a po otevření se připojí sama.
const NESE=!!KOD&&isIOS&&!inApp;
if(NESE){document.querySelectorAll('link[rel=manifest]').forEach(l=>l.remove());history.replaceState(null,'',APP+'#'+KOD.k+'='+KOD.c)}
const PAGE0=location.origin+new URL(A.instalace||'instalace',APP).pathname;
const PAGE=PAGE0+(LANG==='cs'?'':'?lang='+LANG)+(KOD?'#'+KOD.k+'='+KOD.c:'');
if(NESE)document.querySelectorAll('[data-l]').forEach(l=>l.href=PAGE0+'?lang='+l.dataset.l+'#'+KOD.k+'='+KOD.c);

const I={
 share:'<svg viewBox="0 0 24 24" fill="none" stroke="#0a7aff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/></svg>',
 dots:'<svg viewBox="0 0 24 24" fill="#0a7aff"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>',
 vdots:'<svg viewBox="0 0 24 24" fill="#444"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg>',
 burger:'<svg viewBox="0 0 24 24" stroke="#444" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
 plus:'<svg viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
 inst:'<svg viewBox="0 0 24 24" fill="none" stroke="#444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7.5v6M9.5 11 12 13.5 14.5 11M8 21h8"/></svg>',
 dock:'<svg viewBox="0 0 24 24" fill="none" stroke="#444" stroke-width="2" stroke-linecap="round"><rect x="3" y="15" width="18" height="6" rx="2"/><path d="M12 3v9M8.5 8.5 12 12l3.5-3.5"/></svg>'
};
const mock=(icon,text)=>`<div class="mock">${icon||''}<span>${text}</span></div>`;
const steps=a=>'<ol class="steps">'+a.map(s=>`<li><div>${s}</div></li>`).join('')+'</ol>';
const copyBox=()=>`<div class="copy"><input readonly value="${PAGE}" aria-label="${T.link}"><button type="button" data-copy>${T.copy}</button></div>`;

const G={
 iphone:()=>steps([T.ios1+mock(I.dots,T.more),T.ios2+mock(I.share,T.share),T.ios3+mock(I.plus,T.addHome),T.ios4+mock('',T.add)])+`<p class="note">${T.iosNote}</p>`+copyBox(),
 android:()=>(isSamsung?steps([T.sam1+mock(I.burger,T.menu),T.sam2+mock(I.plus,T.addPageTo),T.sam3+mock('',T.homeScreen)])
   :steps([T.and1+mock(I.vdots,T.menu),T.and2+mock(I.inst,T.installApp),T.and3+mock('',T.install)]))+`<p class="note">${T.andNote}</p>`+copyBox(),
 pc:()=>steps([T.pc1+mock(I.inst,T.btnInstall),T.pc2+mock('',T.btnInstall)])+`<p class="note">${T.pcNote}</p>`,
 mac:()=>(isMac&&isSafari&&safariVer&&safariVer<17?`<p class="note">${T.macOld}</p>`:'')+
   `<p><b>${T.inSafari}</b></p>`+steps([T.mac1,T.mac2+mock(I.dock,T.addDock),T.mac3])+
   `<p><b>${T.inChrome}</b></p>`+steps([T.pc1+mock(I.inst,T.btnInstall),T.mac4])
};
document.querySelectorAll('details[data-g]').forEach(d=>{d.querySelector('div').innerHTML=G[d.dataset.g]()});

// Když je aplikace už nainstalovaná, prohlížeč nabídku neposílá. Proto pod návodem i odkaz do ní.
const uzMam=()=>here.querySelector('.card').insertAdjacentHTML('beforeend',`<p class="note" id="uz">${T.uz} <a href="${APP}">${T.open}</a></p>`);
const here=document.getElementById('here');
const kind=isIOS?'iphone':isAndroid?'android':isMac?'mac':'pc';
let prompt=null,waiting=false;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;if(waiting&&!document.getElementById('go'))button()});

function done(){
  here.innerHTML=`<div class="card ok"><div class="tick">✅</div><h2>${T.done}</h2><p class="lead">${T.doneTxt}</p><a class="big" href="${APP}">${T.open}</a></div>`;
}
function manual(title){
  here.innerHTML=`<div class="card"><h2>${title}</h2><p class="lead">${T.few}</p>${G[kind]()}</div>`;
  const d=document.querySelector(`details[data-g="${kind}"]`);if(d)d.hidden=true;
}
function button(){
  here.innerHTML=`<div class="card"><h2>${T.oneTap}</h2><p class="lead">${T.oneTapTxt}</p><button class="big" id="go" type="button">⬇︎ ${T.btnInstall}</button><p class="note">${isAndroid?T.iconPhone:T.iconDesk}</p></div>`;
  document.getElementById('go').onclick=async()=>{
    if(!prompt){if(typeof navigator.install==='function')try{await navigator.install();return done()}catch(e){}return manual(T.manual)}
    prompt.prompt();
    const r=await prompt.userChoice.catch(()=>({}));
    prompt=null;waiting=false;
    if(r.outcome==='accepted')done();else manual(T.notMind);
  };
}
function inAppNote(){
  here.innerHTML=`<div class="card"><h2>${T.openIn}${isIOS?T.safari:T.chrome}</h2><p class="lead">${T.inAppTxt}</p>${steps([isIOS?T.inAppIos:T.inAppAnd,T.then])}${copyBox()}</div>`;
}

if(standalone){location.replace(APP+(KOD?'#'+KOD.k+'='+KOD.c:''))}
else if(inApp){inAppNote()}
else if(isIOS){manual(T.tIos)}
else if(isFirefox){manual(T.tFf);here.querySelector('.lead').innerHTML=T.ffTxt+copyBox()}
else if(isMac&&isSafari){manual(T.tMac)}
else{
  // Chrome, Edge, Samsung: čekáme na nabídku instalace od prohlížeče
  waiting=true;
  if(prompt)button();else{
    here.innerHTML=`<div class="card"><p class="lead">${T.wait}</p></div>`;
    setTimeout(()=>{if(prompt)return;if(typeof navigator.install==='function')button();else manual(T.tGen);uzMam()},2500);
  }
}
addEventListener('appinstalled',done);
if(KOD){const X={cs:['Pozvánka je připravená','Kód zařízení je připravený','Nejdřív kód zkopírujte, pak přidejte ikonu. V aplikaci na ploše otevřete <b>Můj profil</b> → <b>Mám kód nebo pozvánku</b> → <b>Vložit</b>.','Přidejte si ikonu. Aplikace se po otevření zeptá a připojí se sama.','Zkopírovat kód','Pokračovat bez instalace','Kdyby se aplikace nezeptala, kód je'],
 en:['Your invitation is ready','The device code is ready','First copy the code, then add the icon. In the app on your home screen open <b>My profile</b> → <b>I have a code or invitation</b> → <b>Paste</b>.','Add the icon. The app will ask and connect by itself when opened.','Copy code','Continue without installing','If the app does not ask, the code is'],
 de:['Ihre Einladung ist bereit','Der Gerätecode ist bereit','Kopieren Sie zuerst den Code, dann fügen Sie das Symbol hinzu. In der App öffnen Sie <b>Mein Profil</b> → <b>Ich habe einen Code oder eine Einladung</b> → <b>Einfügen</b>.','Fügen Sie das Symbol hinzu. Die App fragt beim Öffnen nach und verbindet sich selbst.','Code kopieren','Ohne Installation fortfahren','Falls die App nicht fragt, der Code ist'],
 it:['Il tuo invito è pronto','Il codice del dispositivo è pronto','Prima copia il codice, poi aggiungi l’icona. Nell’app apri <b>Il mio profilo</b> → <b>Ho un codice o un invito</b> → <b>Incolla</b>.','Aggiungi l’icona. All’apertura l’app chiederà conferma e si collegherà da sola.','Copia codice','Continua senza installare','Se l’app non lo chiede, il codice è']}[LANG];
 const sep=isMac&&isSafari,b=document.createElement('div');b.className='card';b.id='kod';
 b.innerHTML=`<h2>${KOD.k==='p'?X[0]:X[1]}</h2><p class="lead">${sep?X[2]:X[3]}</p>${isIOS?`<p class="note">${X[6]} <b>${KOD.c.match(/.{1,4}/g).join('-')}</b></p>`:''}${sep?`<div class="copy"><input readonly value="${KOD.c.match(/.{1,4}/g).join('-')}"><button type="button" data-copy>${X[4]}</button></div>`:''}<p class="note"><a href="${APP}${isIOS?`#${KOD.k}=${KOD.c}`:``}">${X[5]}</a></p>`;here.before(b)}

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-copy]');if(!b)return;
  const inp=b.parentNode.querySelector('input');
  try{await navigator.clipboard.writeText(inp.value)}catch(_){inp.select();document.execCommand('copy')}
  const t=document.createElement('div');t.className='toast';t.textContent=T.copied;document.body.append(t);setTimeout(()=>t.remove(),2000);
});
})();

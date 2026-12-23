import { PROSPECT_COUNTRIES } from '@agencyos/shared'

export type MsgLang = 'pt' | 'es' | 'en' | 'de' | 'fr' | 'it'

export const MESSAGE_LANGS: { id: MsgLang; label: string; short: string }[] = [
  { id: 'pt', label: 'Português', short: 'PT' },
  { id: 'es', label: 'Espanhol', short: 'ES' },
  { id: 'en', label: 'Inglês', short: 'EN' },
  { id: 'de', label: 'Alemão', short: 'DE' },
  { id: 'fr', label: 'Francês', short: 'FR' },
  { id: 'it', label: 'Italiano', short: 'IT' },
]

export type MessageTemplate = {
  id: string
  channel: 'whatsapp' | 'email'
  label: string
  /** Variações persuasivas por idioma (mín. 3) */
  variations: Record<MsgLang, readonly string[]>
}

const V = {
  waIntro: {
    pt: [
      `Olá, {{empresa}}! Aqui é da AgencyOS.

Vi a presença digital de vocês em {{cidade}} e tem espaço claro para converter mais — site mais rápido, oferta óbvia e CTA que fecha.

Posso te mandar uma prévia sem compromisso em 48h? Se curtir, a gente já avança.`,

      `{{empresa}}, tudo bem? Sou da AgencyOS.

Negócios de {{segmento}} em {{cidade}} que deixam a oferta clara no site fecham mais conversas. Posso montar uma prévia sob medida pra vocês em 2 dias?

Só preciso de um “sim” pra começar.`,

      `Oi {{empresa}}! AgencyOS aqui.

Se eu te mostrar em 48h uma versão do site pronta pra converter (sem compromisso), faz sentido a gente olhar juntos?

Responde este zap e eu já coloco na fila.`,
    ],
    es: [
      `Hola, {{empresa}}. Soy de AgencyOS.

Vi su presencia digital en {{ciudad}} y hay margen claro para convertir más: sitio más rápido, oferta evidente y un CTA que cierra.

¿Te envío una previa sin compromiso en 48h? Si encaja, avanzamos.`,

      `{{empresa}}, ¿qué tal? Soy de AgencyOS.

En {{segmento}} en {{ciudad}}, quien deja la oferta clara en la web cierra más conversaciones. ¿Te armo una previa a medida en 2 días?

Con un “sí” arranco.`,

      `Hola {{empresa}}. AgencyOS aquí.

Si en 48h te muestro una versión del sitio lista para convertir (sin compromiso), ¿tiene sentido revisarla juntos?

Responde este mensaje y te priorizo.`,
    ],
    en: [
      `Hi {{empresa}} — this is AgencyOS.

I checked your digital presence in {{cidade}} and there’s clear room to convert more: faster site, sharper offer, CTA that closes.

Can I send a no-obligation preview in 48h? If you like it, we move forward.`,

      `{{empresa}}, quick note from AgencyOS.

In {{segmento}} around {{cidade}}, teams that make the offer obvious on the site close more conversations. Want a tailored preview in 2 days?

Just say yes and I’ll start.`,

      `Hey {{empresa}}! AgencyOS here.

If I show you a conversion-ready site version in 48h (no commitment), worth a look together?

Reply and I’ll put you next in line.`,
    ],
    de: [
      `Hallo {{empresa}}, hier ist AgencyOS.

Ich habe Ihre digitale Präsenz in {{cidade}} gesehen — da steckt klar mehr Conversion drin: schnellere Seite, klareres Angebot, CTA der abschließt.

Darf ich Ihnen in 48h eine unverbindliche Vorschau schicken? Wenn’s passt, legen wir los.`,

      `{{empresa}}, kurze Nachricht von AgencyOS.

Im Bereich {{segmento}} in {{cidade}} schließen Unternehmen mehr, wenn das Angebot auf der Website klar ist. Soll ich in 2 Tagen eine passende Vorschau bauen?

Ein „Ja“ reicht zum Start.`,

      `Hi {{empresa}}! AgencyOS hier.

Wenn ich Ihnen in 48h eine conversionsstarke Version zeige (unverbindlich) — schauen wir sie gemeinsam an?

Antworten Sie kurz, dann priorisiere ich Sie.`,
    ],
    fr: [
      `Bonjour {{empresa}}, ici AgencyOS.

J’ai vu votre présence digitale à {{cidade}} : il y a clairement de la marge pour convertir plus — site plus rapide, offre évidente, CTA qui conclut.

Je vous envoie une prévisualisation sans engagement sous 48h ? Si ça vous plaît, on avance.`,

      `{{empresa}}, petit message d’AgencyOS.

En {{segmento}} à {{cidade}}, ceux qui rendent l’offre claire sur le site concluent plus. Je prépare une prévisualisation sur mesure en 2 jours ?

Un « oui » et je démarre.`,

      `Salut {{empresa}} ! AgencyOS ici.

Si je vous montre en 48h une version du site prête à convertir (sans engagement), on la regarde ensemble ?

Répondez et je vous priorise.`,
    ],
    it: [
      `Ciao {{empresa}}, sono di AgencyOS.

Ho visto la vostra presenza digitale a {{cidade}}: c’è margine chiaro per convertire di più — sito più veloce, offerta evidente, CTA che chiude.

Posso inviarti un’anteprima senza impegno in 48h? Se piace, andiamo avanti.`,

      `{{empresa}}, messaggio rapido da AgencyOS.

Nel {{segmento}} a {{cidade}}, chi rende l’offerta chiara sul sito chiude più contatti. Ti preparo un’anteprima su misura in 2 giorni?

Basta un “sì” per partire.`,

      `Ciao {{empresa}}! Qui AgencyOS.

Se in 48h ti mostro una versione del sito pronta a convertire (senza impegno), ha senso darci un’occhiata insieme?

Rispondi e ti metto in priorità.`,
    ],
  },
  waValue: {
    pt: [
      `{{empresa}}, proposta direta:

Um site de {{segmento}} que deixa a oferta óbvia, prova social e botão pra fechar — feito pra {{cidade}}.

Te mando 2 referências + prévia em 48h. Topa reservar essa janela agora?`,

      `Olá {{empresa}}! AgencyOS.

O diferencial de vocês em {{segmento}} ainda não está “vendendo” no digital. Consigo virar isso numa página que puxa resposta em dias.

Posso gerar a prévia esta semana — confirma com um ok?`,

      `{{empresa}}, sem rodeio: quer mais contatos qualificados a partir do site?

Eu monto a prévia, você valida, e se fechar já partimos pro site definitivo.

Responde “quero a prévia” que eu priorizo {{cidade}}.`,
    ],
    es: [
      `{{empresa}}, propuesta directa:

Un sitio de {{segmento}} con oferta clara, prueba social y botón para cerrar — pensado para {{ciudad}}.

Te mando 2 referencias + previa en 48h. ¿Reservamos esa ventana ahora?`,

      `Hola {{empresa}}. AgencyOS.

Su diferencial en {{segmento}} aún no está “vendiendo” en digital. Puedo convertirlo en una página que genere respuesta en días.

¿Genero la previa esta semana? Confirma con un ok.`,

      `{{empresa}}, sin rodeos: ¿quieren más contactos cualificados desde el sitio?

Yo armo la previa, ustedes validan y, si cierran, pasamos al sitio definitivo.

Responde “quiero la previa” y priorizo {{ciudad}}.`,
    ],
    en: [
      `{{empresa}} — straight offer:

A {{segmento}} site with a clear offer, social proof, and a close button — built for {{cidade}}.

I’ll send 2 references + a preview in 48h. Lock that slot now?`,

      `Hi {{empresa}}. AgencyOS here.

Your edge in {{segmento}} isn’t selling hard enough online yet. I can turn it into a page that gets replies in days.

Shall I generate the preview this week? Just reply ok.`,

      `{{empresa}}, blunt question: want more qualified leads from the site?

I build the preview, you validate, and if you close we ship the final site.

Reply “send preview” and I’ll prioritize {{cidade}}.`,
    ],
    de: [
      `{{empresa}}, klarer Vorschlag:

Eine {{segmento}}-Website mit klarem Angebot, Social Proof und Close-Button — für {{cidade}}.

Ich schicke 2 Referenzen + Vorschau in 48h. Slot jetzt reservieren?`,

      `Hallo {{empresa}}. AgencyOS.

Ihr Vorsprung in {{segmento}} verkauft digital noch nicht stark genug. Ich mache daraus eine Seite, die in Tagen Antworten bringt.

Vorschau diese Woche? Ein Ok reicht.`,

      `{{empresa}}, direkt: Wollen Sie mehr qualifizierte Anfragen über die Website?

Ich baue die Vorschau, Sie prüfen, und bei Closing geht’s zur finalen Site.

Antworten Sie „Vorschau bitte“ — dann priorisiere ich {{cidade}}.`,
    ],
    fr: [
      `{{empresa}}, offre directe :

Un site {{segmento}} avec offre claire, preuves sociales et bouton pour conclure — pensé pour {{cidade}}.

Je vous envoie 2 références + prévisualisation sous 48h. On réserve ce créneau ?`,

      `Bonjour {{empresa}}. AgencyOS.

Votre avantage en {{segmento}} ne vend pas encore assez en ligne. Je peux en faire une page qui génère des réponses en quelques jours.

Je lance la prévisualisation cette semaine ? Un ok suffit.`,

      `{{empresa}}, sans détour : plus de leads qualifiés via le site ?

Je fais la prévisualisation, vous validez, et si on conclut on passe au site définitif.

Répondez « je veux la prévisualisation » — je priorise {{cidade}}.`,
    ],
    it: [
      `{{empresa}}, proposta diretta:

Un sito di {{segmento}} con offerta chiara, social proof e bottone per chiudere — pensato per {{cidade}}.

Ti mando 2 riferimenti + anteprima in 48h. Blocchiamo lo slot ora?`,

      `Ciao {{empresa}}. AgencyOS.

Il vostro vantaggio in {{segmento}} non sta ancora vendendo abbastanza online. Posso trasformarlo in una pagina che genera risposte in pochi giorni.

Genero l’anteprima questa settimana? Basta un ok.`,

      `{{empresa}}, senza giri: volete più contatti qualificati dal sito?

Io preparo l’anteprima, voi validate e, se chiudete, passiamo al sito definitivo.

Rispondete “voglio l’anteprima” e priorizzo {{cidade}}.`,
    ],
  },
  waPreview: {
    pt: [
      `{{empresa}}, a prévia ficou pronta:

{{preview}}

Olha com calma e me diz o que ajustar. Se fechar agora, já encaixo vocês na produção esta semana.`,

      `Prévia no ar pra {{empresa}}:

{{preview}}

O próximo passo é simples: aprova o caminho visual e a gente fecha o escopo. Topa uma call rápida de 10 min pra confirmar?`,

      `{{empresa}} — link da prévia:

{{preview}}

Se fizer sentido, responde “fechado” que eu abro o projeto e mando o briefing de entrega.`,
    ],
    es: [
      `{{empresa}}, la previa ya está lista:

{{preview}}

Mírala con calma y dime qué ajustar. Si cierran ahora, los meto en producción esta semana.`,

      `Previa al aire para {{empresa}}:

{{preview}}

El siguiente paso es simple: aprueban la dirección visual y cerramos el alcance. ¿10 minutos de call para confirmar?`,

      `{{empresa}} — enlace de la previa:

{{preview}}

Si encaja, responde “cerrado” y abro el proyecto con el briefing de entrega.`,
    ],
    en: [
      `{{empresa}} — preview is ready:

{{preview}}

Take a look and tell me what to tweak. If you close now, I slot you into production this week.`,

      `Preview live for {{empresa}}:

{{preview}}

Next step is simple: approve the visual direction and we lock scope. 10-min call to confirm?`,

      `{{empresa}} — preview link:

{{preview}}

If it fits, reply “let’s go” and I’ll open the project + delivery briefing.`,
    ],
    de: [
      `{{empresa}}, die Vorschau ist fertig:

{{preview}}

Schauen Sie in Ruhe und sagen Sie, was angepasst werden soll. Bei Closing plane ich Sie diese Woche in die Produktion ein.`,

      `Vorschau live für {{empresa}}:

{{preview}}

Nächster Schritt: visuelle Richtung freigeben und Scope fixieren. 10-Minuten-Call zur Bestätigung?`,

      `{{empresa}} — Vorschau-Link:

{{preview}}

Wenn’s passt, antworten Sie „geschlossen“ — ich öffne das Projekt inkl. Liefer-Briefing.`,
    ],
    fr: [
      `{{empresa}}, la prévisualisation est prête :

{{preview}}

Regardez tranquillement et dites-moi quoi ajuster. Si vous concluez maintenant, je vous mets en production cette semaine.`,

      `Prévisualisation en ligne pour {{empresa}} :

{{preview}}

Étape suivante : valider la direction visuelle et figer le périmètre. Call de 10 min pour confirmer ?`,

      `{{empresa}} — lien de prévisualisation :

{{preview}}

Si ça vous va, répondez « on conclut » et j’ouvre le projet avec le briefing de livraison.`,
    ],
    it: [
      `{{empresa}}, l’anteprima è pronta:

{{preview}}

Guardala con calma e dimmi cosa sistemare. Se chiudete ora, vi inserisco in produzione questa settimana.`,

      `Anteprima online per {{empresa}}:

{{preview}}

Prossimo passo: approvate la direzione visuale e chiudiamo lo scope. Call di 10 minuti per confermare?`,

      `{{empresa}} — link anteprima:

{{preview}}

Se ha senso, rispondete “chiuso” e apro il progetto con il briefing di consegna.`,
    ],
  },
  emailIntro: {
    pt: [
      `Assunto: Prévia em 48h pra {{empresa}} fechar mais contatos

Olá,

Sou da AgencyOS. Analisei a presença digital de {{empresa}} em {{cidade}} ({{segmento}}) e vejo um caminho claro pra um site mais comercial — oferta óbvia, prova social e CTA pra fechar.

Posso enviar uma prévia visual sem compromisso em até 2 dias úteis. Se aprovarem o caminho, partimos direto pro projeto.

Posso seguir?

AgencyOS`,

      `Assunto: {{empresa}} — proposta rápida de site que converte

Olá,

Negócios de {{segmento}} em {{cidade}} que deixam a oferta clara no site respondem mais rápido no comercial.

Montamos uma prévia sob medida em 48h. Se fizer sentido, fechamos escopo e agenda de entrega na mesma semana.

Posso te mandar a prévia?

AgencyOS`,

      `Assunto: Janela aberta: prévia do site de {{empresa}}

Olá,

Tenho uma vaga esta semana pra gerar a prévia de {{empresa}}. Objetivo: página que instigue o visitante a falar com vocês.

Confirma o interesse e eu priorizo {{cidade}}.

AgencyOS`,
    ],
    es: [
      `Asunto: Previa en 48h para que {{empresa}} cierre más contactos

Hola,

Soy de AgencyOS. Revisé la presencia digital de {{empresa}} en {{ciudad}} ({{segmento}}) y veo un camino claro hacia un sitio más comercial — oferta evidente, prueba social y CTA para cerrar.

Puedo enviar una previa visual sin compromiso en 2 días hábiles. Si aprueban la dirección, pasamos directo al proyecto.

¿Sigo?

AgencyOS`,

      `Asunto: {{empresa}} — propuesta rápida de sitio que convierte

Hola,

Los negocios de {{segmento}} en {{ciudad}} que dejan la oferta clara en la web responden más rápido comercialmente.

Armamos una previa a medida en 48h. Si encaja, cerramos alcance y agenda de entrega la misma semana.

¿Te envío la previa?

AgencyOS`,

      `Asunto: Cupo abierto: previa del sitio de {{empresa}}

Hola,

Tengo un cupo esta semana para generar la previa de {{empresa}}. Objetivo: una página que impulse al visitante a contactarlos.

Confirma el interés y priorizo {{ciudad}}.

AgencyOS`,
    ],
    en: [
      `Subject: 48h preview to help {{empresa}} close more leads

Hi,

This is AgencyOS. I reviewed {{empresa}}’s digital presence in {{cidade}} ({{segmento}}) and see a clear path to a more commercial site — sharp offer, proof, CTA that closes.

I can send a no-obligation visual preview within 2 business days. If you approve the direction, we go straight into the project.

Shall I proceed?

AgencyOS`,

      `Subject: {{empresa}} — quick proposal for a converting site

Hi,

{{segmento}} businesses in {{cidade}} that make the offer obvious online get faster sales replies.

We can build a tailored preview in 48h. If it fits, we lock scope and delivery the same week.

Want the preview?

AgencyOS`,

      `Subject: Open slot: website preview for {{empresa}}

Hi,

I have a slot this week to generate {{empresa}}’s preview. Goal: a page that pushes visitors to contact you.

Confirm interest and I’ll prioritize {{cidade}}.

AgencyOS`,
    ],
    de: [
      `Betreff: 48h-Vorschau, damit {{empresa}} mehr Anfragen schließt

Hallo,

hier ist AgencyOS. Ich habe die digitale Präsenz von {{empresa}} in {{cidade}} ({{segmento}}) geprüft — klarer Weg zu einer verkaufsstärkeren Website.

Unverbindliche visuelle Vorschau in 2 Werktagen möglich. Bei Freigabe starten wir direkt das Projekt.

Darf ich starten?

AgencyOS`,

      `Betreff: {{empresa}} — kurzes Angebot für eine converting Website

Hallo,

{{segmento}}-Unternehmen in {{cidade}} mit klarem Angebot online bekommen schnellere Verkaufsantworten.

Maßgeschneiderte Vorschau in 48h. Wenn’s passt, Scope und Lieferung in derselben Woche.

Vorschau senden?

AgencyOS`,

      `Betreff: Freier Slot: Website-Vorschau für {{empresa}}

Hallo,

diese Woche habe ich einen Slot für die Vorschau von {{empresa}}. Ziel: eine Seite, die Besucher zum Kontakt drängt.

Interesse bestätigen — ich priorisiere {{cidade}}.

AgencyOS`,
    ],
    fr: [
      `Objet : Prévisualisation 48h pour aider {{empresa}} à conclure plus

Bonjour,

Ici AgencyOS. J’ai analysé la présence digitale de {{empresa}} à {{cidade}} ({{segmento}}) : voie claire vers un site plus commercial.

Prévisualisation visuelle sans engagement sous 2 jours ouvrés. Si vous validez, on passe directement au projet.

Je lance ?

AgencyOS`,

      `Objet : {{empresa}} — proposition rapide de site qui convertit

Bonjour,

Les acteurs {{segmento}} à {{cidade}} qui rendent l’offre claire en ligne obtiennent des réponses commerciales plus rapides.

Prévisualisation sur mesure en 48h. Si ça matche, on fige le périmètre la même semaine.

Je vous l’envoie ?

AgencyOS`,

      `Objet : Créneau ouvert : prévisualisation du site de {{empresa}}

Bonjour,

J’ai un créneau cette semaine pour la prévisualisation de {{empresa}}. Objectif : une page qui pousse le visiteur à vous contacter.

Confirmez l’intérêt — je priorise {{cidade}}.

AgencyOS`,
    ],
    it: [
      `Oggetto: Anteprima in 48h per far chiudere più contatti a {{empresa}}

Ciao,

sono di AgencyOS. Ho analizzato la presenza digitale di {{empresa}} a {{cidade}} ({{segmento}}) e vedo una strada chiara verso un sito più commerciale.

Posso inviare un’anteprima visuale senza impegno entro 2 giorni lavorativi. Se approvate, partiamo subito col progetto.

Procedo?

AgencyOS`,

      `Oggetto: {{empresa}} — proposta rapida di sito che converte

Ciao,

le aziende di {{segmento}} a {{cidade}} che rendono l’offerta chiara online ottengono risposte commerciali più veloci.

Anteprima su misura in 48h. Se ha senso, chiudiamo scope e consegna nella stessa settimana.

Ti mando l’anteprima?

AgencyOS`,

      `Oggetto: Slot aperto: anteprima del sito di {{empresa}}

Ciao,

questa settimana ho uno slot per generare l’anteprima di {{empresa}}. Obiettivo: una pagina che spinga il visitatore a contattarvi.

Confermate l’interesse e priorizzo {{cidade}}.

AgencyOS`,
    ],
  },
  emailPreview: {
    pt: [
      `Assunto: Prévia pronta — hora de fechar, {{empresa}}

Olá,

Segue a prévia:
{{preview}}

Se o caminho visual fizer sentido, responde este e-mail com “aprovado” que abro o projeto e mando o plano de entrega.

AgencyOS`,

      `Assunto: {{empresa}} — prévia no ar + próximo passo pra fechar

Olá,

Link da prévia:
{{preview}}

Sugestão: 10 minutos de call pra validar e, se fechar, já reservamos a sprint de produção.

Posso te mandar 2 horários?

AgencyOS`,

      `Assunto: Último passo antes de produzir o site de {{empresa}}

Olá,

{{preview}}

Ajuste o que precisar. Quando aprovarem, partimos pro site definitivo nesta semana.

AgencyOS`,
    ],
    es: [
      `Asunto: Previa lista — momento de cerrar, {{empresa}}

Hola,

Aquí va la previa:
{{preview}}

Si la dirección visual encaja, responde “aprobado” y abro el proyecto con el plan de entrega.

AgencyOS`,

      `Asunto: {{empresa}} — previa al aire + siguiente paso para cerrar

Hola,

Enlace:
{{preview}}

Propuesta: call de 10 minutos para validar y, si cierran, reservamos el sprint de producción.

¿Te mando 2 horarios?

AgencyOS`,

      `Asunto: Último paso antes de producir el sitio de {{empresa}}

Hola,

{{preview}}

Ajusta lo necesario. Cuando aprueben, pasamos al sitio definitivo esta semana.

AgencyOS`,
    ],
    en: [
      `Subject: Preview ready — time to close, {{empresa}}

Hi,

Here’s the preview:
{{preview}}

If the visual direction works, reply “approved” and I’ll open the project with the delivery plan.

AgencyOS`,

      `Subject: {{empresa}} — preview live + next step to close

Hi,

Link:
{{preview}}

Suggestion: 10-min call to validate, then we reserve the production sprint if you close.

Want two time slots?

AgencyOS`,

      `Subject: Last step before building {{empresa}}’s site

Hi,

{{preview}}

Tweak whatever you need. Once approved, we move to the final site this week.

AgencyOS`,
    ],
    de: [
      `Betreff: Vorschau fertig — Zeit zum Closing, {{empresa}}

Hallo,

hier die Vorschau:
{{preview}}

Wenn die visuelle Richtung passt, antworten Sie mit „freigegeben“ — ich öffne das Projekt inkl. Lieferplan.

AgencyOS`,

      `Betreff: {{empresa}} — Vorschau live + nächster Closing-Schritt

Hallo,

Link:
{{preview}}

Vorschlag: 10-Minuten-Call zur Freigabe, danach reservieren wir bei Closing den Produktionssprint.

Zwei Zeitslots schicken?

AgencyOS`,

      `Betreff: Letzter Schritt vor der finalen Website von {{empresa}}

Hallo,

{{preview}}

Passen Sie an, was nötig ist. Nach Freigabe starten wir diese Woche die finale Site.

AgencyOS`,
    ],
    fr: [
      `Objet : Prévisualisation prête — moment de conclure, {{empresa}}

Bonjour,

Voici la prévisualisation :
{{preview}}

Si la direction visuelle convient, répondez « approuvé » et j’ouvre le projet avec le plan de livraison.

AgencyOS`,

      `Objet : {{empresa}} — prévisualisation en ligne + étape pour conclure

Bonjour,

Lien :
{{preview}}

Suggestion : call de 10 min pour valider, puis on réserve le sprint de production si vous concluez.

Je vous envoie 2 créneaux ?

AgencyOS`,

      `Objet : Dernière étape avant de produire le site de {{empresa}}

Bonjour,

{{preview}}

Ajustez ce qu’il faut. Dès validation, on passe au site définitif cette semaine.

AgencyOS`,
    ],
    it: [
      `Oggetto: Anteprima pronta — momento di chiudere, {{empresa}}

Ciao,

ecco l’anteprima:
{{preview}}

Se la direzione visuale va bene, rispondete “approvato” e apro il progetto con il piano di consegna.

AgencyOS`,

      `Oggetto: {{empresa}} — anteprima online + prossimo passo per chiudere

Ciao,

Link:
{{preview}}

Proposta: call di 10 minuti per validare e, se chiudete, riserviamo lo sprint di produzione.

Vi mando 2 orari?

AgencyOS`,

      `Oggetto: Ultimo passo prima di produrre il sito di {{empresa}}

Ciao,

{{preview}}

Sistemate ciò che serve. Dopo l’approvazione, passiamo al sito definitivo questa settimana.

AgencyOS`,
    ],
  },
} as const

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'wa-intro',
    channel: 'whatsapp',
    label: 'Abertura persuasiva',
    variations: V.waIntro,
  },
  {
    id: 'wa-value',
    channel: 'whatsapp',
    label: 'Empurrão pra fechar',
    variations: V.waValue,
  },
  {
    id: 'wa-preview',
    channel: 'whatsapp',
    label: 'Prévia + fechamento',
    variations: V.waPreview,
  },
  {
    id: 'email-intro',
    channel: 'email',
    label: 'E-mail de abertura',
    variations: V.emailIntro,
  },
  {
    id: 'email-preview',
    channel: 'email',
    label: 'E-mail com prévia',
    variations: V.emailPreview,
  },
]

export function languageFromCountry(country: string | null | undefined): MsgLang {
  if (!country) return 'pt'
  const normalized = country.trim().toLowerCase()
  const match = PROSPECT_COUNTRIES.find(
    (item) =>
      item.label.toLowerCase() === normalized ||
      item.code.toLowerCase() === normalized ||
      item.osmName.toLowerCase() === normalized,
  )
  if (!match) {
    if (normalized.includes('brasil') || normalized.includes('portugal')) return 'pt'
    if (normalized.includes('espan') || normalized.includes('méxico') || normalized.includes('mexico'))
      return 'es'
    if (normalized.includes('united') || normalized.includes('kingdom') || normalized.includes('estados'))
      return 'en'
    return 'pt'
  }

  const lang = match.language.toLowerCase()
  if (lang.includes('portug')) return 'pt'
  if (lang.includes('espan')) return 'es'
  if (lang.includes('ingl') || lang.includes('english')) return 'en'
  if (lang.includes('alem')) return 'de'
  if (lang.includes('franc')) return 'fr'
  if (lang.includes('ital')) return 'it'
  // Canadá: Inglês / Francês → inglês por padrão
  return 'en'
}

export function getVariationCount(templateId: string, lang: MsgLang) {
  const template = MESSAGE_TEMPLATES.find((item) => item.id === templateId)
  return template?.variations[lang]?.length ?? 0
}

export function getMessageBody(templateId: string, lang: MsgLang, variationIndex: number) {
  const template = MESSAGE_TEMPLATES.find((item) => item.id === templateId) ?? MESSAGE_TEMPLATES[0]
  const list = template.variations[lang] ?? template.variations.pt
  const index = ((variationIndex % list.length) + list.length) % list.length
  return { body: list[index] as string, index, total: list.length, template }
}

export function fillTemplate(
  template: string,
  vars: {
    empresa: string
    cidade?: string | null
    segmento?: string | null
    preview?: string | null
  },
) {
  const cityFallback: Record<MsgLang, string> = {
    pt: 'sua região',
    es: 'su ciudad',
    en: 'your area',
    de: 'Ihrer Region',
    fr: 'votre région',
    it: 'la vostra zona',
  }
  // detect lang heuristically from template tokens already replaced later — use pt fallbacks if unknown
  const cityDefault = vars.cidade || 'sua região'
  const segmentDefault = vars.segmento || 'seu segmento'

  return template
    .replaceAll('{{empresa}}', vars.empresa)
    .replaceAll('{{cidade}}', cityDefault)
    .replaceAll('{{ciudad}}', vars.cidade || cityFallback.es)
    .replaceAll('{{segmento}}', segmentDefault)
    .replaceAll('{{preview}}', vars.preview || '(prévia ainda não gerada)')
}

export function fillTemplateForLang(
  template: string,
  lang: MsgLang,
  vars: {
    empresa: string
    cidade?: string | null
    segmento?: string | null
    preview?: string | null
  },
) {
  const cityFallback: Record<MsgLang, string> = {
    pt: 'sua região',
    es: 'su ciudad',
    en: 'your area',
    de: 'Ihrer Region',
    fr: 'votre région',
    it: 'la vostra zona',
  }
  const segmentFallback: Record<MsgLang, string> = {
    pt: 'seu segmento',
    es: 'su sector',
    en: 'your industry',
    de: 'Ihrer Branche',
    fr: 'votre secteur',
    it: 'il vostro settore',
  }
  const previewFallback: Record<MsgLang, string> = {
    pt: '(prévia ainda não gerada)',
    es: '(previa aún no generada)',
    en: '(preview not generated yet)',
    de: '(Vorschau noch nicht erstellt)',
    fr: '(prévisualisation pas encore générée)',
    it: '(anteprima non ancora generata)',
  }

  return template
    .replaceAll('{{empresa}}', vars.empresa)
    .replaceAll('{{cidade}}', vars.cidade || cityFallback[lang])
    .replaceAll('{{ciudad}}', vars.cidade || cityFallback[lang])
    .replaceAll('{{segmento}}', vars.segmento || segmentFallback[lang])
    .replaceAll('{{preview}}', vars.preview || previewFallback[lang])
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48)
}

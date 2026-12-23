/**
 * Teste de nível: perguntas originais de gramática e vocabulário, do A1 ao C1.
 * A primeira opção é sempre a correta; a tela embaralha.
 */
export type Cefr = "A1" | "A2" | "B1" | "B2" | "C1";
export interface PlacementItem { q: string; o: [string, string, string]; ex: string }
export type PlacementBank = Record<Cefr, PlacementItem[]>;

export const CEFR: readonly Cefr[] = ["A1", "A2", "B1", "B2", "C1"];

const EN: PlacementBank = {
  A1: [
    { q: "My name ___ Ana and I'm from Brazil.", o: ["is", "are", "am"], ex: "“My name” é it, então usa is." },
    { q: "How much ___ this coffee?", o: ["is", "are", "does"], ex: "How much is + uma coisa só." },
    { q: "I ___ in Toronto with my family.", o: ["live", "lives", "living"], ex: "Com I, o verbo no presente não leva -s." },
    { q: "Excuse me, ___ is the washroom?", o: ["where", "when", "who"], ex: "Where pergunta o lugar." },
  ],
  A2: [
    { q: "Last winter we ___ to Banff by bus.", o: ["went", "go", "have gone"], ex: "“Last winter” é tempo terminado: passado simples." },
    { q: "The pharmacy is ___ the bank and the library.", o: ["between", "through", "into"], ex: "Between = entre duas coisas." },
    { q: "This apartment is ___ than the other one.", o: ["cheaper", "more cheap", "cheapest"], ex: "Adjetivo curto faz o comparativo com -er." },
    { q: "I can't talk right now. I ___ dinner.", o: ["'m making", "make", "made"], ex: "Ação acontecendo agora: am + -ing." },
  ],
  B1: [
    { q: "I ___ in Canada since 2024.", o: ["have lived", "live", "lived"], ex: "Começou no passado e continua: have + particípio com since." },
    { q: "If it snows tomorrow, we ___ from home.", o: ["'ll work", "would work", "worked"], ex: "Condição real no futuro: if + presente, will + verbo." },
    { q: "The landlord told me ___ smoke in the unit.", o: ["not to", "don't", "no"], ex: "Ordem indireta negativa: told me not to + verbo." },
    { q: "I'm looking forward to ___ you.", o: ["meeting", "meet", "met"], ex: "“Look forward to” pede verbo com -ing." },
  ],
  B2: [
    { q: "If I had known about the deadline, I ___ earlier.", o: ["would have applied", "would apply", "had applied"], ex: "Hipótese sobre o passado: would have + particípio." },
    { q: "The forms must ___ by Friday.", o: ["be submitted", "submit", "be submitting"], ex: "Voz passiva depois de must: be + particípio." },
    { q: "She asked me whether I ___ my SIN yet.", o: ["had received", "had I received", "did receive"], ex: "Pergunta indireta não inverte e recua um tempo: had received." },
    { q: "___ the heavy traffic, we arrived on time.", o: ["Despite", "Although", "Even"], ex: "Despite + substantivo; although pede uma oração." },
  ],
  C1: [
    { q: "Not only ___ late, but he also forgot the documents.", o: ["did he arrive", "he arrived", "he did arrive"], ex: "Depois de “Not only” no início, há inversão: did he arrive." },
    { q: "Had I ___ about the change, I would have called.", o: ["known", "knew", "know"], ex: "“Had I known” equivale a “If I had known”." },
    { q: "The deal fell ___ because of a lack of funding.", o: ["through", "out", "off"], ex: "Fall through = não se concretizar." },
    { q: "Her argument was so ___ that nobody questioned it.", o: ["compelling", "compelled", "compulsive"], ex: "Compelling = convincente." },
  ],
};

const FR: PlacementBank = {
  A1: [
    { q: "Je ___ brésilienne.", o: ["suis", "ai", "est"], ex: "Nacionalidade usa être: je suis." },
    { q: "Nous ___ deux enfants.", o: ["avons", "sommes", "ont"], ex: "Ter = avoir: nous avons." },
    { q: "Excusez-moi, où ___ les toilettes?", o: ["sont", "est", "ont"], ex: "“Les toilettes” é plural: sont." },
    { q: "Je n'ai pas ___ voiture.", o: ["de", "une", "la"], ex: "Na negativa, un/une vira de." },
  ],
  A2: [
    { q: "Hier, nous ___ allés à l'épicerie.", o: ["sommes", "avons", "allons"], ex: "Aller forma o passé composé com être." },
    { q: "Demain, il ___ neiger.", o: ["va", "vais", "allez"], ex: "Futuro próximo: aller + infinitivo. Il va." },
    { q: "Mon appartement est plus grand ___ le tien.", o: ["que", "de", "comme"], ex: "Comparativo: plus… que." },
    { q: "Je ___ lève à six heures.", o: ["me", "se", "te"], ex: "Verbo pronominal com je: je me lève." },
  ],
  B1: [
    { q: "Avant, je ___ toujours l'autobus de sept heures.", o: ["prenais", "prendrai", "prendrais"], ex: "Hábito no passado: imparfait." },
    { q: "Tu vas à Ottawa? Oui, j'___ vais demain.", o: ["y", "en", "le"], ex: "Y substitui à + lugar." },
    { q: "C'est la collègue ___ m'a aidée.", o: ["qui", "que", "dont"], ex: "Qui é o sujeito de “m'a aidée”." },
    { q: "J'habite à Montréal ___ deux ans.", o: ["depuis", "pendant", "il y a"], ex: "Situação que continua: presente + depuis." },
  ],
  B2: [
    { q: "Il faut que vous ___ ce formulaire avant vendredi.", o: ["remplissiez", "remplissez", "remplirez"], ex: "“Il faut que” pede subjonctif." },
    { q: "Si j'avais su, je ___ plus tôt.", o: ["serais venu", "viendrais", "étais venu"], ex: "Hipótese no passado: conditionnel passé." },
    { q: "C'est le dossier ___ je vous ai parlé.", o: ["dont", "que", "où"], ex: "Parler de quelque chose → dont." },
    { q: "___ le froid, nous sommes sortis.", o: ["Malgré", "Bien que", "Même si"], ex: "Malgré + substantivo; bien que e même si pedem oração." },
  ],
  C1: [
    { q: "Il est parti sans que je m'en ___.", o: ["aperçoive", "aperçois", "apercevrai"], ex: "“Sans que” pede subjonctif." },
    { q: "Quoi qu'il ___, nous respecterons l'échéance.", o: ["arrive", "arrivera", "arriverait"], ex: "“Quoi que” + subjonctif: quoi qu'il arrive." },
    { q: "Les lettres que j'ai ___ sont sur ton bureau.", o: ["écrites", "écrit", "écrire"], ex: "Objeto direto antes do verbo: o particípio concorda com “les lettres”." },
    { q: "Faute ___ candidats, le poste reste vacant.", o: ["de", "des", "à"], ex: "Faute de = por falta de." },
  ],
};

export const NIVEL: Record<"en" | "fr", PlacementBank> = { en: EN, fr: FR };

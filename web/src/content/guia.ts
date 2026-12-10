/**
 * Guia canadense: como os canadenses realmente falam e escrevem.
 * Inglês do Canadá (EN) e francês do Québec (FR). Cada item:
 *   say  – a forma usada no Canadá (é a que o app fala em voz alta);
 *   pt   – tradução;
 *   note – explicação curta (opcional);
 *   x    – forma que soa estrangeira/menos natural no Canadá (vira pergunta do teste).
 */
export interface GuideItem { say: string; pt: string; note?: string; x?: string }
export interface GuideTopic {
  id: string;
  t: string;
  d: string;
  /** Regras e costumes em tópicos curtos (português). */
  pts: string[];
  items: GuideItem[];
}

const EN: GuideTopic[] = [
  {
    id: "spell", t: "Ortografia canadense", d: "Colour, centre, cheque, travelled: a mistura de britânico e americano que o Canadá usa.",
    pts: [
      "O Canadá escreve <b>-our</b> como os britânicos: colour, favourite, neighbour, labour, honour.",
      "Usa <b>-re</b> em palavras como centre, theatre, metre, litre, fibre.",
      "Dobra o <b>l</b> antes de sufixo: travelled, cancelled, labelled, counsellor, jewellery.",
      "Mas usa <b>-ize</b> como os americanos: organize, realize, apologize; e analyze, paralyze.",
      "Usa a forma americana em tire (pneu), curb (meio-fio), program, aluminum e mom.",
      "Substantivo e verbo mudam: a <b>licence</b> / to license; a <b>practice</b> / to practise; <b>defence</b>, offence.",
      "Nas provas CELPIP e IELTS as duas ortografias valem. O que conta é <b>não misturar</b>: escolha a canadense e use sempre.",
    ],
    items: [
      { say: "What's your favourite colour?", pt: "Qual é a sua cor favorita?", note: "favourite e colour com -our.", x: "What's your favorite color?" },
      { say: "Meet me at the community centre.", pt: "Me encontre no centro comunitário.", note: "centre com -re.", x: "Meet me at the community center." },
      { say: "I paid the rent by cheque.", pt: "Paguei o aluguel com cheque.", note: "cheque, não check, para o cheque bancário.", x: "I paid the rent by check." },
      { say: "I need to renew my driver's licence.", pt: "Preciso renovar minha carteira de motorista.", note: "licence é o substantivo; license é o verbo.", x: "I need to renew my driver's license." },
      { say: "We travelled to Halifax last summer.", pt: "Viajamos para Halifax no verão passado.", note: "travelled com dois l.", x: "We traveled to Halifax last summer." },
      { say: "The meeting was cancelled.", pt: "A reunião foi cancelada.", x: "The meeting was canceled." },
      { say: "I need new winter tires.", pt: "Preciso de pneus de inverno novos.", note: "No Canadá é tire, como nos EUA (tyre é britânico).", x: "I need new winter tyres." },
      { say: "I applied to a two-year college program.", pt: "Me inscrevi num curso técnico de dois anos.", note: "program, não programme.", x: "I applied to a two-year college programme." },
      { say: "I realize I made a mistake. I apologize.", pt: "Percebo que errei. Peço desculpas.", note: "-ize, como nos EUA.", x: "I realise I made a mistake. I apologise." },
      { say: "My neighbour is a nurse at the hospital.", pt: "Minha vizinha é enfermeira no hospital.", x: "My neighbor is a nurse at the hospital." },
    ],
  },
  {
    id: "vocab", t: "Palavras do dia a dia", d: "Washroom, toque, loonie, double-double: o vocabulário que você ouve na rua.",
    pts: [
      "<b>Washroom</b> é o banheiro em lugares públicos. Bathroom é mais para o de casa.",
      "<b>Loonie</b> é a moeda de 1 dólar (tem um pássaro loon) e <b>toonie</b> a de 2 dólares.",
      "<b>Tim Hortons</b> (ou Timmies) é a cafeteria nacional; <b>double-double</b> é café com dois cremes e dois açúcares.",
      "<b>Toque</b> é o gorro de lã de inverno.",
      "<b>Pop</b> é refrigerante na maior parte do país.",
      "<b>Hydro</b> é a conta de luz em Ontário, no Québec, na Colúmbia Britânica e em Manitoba (a energia vem de hidrelétricas).",
      "Escola se conta em <b>grades</b>: grade 9 equivale ao 9º ano.",
      "Documentos que você vai ouvir todo dia: <b>SIN</b> (número de seguro social, para trabalhar), <b>health card</b> (cartão de saúde da província) e <b>postal code</b> (formato A1A 1A1).",
    ],
    items: [
      { say: "Excuse me, where's the washroom?", pt: "Com licença, onde fica o banheiro?", note: "Em loja, restaurante ou escritório, diga washroom.", x: "Excuse me, where's the restroom?" },
      { say: "Can I get a medium double-double, please?", pt: "Me vê um café médio com dois cremes e dois açúcares, por favor?", note: "Pedido clássico no Tim Hortons." },
      { say: "Do you have a loonie for the shopping cart?", pt: "Você tem uma moeda de 1 dólar para o carrinho?", note: "Muitos supermercados pedem uma moeda para liberar o carrinho." },
      { say: "It's freezing. Don't forget your toque.", pt: "Está congelando. Não esqueça o gorro.", x: "It's freezing. Don't forget your beanie." },
      { say: "Do you want a pop with your meal?", pt: "Quer um refrigerante com a refeição?", x: "Do you want a soda with your meal?" },
      { say: "The hydro bill is due on Friday.", pt: "A conta de luz vence na sexta.", x: "The electricity bill is due on Friday." },
      { say: "My son is in grade nine.", pt: "Meu filho está no 9º ano.", x: "My son is in ninth year." },
      { say: "You'll need your SIN to start working.", pt: "Você vai precisar do seu SIN para começar a trabalhar.", note: "Fala-se S-I-N, letra por letra, ou 'sin'." },
      { say: "What's your postal code?", pt: "Qual é o seu código postal?", note: "No Canadá é postal code; zip code é dos EUA.", x: "What's your zip code?" },
      { say: "I'm just going to grab a coffee at Timmies.", pt: "Vou só pegar um café no Tim Hortons.", note: "Timmies é o apelido carinhoso do Tim Hortons." },
      { say: "Park in the parkade under the building.", pt: "Estacione no estacionamento coberto embaixo do prédio.", note: "Parkade é comum no oeste (Alberta, BC). Em Ontário se diz parking garage." },
      { say: "I have to write my test on Monday.", pt: "Tenho prova na segunda.", note: "No Canadá, estudantes 'write' uma prova; nos EUA, 'take'.", x: "I have to take my test on Monday." },
    ],
  },
  {
    id: "polite", t: "Educação à canadense", d: "Sorry, no worries, you bet: como ser gentil e indireto como um local.",
    pts: [
      "Canadenses dizem <b>sorry</b> o tempo todo: para pedir passagem, chamar atenção ou quando alguém esbarra neles.",
      "Pedidos são <b>indiretos</b>: “Would you mind…?”, “I was wondering if…”, “Could I just…?”. Ordens diretas soam rudes.",
      "Para responder a um obrigado: <b>no worries</b>, <b>no problem</b> ou <b>you bet</b>. “You're welcome” também serve, mas é mais formal.",
      "Discordar é suave: “I see your point, but…”, “That's a good question.”",
      "Agradeça ao motorista quando desce do ônibus, segure a porta para quem vem atrás e respeite a fila (lineup).",
      "Conversa fiada (small talk) quase sempre começa pelo <b>clima</b>.",
      "<b>Eh</b> no fim da frase pede concordância (“Nice day, eh?”). Entenda, mas não force: soa caricato vindo de estrangeiro.",
    ],
    items: [
      { say: "Sorry, could I just squeeze by?", pt: "Desculpe, posso passar?", note: "Sorry aqui é só um 'com licença'.", x: "Move, please." },
      { say: "Would you mind sending me that file?", pt: "Você se importaria de me mandar aquele arquivo?", x: "Send me that file." },
      { say: "I was wondering if I could leave a bit early today.", pt: "Queria saber se posso sair um pouco mais cedo hoje.", note: "Pedido indireto, ideal para falar com o chefe.", x: "I want to leave early today." },
      { say: "No worries!", pt: "Imagina! / Sem problemas!", note: "Resposta comum a sorry ou thank you." },
      { say: "You bet!", pt: "Claro! / Por nada!", note: "Muito usado nas pradarias e no interior." },
      { say: "Thanks, have a good one!", pt: "Obrigado, tenha um bom dia!", note: "Ótimo para sair de loja ou descer do ônibus." },
      { say: "Cold enough for you?", pt: "Frio o bastante pra você?", note: "Brincadeira clássica de small talk no inverno." },
      { say: "Sorry, are you in line?", pt: "Desculpe, você está na fila?", note: "Lineup e line são as palavras para fila.", x: "Sorry, are you in the queue?" },
      { say: "I see your point, but I'm not sure that'll work.", pt: "Entendo seu ponto, mas não sei se vai dar certo.", x: "No, that's wrong." },
      { say: "Sorry to bother you, do you have a minute?", pt: "Desculpe incomodar, você tem um minuto?" },
    ],
  },
  {
    id: "email", t: "E-mails de trabalho", d: "Hi Sarah, just following up: o tom amigável e direto dos e-mails canadenses.",
    pts: [
      "Use o <b>primeiro nome</b>, até com o chefe: “Hi Sarah,” é o padrão. “Dear Sir or Madam” só em carta formal para quem você não conhece.",
      "Abra com uma frase curta e simpática: “Hope you're doing well.” ou “Hope you had a great weekend.”",
      "Vá direto ao ponto em 2 a 4 parágrafos curtos. Pedidos sempre suaves: “Would you be able to…?”",
      "Para cobrar sem pressionar: <b>“Just following up on…”</b> ou <b>“Just checking in on…”</b>.",
      "Feche com “Thanks so much,” ou “Thanks,” e assine “Best,” ou “Cheers,” e o seu nome.",
      "Evite frases traduzidas do português ou de outros países, como “Kindly do the needful” ou “I'm writing you to inform that”.",
      "Datas por extenso evitam confusão: “Friday, December 11” em vez de 11/12.",
    ],
    items: [
      { say: "Hi Sarah,", pt: "Oi, Sarah,", note: "Saudação padrão, até para gerentes.", x: "Dear Mrs. Sarah," },
      { say: "Hope you're doing well.", pt: "Espero que você esteja bem.", x: "I hope this email finds you in perfect health." },
      { say: "Just following up on my email from last week.", pt: "Só retomando meu e-mail da semana passada.", note: "Forma educada de cobrar uma resposta.", x: "Why didn't you answer my email?" },
      { say: "Would you be able to send me the report by Thursday?", pt: "Você conseguiria me mandar o relatório até quinta?", x: "Kindly send me the report by Thursday." },
      { say: "I've attached my resume for your review.", pt: "Anexei meu currículo para sua análise.", note: "No Canadá se diz resume (ou résumé); CV é mais usado na área acadêmica." },
      { say: "Let me know if you have any questions.", pt: "Qualquer dúvida, me avise." },
      { say: "Thanks so much for your help!", pt: "Muito obrigado pela ajuda!" },
      { say: "Best, Ana", pt: "Abraços, Ana", note: "Best, Thanks ou Cheers são despedidas comuns.", x: "Kisses, Ana" },
      { say: "I'll be out of the office until Monday, January 4.", pt: "Estarei fora do escritório até segunda, 4 de janeiro." },
      { say: "Happy to help!", pt: "Fico feliz em ajudar!" },
    ],
  },
  {
    id: "phone", t: "Telefone e atendimento", d: "Ligar para o banco, a clínica ou o governo sem travar.",
    pts: [
      "Diga logo o motivo: “Hi, I'm calling about…”.",
      "Esteja pronto para soletrar nome, endereço e código postal. Use palavras de apoio: “B as in Bravo”.",
      "Códigos postais se falam letra e número: M5V 2T6 = “M five V, two T six”.",
      "Para não perder a linha, peça um número de referência (reference number) e o nome do atendente.",
      "Serviços federais atendem em inglês e francês: “Press 1 for English, pour le français, appuyez sur le 2.”",
    ],
    items: [
      { say: "Hi, I'm calling about my Canada Child Benefit.", pt: "Oi, estou ligando sobre meu auxílio para filhos (CCB)." },
      { say: "Could you spell that for me, please?", pt: "Pode soletrar para mim, por favor?" },
      { say: "My last name is Souza. S as in Sam, O, U, Z as in zebra, A.", pt: "Meu sobrenome é Souza. S de Sam, O, U, Z de zebra, A.", note: "Canadenses falam a letra Z como 'zed', não 'zee'." },
      { say: "My postal code is M5V 2T6.", pt: "Meu código postal é M5V 2T6.", note: "Fale: M five V, two T six." },
      { say: "Sorry, you're breaking up. Could you repeat that?", pt: "Desculpe, a ligação está cortando. Pode repetir?" },
      { say: "Is there a reference number for this call?", pt: "Tem um número de protocolo para esta ligação?", x: "Can you give me the protocol number?" },
      { say: "I'd like to book an appointment, please.", pt: "Gostaria de marcar uma consulta, por favor.", x: "I want to mark a consultation." },
      { say: "Could I speak with someone in French?", pt: "Posso falar com alguém em francês?" },
    ],
  },
  {
    id: "money", t: "Dinheiro, impostos e gorjeta", d: "Preço sem imposto, HST, gorjeta de 15% a 20% e o fim da moeda de 1 centavo.",
    pts: [
      "O preço na etiqueta <b>não inclui imposto</b>. Ele é somado no caixa.",
      "<b>GST</b> federal de 5% em todo o país. Algumas províncias juntam tudo num <b>HST</b> (Ontário 13%; New Brunswick, Newfoundland e PEI 15%; Nova Scotia 14%). Outras cobram um imposto provincial à parte: <b>PST</b> na BC, em Saskatchewan e em Manitoba, <b>QST</b> no Québec (9,975%). As taxas mudam: confira a da sua província.",
      "Gorjeta (tip) em restaurante, bar, táxi e cabeleireiro: <b>15% a 20%</b> sobre o valor antes do imposto. A maquininha sugere as porcentagens.",
      "Não existe mais moeda de 1 centavo (desde 2013): em dinheiro, o total é arredondado para 5 centavos. No cartão vale o valor exato.",
      "<b>Interac e-Transfer</b> é como o Pix: transferência por e-mail ou celular. <b>Tap</b> é pagar por aproximação.",
      "Declaração de imposto (tax return) até <b>30 de abril</b>. Você recebe do empregador o formulário <b>T4</b>.",
      "Poupanças com vantagem fiscal: <b>TFSA</b> (rendimento livre de imposto) e <b>RRSP</b> (aposentadoria).",
    ],
    items: [
      { say: "Does the price include tax?", pt: "O preço inclui imposto?" },
      { say: "Can I get the bill, please?", pt: "Pode trazer a conta, por favor?", note: "No Canadá se diz bill; check é mais americano.", x: "Can I get the check, please?" },
      { say: "Debit or credit?", pt: "Débito ou crédito?" },
      { say: "Can I just tap?", pt: "Posso pagar por aproximação?" },
      { say: "I'll send you an e-Transfer for my half.", pt: "Vou te mandar um e-Transfer com a minha metade." },
      { say: "Do you want cash back?", pt: "Quer sacar dinheiro junto com a compra?", note: "Pergunta comum no débito." },
      { say: "Is the tip included?", pt: "A gorjeta está incluída?" },
      { say: "I need my T4 to file my taxes.", pt: "Preciso do meu T4 para declarar o imposto." },
      { say: "That comes to twenty-two fifty with tax.", pt: "Dá vinte e dois e cinquenta com imposto.", note: "Preços se falam em pares: twenty-two fifty = $22.50." },
    ],
  },
  {
    id: "units", t: "Datas, horas e medidas", d: "Metric com um pé nos EUA: °C e km, mas altura em feet e peso em pounds.",
    pts: [
      "O sistema oficial é o <b>métrico</b>: km/h, °C, litros, kg no rótulo.",
      "Na conversa, muita gente diz a <b>altura em feet e inches</b> e o <b>peso em pounds</b>. No mercado, carne e frutas costumam ter preço por pound (lb) também.",
      "Inverno se fala em graus negativos: “It's minus twenty with the windchill.”",
      "No inglês canadense a hora é de 12 horas: 3:30 p.m. Horário de 24 h aparece em transporte e no Québec.",
      "Datas numéricas confundem (11/12 pode ser 11 de dezembro ou 12 de novembro). O governo usa <b>AAAA-MM-DD</b> (2026-12-11). Em texto, escreva por extenso: December 11, 2026.",
      "Endereço com apartamento: “Unit 4, 123 Main Street” ou “4-123 Main St.”. Telefone: (416) 555-0123.",
    ],
    items: [
      { say: "It's minus twenty with the windchill.", pt: "Está menos vinte com a sensação térmica." },
      { say: "I'm five foot six.", pt: "Tenho cerca de 1,68 m.", note: "Altura costuma ser dita em feet e inches." },
      { say: "The speed limit is a hundred on the highway.", pt: "O limite é 100 na rodovia.", note: "100 km/h, sem dizer a unidade." },
      { say: "The appointment is at 3:30 p.m. on Friday, December 11.", pt: "A consulta é às 15h30 de sexta, 11 de dezembro." },
      { say: "Please write the date as year, month, day.", pt: "Por favor, escreva a data como ano, mês, dia." },
      { say: "I live in unit four, one twenty-three Main Street.", pt: "Moro no apartamento 4, Main Street 123.", note: "O número do apartamento vem antes do número da rua." },
      { say: "It's about a twenty-minute drive.", pt: "É uns vinte minutos de carro.", note: "Distâncias muitas vezes são ditas em tempo de carro." },
    ],
  },
];

const FR: GuideTopic[] = [
  {
    id: "tu", t: "Tu ou vous no Québec", d: "O tutoiement é a regra, mas o vous ainda tem lugar.",
    pts: [
      "No Québec, o <b>tu</b> é usado muito mais cedo do que na França: com colegas, vizinhos, no comércio e até com o chefe.",
      "Use <b>vous</b> com pessoas mais velhas, no primeiro contato formal, com funcionários do governo e em entrevistas de emprego, até a pessoa propor o tu.",
      "<b>Allô</b> serve como “oi”, não só ao telefone. Em Montreal você vai ouvir “<b>Bonjour-Hi</b>” no comércio: responda em francês para continuar em francês.",
      "Para “de nada”, o québécois diz <b>Bienvenue</b> (na França é “de rien”).",
      "Despedidas: <b>Bonne journée</b>, <b>Bonne soirée</b>, <b>Bonne fin de semaine</b>.",
    ],
    items: [
      { say: "Allô, ça va?", pt: "Oi, tudo bem?", note: "Allô é cumprimento comum no Québec." },
      { say: "On peut se tutoyer?", pt: "Podemos nos tratar por você (tu)?", note: "Pergunta educada para passar do vous ao tu." },
      { say: "Merci beaucoup! — Bienvenue!", pt: "Muito obrigado! — De nada!", x: "Merci beaucoup! — De rien, monsieur!" },
      { say: "Bonne fin de semaine!", pt: "Bom fim de semana!", x: "Bon week-end!" },
      { say: "Bonjour, comment allez-vous?", pt: "Bom dia, como vai o senhor / a senhora?", note: "Vous: para o primeiro contato formal." },
      { say: "Tu travailles dans quel domaine?", pt: "Você trabalha em que área?", note: "Pergunta comum entre colegas, já no tu." },
      { say: "Bonjour! En français, s'il vous plaît.", pt: "Bom dia! Em francês, por favor.", note: "Resposta a “Bonjour-Hi” quando você quer praticar francês." },
    ],
  },
  {
    id: "vocab", t: "Vocabulário québécois", d: "Dépanneur, magasiner, souper, tuque: as palavras do dia a dia no Québec.",
    pts: [
      "As refeições mudam de nome: <b>déjeuner</b> é o café da manhã, <b>dîner</b> o almoço e <b>souper</b> o jantar.",
      "<b>Dépanneur</b> (ou dep) é a loja de conveniência da esquina.",
      "<b>Magasiner</b> é fazer compras; <b>faire l'épicerie</b>, ir ao supermercado.",
      "<b>Fin de semaine</b> é o fim de semana; <b>courriel</b>, o e-mail; <b>stationnement</b>, o estacionamento; <b>cellulaire</b>, o celular.",
      "<b>Char</b> é carro na fala informal (no texto, use voiture). <b>Chum</b> é namorado ou amigo, <b>blonde</b> é namorada.",
      "Expressões: <b>c'est le fun</b> (é legal), <b>c'est plate</b> (é chato), <b>pantoute</b> (de jeito nenhum), <b>tiguidou</b> (beleza).",
      "Educação: <b>CPE</b> e garderie (creche), <b>cégep</b> (pré-universitário e técnico depois do secundário).",
    ],
    items: [
      { say: "Je vais au dépanneur acheter du lait.", pt: "Vou na conveniência comprar leite." },
      { say: "On soupe à six heures.", pt: "Jantamos às seis.", note: "Souper = jantar. Dîner = almoço.", x: "On dîne à six heures du soir." },
      { say: "Je vais magasiner samedi.", pt: "Vou fazer compras no sábado.", x: "Je vais faire du shopping samedi." },
      { say: "Envoie-moi un courriel.", pt: "Me manda um e-mail.", x: "Envoie-moi un mail." },
      { say: "Il fait frette! Mets ta tuque.", pt: "Está um frio danado! Põe o gorro.", note: "Frette = muito frio, na fala informal." },
      { say: "Où est le stationnement?", pt: "Onde fica o estacionamento?", x: "Où est le parking?" },
      { say: "C'est vraiment le fun, ici!", pt: "É muito legal aqui!" },
      { say: "Mon chum travaille de nuit.", pt: "Meu namorado trabalha à noite." },
      { say: "Ma fille commence au cégep en août.", pt: "Minha filha começa no cégep em agosto." },
      { say: "As-tu ton cellulaire?", pt: "Você está com seu celular?", x: "As-tu ton portable?" },
      { say: "Je dois faire l'épicerie après le travail.", pt: "Preciso ir ao mercado depois do trabalho." },
    ],
  },
  {
    id: "tu-q", t: "Perguntas com -tu e fala informal", d: "Tu veux-tu? C'est-tu loin? Entenda como os quebequenses perguntam.",
    pts: [
      "Na fala informal, o québécois cria perguntas de sim ou não com <b>-tu</b> depois do verbo: “C'est-tu loin?” = “É longe?”.",
      "Funciona até com tu: “Tu veux-tu un café?” = “Você quer um café?”.",
      "É coloquial: <b>entenda</b>, mas em prova (TEF/TCF) e no trabalho use “Est-ce que…?” ou a inversão.",
      "Outras marcas da fala: <b>moé/toé</b> (moi/toi), <b>icitte</b> (ici), <b>pis</b> (puis, e então), <b>ben</b> (bien).",
    ],
    items: [
      { say: "C'est-tu loin d'ici?", pt: "É longe daqui?", note: "Informal. Na prova: Est-ce que c'est loin d'ici?" },
      { say: "Tu veux-tu un café?", pt: "Você quer um café?", note: "Informal. Formal: Voulez-vous un café?" },
      { say: "Est-ce que le bureau est ouvert le samedi?", pt: "O escritório abre aos sábados?", note: "Forma neutra, boa para tudo." },
      { say: "Ça marche-tu?", pt: "Está funcionando? / Pode ser?" },
      { say: "Pis, comment ça s'est passé?", pt: "E aí, como foi?" },
      { say: "Ben oui, c'est correct.", pt: "Claro, tudo bem.", note: "C'est correct = está tudo bem (no Québec)." },
    ],
  },
  {
    id: "pron", t: "Sotaque do Québec", d: "Tsu dzis: o som que mais surpreende quem chega.",
    pts: [
      "<b>T</b> e <b>D</b> antes de <b>i</b> e <b>u</b> viram <b>ts</b> e <b>dz</b>: “tu dis” soa “tsu dzis”, “petit” soa “p'tsi”, “mardi” soa “mardzi”.",
      "Vogais longas viram ditongos: “père” pode soar “paère”, “fête” soa “faète”.",
      "O <b>i</b>, <b>u</b> e <b>ou</b> em sílaba fechada ficam mais abertos: “petite” soa quase “p'tsitte”.",
      "Você não precisa imitar o sotaque: o francês internacional é entendido e aceito no TEF/TCF. O importante é <b>entender</b>.",
    ],
    items: [
      { say: "Tu dis que c'est mardi?", pt: "Você diz que é terça?", note: "Ouça o ts e o dz: tsu dzis… mardzi." },
      { say: "C'est un petit dépanneur.", pt: "É uma conveniência pequena.", note: "petit soa p'tsi." },
      { say: "Il est parti tout de suite.", pt: "Ele saiu na hora.", note: "parti soa partsi; tout de suite soa tout'suite." },
      { say: "Ma mère fête ses soixante ans.", pt: "Minha mãe faz sessenta anos." },
      { say: "Je suis tannée de l'hiver.", pt: "Estou cansada do inverno.", note: "Tanné(e) = farto, cansado de algo." },
    ],
  },
  {
    id: "courriel", t: "Courriel formel", d: "Bonjour Madame Tremblay, au plaisir: e-mails profissionais no Québec.",
    pts: [
      "Abra com <b>Bonjour Madame Tremblay,</b> ou <b>Bonjour Monsieur Gagnon,</b>. Entre colegas: <b>Bonjour Julie,</b>.",
      "“Cher Monsieur” soa francês da França e mais distante. “Salut” só com quem você já trata por tu.",
      "Frases úteis: <b>Je fais suite à…</b> (dando seguimento a), <b>Pourriez-vous me confirmer…</b>, <b>Je vous remercie à l'avance</b>.",
      "Fechamentos comuns: <b>Cordialement,</b> <b>Merci et bonne journée,</b> e o bem québécois <b>Au plaisir,</b>.",
      "Lei 96: no Québec, empresas e governo se comunicam em francês. Saber escrever um courriel correto conta muito na entrevista.",
    ],
    items: [
      { say: "Bonjour Madame Tremblay,", pt: "Bom dia, senhora Tremblay,", x: "Chère Madame," },
      { say: "J'espère que vous allez bien.", pt: "Espero que esteja bem." },
      { say: "Je fais suite à notre conversation de mardi.", pt: "Dando seguimento à nossa conversa de terça." },
      { say: "Pourriez-vous me confirmer la date de l'entrevue?", pt: "Poderia me confirmar a data da entrevista?", note: "Entrevue = entrevista de emprego no Québec.", x: "Pourriez-vous me confirmer la date de l'interview?" },
      { say: "Vous trouverez mon CV en pièce jointe.", pt: "Segue meu currículo em anexo." },
      { say: "Je vous remercie à l'avance.", pt: "Agradeço desde já." },
      { say: "Au plaisir,", pt: "Até breve, / Abraço,", note: "Despedida cordial típica do Québec." },
      { say: "Cordialement, Ana Souza", pt: "Atenciosamente, Ana Souza" },
    ],
  },
  {
    id: "typo", t: "Números, preços e datas", d: "12,50 $, 13 h 30, le 11 décembre: a escrita do francês no Canadá.",
    pts: [
      "Preço: o símbolo vem <b>depois</b>, com espaço, e o decimal é vírgula: <b>12,50 $</b>.",
      "Milhar com espaço: <b>1 500 $</b>. Porcentagem também com espaço: <b>15 %</b>.",
      "Hora em 24 h com <b>h</b>: <b>13 h 30</b>, <b>9 h</b>.",
      "Data: <b>le 11 décembre 2026</b>, com mês e dia da semana em minúscula.",
      "Antes dos dois-pontos e dentro das aspas <b>« »</b> vai espaço. No Québec, antes de <b>; ! ?</b> normalmente <b>não</b> se põe espaço (diferente da França).",
      "Endereço: <b>123, rue Sainte-Catherine Ouest</b> (vírgula depois do número, rue em minúscula).",
    ],
    items: [
      { say: "Ça coûte douze dollars cinquante, taxes en sus.", pt: "Custa doze e cinquenta, mais impostos.", note: "Escrito: 12,50 $. Taxes en sus = impostos à parte." },
      { say: "Le rendez-vous est à treize heures trente.", pt: "A consulta é às 13h30.", note: "Escrito: 13 h 30." },
      { say: "Nous sommes le vendredi 11 décembre.", pt: "Hoje é sexta-feira, 11 de dezembro." },
      { say: "J'habite au 123, rue Sainte-Catherine Ouest.", pt: "Moro na rua Sainte-Catherine Oeste, 123." },
      { say: "Le loyer est de mille cinq cents dollars par mois.", pt: "O aluguel é 1 500 dólares por mês." },
      { say: "Mon code postal est H2X 1Y4.", pt: "Meu código postal é H2X 1Y4.", note: "No Québec os códigos começam com G, H ou J." },
    ],
  },
  {
    id: "oqlf", t: "Francês no trabalho e a Lei 96", d: "Courriel, clavarder, infolettre: as palavras que o Québec criou para evitar o inglês.",
    pts: [
      "O francês é a língua oficial do Québec. A <b>Charte de la langue française</b>, reforçada pela <b>Lei 96</b> (2022), garante o direito de trabalhar e ser atendido em francês.",
      "Em geral, depois de <b>6 meses</b> da chegada, os órgãos do governo do Québec passam a se comunicar com imigrantes em francês (há exceções, como saúde, segurança e justiça).",
      "O <b>OQLF</b> (Office québécois de la langue française) propõe palavras francesas no lugar de anglicismos. Em textos formais, use-as.",
      "O governo oferece cursos de francês gratuitos pelo <b>Francisation Québec</b>.",
    ],
    items: [
      { say: "Je t'envoie le lien par courriel.", pt: "Te mando o link por e-mail.", x: "Je t'envoie le link par email." },
      { say: "On peut clavarder plus tard?", pt: "Podemos conversar pelo chat mais tarde?", note: "Clavarder = conversar por mensagem (chat).", x: "On peut chatter plus tard?" },
      { say: "Abonnez-vous à notre infolettre.", pt: "Assine nossa newsletter.", x: "Abonnez-vous à notre newsletter." },
      { say: "J'écoute un balado en français tous les jours.", pt: "Escuto um podcast em francês todo dia.", x: "J'écoute un podcast en français tous les jours." },
      { say: "Ce message est un pourriel.", pt: "Esta mensagem é spam." },
      { say: "Peux-tu téléverser le document?", pt: "Você pode fazer upload do documento?", x: "Peux-tu uploader le document?" },
      { say: "J'ai le droit de travailler en français.", pt: "Tenho o direito de trabalhar em francês." },
      { say: "Je suis inscrite à Francisation Québec.", pt: "Estou inscrita no Francisation Québec." },
    ],
  },
];

export const GUIA: Record<"en" | "fr", GuideTopic[]> = { en: EN, fr: FR };

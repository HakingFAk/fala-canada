/**
 * Explicação de cada lição: o que você vai conseguir fazer, a regra por trás das frases, o erro
 * típico de brasileiros, como a situação funciona no Canadá e frases para completar.
 *
 * Convenção: palavras em inglês/francês dentro das explicações ficam entre aspas curvas (“ ”).
 * A vídeo-aula usa isso para trocar de voz (português fora das aspas, idioma de estudo dentro).
 */
export type Fill = [q: string, opts: [string, string, string], why: string];
export interface Aula {
  g: string;
  x: string;
  ex: [string, string][];
  bad: string;
  good: string;
  why: string;
  cult: string;
  fill: Fill[];
}
export interface AulaDupla { can: string; en: Aula; fr: Aula }

export const AULAS: Record<string, AulaDupla> = {
  m1: {
    can: "Cumprimentar alguém, se apresentar e dizer de onde você é e onde mora.",
    en: {
      g: "O verbo to be e as contrações",
      x: "Em inglês, a frase sempre precisa de sujeito. Na fala, o verbo se junta a ele: “I am” vira “I'm” e “she is” vira “she's”. Para dizer de onde você é, use “from”. Para dizer onde mora, use “live in”.",
      ex: [["I'm from Recife, but I live in Calgary now.", "Sou de Recife, mas moro em Calgary agora."], ["This is my neighbour, Priya. She's from India.", "Esta é minha vizinha, Priya. Ela é da Índia."], ["We're new here. Nice to meet you!", "Somos novos aqui. Prazer!"]],
      bad: "I have 30 years.", good: "I'm 30 years old.",
      why: "Idade em inglês usa o verbo ser: “I'm thirty”. O verbo “have” serve para posse.",
      cult: "“How are you?” quase sempre é só um cumprimento. A resposta esperada é curta: “Good, thanks. You?”. Ninguém espera ouvir os detalhes do seu dia.",
      fill: [["Hi, ___ Marcos. I just moved in upstairs.", ["I'm", "I", "I have"], "Para se apresentar, “I'm” + nome."], ["My wife and I ___ from Brazil.", ["are", "is", "am"], "Duas pessoas: “are”."], ["She ___ 25 years old.", ["is", "has", "have"], "Idade usa o verbo ser."]],
    },
    fr: {
      g: "Être, avoir e s'appeler",
      x: "Para dizer quem você é, use “je suis”. Para a idade, o francês funciona como o português: “j'ai trente ans”. O nome vem com “je m'appelle”. Depois de “je suis”, a profissão não leva artigo.",
      ex: [["Je m'appelle Ana et je viens du Brésil.", "Eu me chamo Ana e venho do Brasil."], ["J'ai trente ans et j'habite à Québec.", "Tenho trinta anos e moro em Québec."], ["Je suis infirmière.", "Sou enfermeira."]],
      bad: "Je suis une ingénieure.", good: "Je suis ingénieure.",
      why: "Com profissão, não se usa artigo: “je suis ingénieure”.",
      cult: "No Québec, “allô” serve para dizer oi pessoalmente, não só ao telefone. “Bonjour” funciona em qualquer situação, e “bonne journée” é a despedida normal nas lojas.",
      fill: [["Je ___ Paulo, enchanté.", ["m'appelle", "s'appelle", "appelle"], "“Je m'appelle” + nome."], ["Elle ___ vingt-cinq ans.", ["a", "est", "fait"], "Idade usa “avoir”."], ["Nous ___ du Brésil.", ["venons", "viens", "viennent"], "“Nous venons de…” indica a origem."]],
    },
  },
  m2: {
    can: "Entender e dizer preços, horários e números de telefone.",
    en: {
      g: "How much, how many e as horas",
      x: "Use “how much” para preço e para o que não se conta, e “how many” para o que se conta. Para horas exatas, “at”: “at three thirty”. Preços costumam ser lidos em dois números: “twelve fifty”.",
      ex: [["How much is this jacket?", "Quanto custa esta jaqueta?"], ["How many tickets do you need?", "De quantos ingressos você precisa?"], ["The store closes at nine thirty.", "A loja fecha às nove e meia."]],
      bad: "I have fifteen minutes late.", good: "I'm fifteen minutes late.",
      why: "Estar atrasado usa o verbo ser: “I'm late”.",
      cult: "O Canadá não usa mais a moeda de um centavo. No dinheiro vivo, a conta é arredondada para o múltiplo de cinco centavos; no cartão, você paga o valor exato. A moeda de um dólar é a “loonie” e a de dois, a “toonie”.",
      fill: [["How ___ do these boots cost?", ["much", "many", "long"], "Preço: “how much”."], ["The bus leaves ___ 7:15.", ["at", "in", "on"], "Hora exata: “at”."], ["How ___ people are in your family?", ["many", "much", "old"], "Pessoas se contam: “how many”."]],
    },
    fr: {
      g: "Preços e horas",
      x: "Pergunte o preço com “c'est combien ?” ou “ça coûte combien ?”. Para as horas, use “il est”: “il est trois heures et demie”. Diferente do português, a palavra “heures” sempre aparece.",
      ex: [["Ça coûte douze dollars et cinquante.", "Custa doze dólares e cinquenta."], ["Il est huit heures et quart.", "São oito e quinze."], ["Le magasin ferme à vingt et une heures.", "A loja fecha às vinte e uma horas."]],
      bad: "Il est trois et demie.", good: "Il est trois heures et demie.",
      why: "A palavra “heures” é obrigatória ao dizer as horas.",
      cult: "No Québec, os preços se escrevem com vírgula e o cifrão depois: 12,50 $. Na fala, muita gente diz “piastres”, que soa como “piasses”, no lugar de “dollars”.",
      fill: [["C'est ___, ce manteau ?", ["combien", "comment", "quand"], "Preço: “combien”."], ["Il est midi et ___.", ["demi", "moitié", "demies"], "Meio-dia e meia: “midi et demi”."], ["Le rendez-vous est ___ dix heures.", ["à", "en", "dans"], "Hora exata: “à”."]],
    },
  },
  m3: {
    can: "Preencher um cadastro, soletrar seu nome e falar da sua família.",
    en: {
      g: "Possessivos e o -s da terceira pessoa",
      x: "“His” é dele e “her” é dela: o possessivo combina com o dono, não com o objeto. Com “he”, “she” e “it”, o verbo ganha s no presente: “my son goes to school”.",
      ex: [["My sister lives in Halifax with her husband.", "Minha irmã mora em Halifax com o marido dela."], ["His last name is spelled S-I-L-V-A.", "O sobrenome dele se escreve S-I-L-V-A."], ["Our daughter goes to kindergarten.", "Nossa filha vai para o jardim de infância."]],
      bad: "My parents live in Brazil. Your house is big.", good: "My parents live in Brazil. Their house is big.",
      why: "“Your” é seu, de você. Para deles, use “their”.",
      cult: "Nos formulários, “first name” é o primeiro nome e “last name” ou “surname” é o sobrenome. Quem tem dois sobrenomes deve escrever igual ao passaporte em todos os cadastros, para evitar problemas depois.",
      fill: [["My husband ___ in a restaurant.", ["works", "work", "working"], "Terceira pessoa: verbo com s."], ["That's Carla and ___ son, Leo.", ["her", "his", "your"], "O filho é de Carla: “her”."], ["Could you ___ your last name, please?", ["spell", "tell", "speak"], "Soletrar é “spell”."]],
    },
    fr: {
      g: "Son, sa, ses",
      x: "O possessivo combina com a coisa possuída, como em português: “son frère”, “sa sœur”, “ses parents”. Antes de vogal, use “mon” e “son” mesmo no feminino: “mon amie”.",
      ex: [["Ma sœur habite à Gatineau avec son mari.", "Minha irmã mora em Gatineau com o marido dela."], ["Mon amie Julie a deux enfants.", "Minha amiga Julie tem dois filhos."], ["Mon nom de famille s'écrit S-I-L-V-A.", "Meu sobrenome se escreve S-I-L-V-A."]],
      bad: "Ma amie est mariée.", good: "Mon amie est mariée.",
      why: "Antes de vogal, o feminino usa “mon”: “mon amie”.",
      cult: "No Québec, a mulher mantém o próprio sobrenome depois de casar em todos os documentos oficiais. Também é muito comum viver em “union de fait”, sem casamento, e os formulários têm essa opção.",
      fill: [["___ enfants vont à la garderie.", ["Mes", "Mon", "Ma"], "Plural: “mes”."], ["C'est ___ adresse ?", ["votre", "vos", "vous"], "Uma coisa só: “votre”."], ["Pouvez-vous ___ votre nom ?", ["épeler", "appeler", "écouter"], "Soletrar é “épeler”."]],
    },
  },
  m4: {
    can: "Responder às perguntas do agente de fronteira com calma e clareza.",
    en: {
      g: "Planos com going to e will",
      x: "Para um plano já decidido, use “going to”: “I'm going to stay with a friend”. Para algo que você decide na hora ou promete, use “will”: “I'll show you the letter”.",
      ex: [["I'm going to live in Winnipeg.", "Vou morar em Winnipeg."], ["We're going to stay with friends for two weeks.", "Vamos ficar com amigos por duas semanas."], ["One moment, I'll get my documents.", "Um momento, vou pegar meus documentos."]],
      bad: "I will to stay in a hotel.", good: "I'm going to stay in a hotel.",
      why: "Depois de “will” não vai “to”. Para um plano, o natural é “going to”.",
      cult: "O agente faz perguntas curtas e diretas. Isso é normal, não é grosseria. Responda só o que foi perguntado, tenha os documentos na mão e declare toda comida que trouxer. Na dúvida, declare.",
      fill: [["We're ___ to stay with my cousin.", ["going", "will", "go"], "Plano decidido: “going to”."], ["Do you have anything ___ declare?", ["to", "for", "that"], "“Anything to declare” = algo a declarar."], ["I ___ show you my passport.", ["'ll", "'ll to", "going"], "“Will” + verbo, sem “to”."]],
    },
    fr: {
      g: "O futuro próximo",
      x: "Para falar de planos, use “aller” no presente mais o verbo no infinitivo: “je vais habiter à Montréal”. É o jeito mais comum de falar do futuro na conversa.",
      ex: [["Je vais habiter à Sherbrooke.", "Vou morar em Sherbrooke."], ["Nous allons rester chez des amis.", "Vamos ficar na casa de amigos."], ["Je n'ai rien à déclarer.", "Não tenho nada a declarar."]],
      bad: "Je vais à habiter à Montréal.", good: "Je vais habiter à Montréal.",
      why: "Entre “vais” e o verbo não entra preposição: “je vais habiter”.",
      cult: "Quem é selecionado pelo Québec tem um documento a mais: o CSQ, o certificado de seleção. No aeroporto de Montréal, o atendimento é em francês ou em inglês, e você pode escolher.",
      fill: [["Nous ___ rester deux semaines.", ["allons", "avons", "sommes"], "Futuro próximo: “aller” + infinitivo."], ["Avez-vous quelque chose ___ déclarer ?", ["à", "de", "pour"], "“Quelque chose à déclarer”."], ["Voici ___ passeport et ma confirmation.", ["mon", "ma", "mes"], "“Passeport” é masculino: “mon”."]],
    },
  },
  m5: {
    can: "Perguntar um caminho, entender a resposta e usar o transporte público.",
    en: {
      g: "Imperativo e preposições de lugar",
      x: "Instruções usam o verbo puro: “turn left”, “go straight”. O ônibus leva “on”: “I'm on the bus”. O carro e o táxi levam “in”: “I'm in the car”.",
      ex: [["Go straight and turn right at the lights.", "Siga reto e vire à direita no semáforo."], ["Get off at the next stop.", "Desça na próxima parada."], ["The library is across from the park.", "A biblioteca fica em frente ao parque."]],
      bad: "I go down in the next stop.", good: "I'm getting off at the next stop.",
      why: "Descer do ônibus é “get off”, e subir é “get on”.",
      cult: "Muita gente agradece ao motorista ao descer: “Thank you!”. Na fila, cada um espera sua vez, e na escada rolante quem está parado fica à direita.",
      fill: [["Turn left ___ the next corner.", ["at", "in", "of"], "Ponto exato: “at the corner”."], ["I'm ___ the bus. I'll be there in ten minutes.", ["on", "in", "at"], "Transporte coletivo: “on”."], ["Where do I get ___ for the hospital?", ["off", "down", "out of"], "Descer: “get off”."]],
    },
    fr: {
      g: "Instruções e lugar",
      x: "Para orientar, use o verbo com “vous”: “tournez à gauche”, “continuez tout droit”. A preposição se junta ao artigo: “à” mais “le” vira “au”, e “de” mais “le” vira “du”.",
      ex: [["Continuez tout droit, puis tournez à droite.", "Siga reto e depois vire à direita."], ["Descendez au prochain arrêt.", "Desça na próxima parada."], ["C'est à côté du métro.", "Fica ao lado do metrô."]],
      bad: "Je vais à le métro.", good: "Je vais au métro.",
      why: "“À” e “le” sempre se juntam: “au métro”.",
      cult: "Em Montréal, o cartão de transporte se chama OPUS. No Québec se diz “l'autobus”, com artigo masculino no uso padrão, e “stationnement” para o que na França chamam de “parking”.",
      fill: [["Tournez ___ gauche après la banque.", ["à", "au", "en"], "“À gauche”, “à droite”."], ["La station est à côté ___ parc.", ["du", "de le", "de"], "“De” + “le” = “du”."], ["Je descends ___ prochain arrêt.", ["au", "à", "en"], "“À” + “le” = “au”."]],
    },
  },
  m6: {
    can: "Fazer um pedido, pagar a conta e trocar um produto.",
    en: {
      g: "Pedir com educação",
      x: "Dizer “I want” soa seco. Prefira “I'd like”, “Can I get” ou “Could I have”. Use “some” quando não importa a quantidade: “some water”.",
      ex: [["Could I have the soup, please?", "Pode me trazer a sopa, por favor?"], ["Can I get a medium double-double?", "Me vê um café médio com dois cremes e dois açúcares?"], ["I'd like to return this. Here's the receipt.", "Queria devolver isto. Aqui está o recibo."]],
      bad: "I want a coffee.", good: "Can I get a coffee, please?",
      why: "“I want” parece uma ordem. A pergunta com “can I get” é o normal no balcão.",
      cult: "O preço da etiqueta não inclui imposto: ele aparece no caixa. Em restaurante com garçom, a gorjeta costuma ser de 15% a 20%, e a maquininha já sugere os valores.",
      fill: [["I___ like the chicken wrap, please.", ["'d", "'m", "'ll"], "“I'd like” = eu gostaria."], ["Could I have ___ water?", ["some", "a", "many"], "“Water” não se conta: “some”."], ["Is there anything wrong ___ this sweater?", ["with", "in", "of"], "“Wrong with” = problema com."]],
    },
    fr: {
      g: "Partitivo: du, de la, des",
      x: "Para uma quantidade não definida, o francês usa “du”, “de la” ou “des”: “je prends du café”. Depois de negação, tudo vira “de”: “pas de sucre”. Para pedir, use “je voudrais” ou “je vais prendre”.",
      ex: [["Je vais prendre de la soupe.", "Vou querer sopa."], ["Pas de sucre, merci.", "Sem açúcar, obrigado."], ["Je voudrais échanger ce chandail.", "Queria trocar este suéter."]],
      bad: "Je veux café.", good: "Je voudrais du café, s'il vous plaît.",
      why: "Faltou o artigo “du”, e “je voudrais” é mais educado que “je veux”.",
      cult: "No Québec, as refeições são “déjeuner” de manhã, “dîner” ao meio-dia e “souper” à noite. Quando agradecem, a resposta comum é “bienvenue”. A gorjeta costuma ser de 15% a 20%.",
      fill: [["Je voudrais ___ eau, s'il vous plaît.", ["de l'", "de le", "un"], "Antes de vogal: “de l'eau”."], ["Il n'y a plus ___ pain.", ["de", "du", "le"], "Depois de negação: “de”."], ["On peut avoir l'___, s'il vous plaît ?", ["addition", "argent", "assiette"], "A conta é “l'addition”."]],
    },
  },
  m7: {
    can: "Visitar um apartamento, perguntar o que está incluído e pedir um conserto.",
    en: {
      g: "Perguntas com is included e does it have",
      x: "Para o que vem no aluguel, pergunte “is heat included?”. Para o que o imóvel tem, “does it have laundry?”. Ao pedir conserto, conte há quanto tempo dura: “it's been leaking since Monday”.",
      ex: [["Are utilities included in the rent?", "Água, luz e aquecimento estão incluídos no aluguel?"], ["Does the unit have in-suite laundry?", "O apartamento tem lavanderia própria?"], ["The heater hasn't been working since Friday.", "O aquecedor não funciona desde sexta."]],
      bad: "Has laundry in the building?", good: "Is there laundry in the building?",
      why: "O nosso tem, no sentido de existir, é “is there”.",
      cult: "Cada província tem regras próprias de aluguel. Em Ontário, é comum pagar o primeiro e o último mês adiantados. Nunca envie dinheiro antes de ver o imóvel e assinar o contrato: golpes de aluguel são frequentes.",
      fill: [["___ there parking available?", ["Is", "Has", "Does"], "Existir: “is there”."], ["Is heat ___ in the rent?", ["included", "including", "include"], "“Is included” = está incluído."], ["The tap has been leaking ___ Monday.", ["since", "for", "from"], "Ponto de início: “since”."]],
    },
    fr: {
      g: "Il y a e depuis",
      x: "O nosso tem, de existir, é “il y a”. Para um problema que começou no passado e continua, use o presente com “depuis”: “le chauffage ne marche pas depuis vendredi”.",
      ex: [["Est-ce que le chauffage est inclus ?", "O aquecimento está incluído?"], ["Il y a une fuite d'eau dans la cuisine.", "Tem um vazamento de água na cozinha."], ["Ça ne fonctionne pas depuis lundi.", "Não funciona desde segunda."]],
      bad: "Le robinet a coulé depuis lundi.", good: "Le robinet coule depuis lundi.",
      why: "Se o problema continua, o verbo fica no presente com “depuis”.",
      cult: "No Québec, um “quatre et demie” tem em geral dois quartos: o “demie” é o banheiro. A maioria dos contratos começa em primeiro de julho, e o proprietário não pode exigir depósito de garantia.",
      fill: [["___ une buanderie dans l'immeuble ?", ["Il y a", "Il est", "Il a"], "Existir: “il y a”."], ["L'eau coule ___ trois jours.", ["depuis", "pendant", "pour"], "Continua até agora: “depuis”."], ["Est-ce que l'électricité est ___ ?", ["incluse", "inclus", "inclure"], "“Électricité” é feminino: “incluse”."]],
    },
  },
  m8: {
    can: "Descrever sintomas, marcar consulta e entender a receita.",
    en: {
      g: "Present perfect para sintomas",
      x: "Um sintoma que começou antes e continua pede “have had”: “I've had a headache for three days”. Use “for” com duração e “since” com o início. Conselho vem com “should”.",
      ex: [["I've had a sore throat since Sunday.", "Estou com dor de garganta desde domingo."], ["My daughter has had a fever for two days.", "Minha filha está com febre há dois dias."], ["You should take this with food.", "Você deve tomar isto com comida."]],
      bad: "I'm with a headache.", good: "I have a headache.",
      why: "Dor e doença usam “have”, nunca “with”.",
      cult: "Na emergência, ligue 911. Para dúvidas que podem esperar, a maioria das províncias tem enfermagem por telefone no 811. Sem médico de família, procure uma “walk-in clinic” e leve o cartão de saúde.",
      fill: [["I've had this cough ___ a week.", ["for", "since", "during"], "Duração: “for”."], ["She ___ a rash on her arm.", ["has", "is with", "is"], "Sintoma: “has”."], ["Am I allergic ___ penicillin?", ["to", "of", "with"], "“Allergic to”."]],
    },
    fr: {
      g: "Avoir mal à",
      x: "Para dizer onde dói, use “j'ai mal à” com o artigo: “j'ai mal à la tête”, “j'ai mal au dos”. Para o tempo, use o presente com “depuis”: “je tousse depuis trois jours”.",
      ex: [["J'ai mal à la gorge depuis dimanche.", "Estou com dor de garganta desde domingo."], ["Ma fille fait de la fièvre.", "Minha filha está com febre."], ["Je suis allergique à la pénicilline.", "Sou alérgico a penicilina."]],
      bad: "Je suis avec mal de tête.", good: "J'ai mal à la tête.",
      why: "Dor usa “avoir mal à”, nunca “être avec”.",
      cult: "No Québec, ligue 811 para falar com uma enfermeira do Info-Santé e 911 na emergência. O cartão de saúde é a “carte soleil”, emitida pela RAMQ, e os bairros têm um CLSC, centro público de saúde.",
      fill: [["J'ai mal ___ dos.", ["au", "à la", "à"], "“Le dos”: “au dos”."], ["Il ___ de la fièvre.", ["fait", "est", "prend"], "“Faire de la fièvre” é o uso no Québec."], ["Je tousse ___ une semaine.", ["depuis", "pour", "en"], "Continua: presente + “depuis”."]],
    },
  },
  m9: {
    can: "Abrir uma conta, pedir documentos e resolver problemas no banco e no governo.",
    en: {
      g: "Need to, have to e perguntas indiretas",
      x: "“I need to” e “I have to” indicam necessidade. Para soar mais educado, faça a pergunta indireta: “Could you tell me what I need to bring?”. Nela, o verbo volta para a ordem normal.",
      ex: [["I need to apply for a SIN.", "Preciso solicitar um número SIN."], ["Could you tell me where the office is?", "Você poderia me dizer onde fica o escritório?"], ["Do I have to book an appointment?", "Preciso marcar horário?"]],
      bad: "Can you tell me where is the office?", good: "Can you tell me where the office is?",
      why: "Na pergunta indireta não há inversão: “where the office is”.",
      cult: "O SIN é o número de seguro social, exigido para trabalhar. Passe só para o empregador, o banco e o governo. Para enviar dinheiro entre pessoas, o normal é o “Interac e-Transfer”, por e-mail ou telefone.",
      fill: [["Could you tell me how much ___?", ["it costs", "does it cost", "costs it"], "Pergunta indireta: sem inversão."], ["Do I ___ to bring two pieces of ID?", ["have", "must", "should"], "“Have to” = ter que."], ["I'd like to open a ___ account.", ["chequing", "cheque", "current"], "Conta corrente no Canadá: “chequing account”."]],
    },
    fr: {
      g: "Il faut, je dois, j'ai besoin de",
      x: "“Il faut” indica o que é necessário em geral, “je dois” o que você tem que fazer, e “j'ai besoin de” do que você precisa. Para pedir informação com educação: “pourriez-vous me dire…”.",
      ex: [["Il faut apporter deux pièces d'identité.", "É preciso levar dois documentos."], ["J'ai besoin d'un numéro d'assurance sociale.", "Preciso de um número de seguro social."], ["Pourriez-vous me dire où est le bureau ?", "Poderia me dizer onde fica o escritório?"]],
      bad: "Je besoin d'un compte.", good: "J'ai besoin d'un compte.",
      why: "“Besoin” é um substantivo: precisa do verbo “avoir”.",
      cult: "Em francês, o SIN se chama NAS. Quem mora no Québec faz duas declarações de imposto: a federal e a do Revenu Québec. A carteira de motorista fica com a SAAQ.",
      fill: [["J'ai besoin ___ une preuve d'adresse.", ["d'", "de la", "à"], "“Avoir besoin de”: “d'une preuve”."], ["Il ___ prendre rendez-vous.", ["faut", "doit de", "besoin"], "Necessidade geral: “il faut”."], ["Je voudrais ouvrir un compte ___.", ["chèques", "banque", "monnaie"], "Conta corrente: “compte chèques”."]],
    },
  },
  m10: {
    can: "Falar da sua experiência, responder a uma vaga e perguntar sobre salário e benefícios.",
    en: {
      g: "Past simple ou present perfect",
      x: "Trabalho que terminou, com data, pede o passado simples: “I worked at a bank from 2018 to 2022”. O que continua até hoje pede o “present perfect”: “I've worked in sales for six years”.",
      ex: [["I've been a cook for eight years.", "Sou cozinheiro há oito anos."], ["I managed a team of five in my last job.", "Eu gerenciei uma equipe de cinco no meu último emprego."], ["I'm applying for the warehouse position.", "Estou me candidatando à vaga no armazém."]],
      bad: "I work here since 2021.", good: "I've worked here since 2021.",
      why: "Com “since” e algo que continua, use “have worked”.",
      cult: "O currículo canadense tem uma ou duas páginas e não leva foto, idade nem estado civil. Trabalho voluntário conta como experiência. Muitas vagas são preenchidas por indicação, então vale fazer contatos.",
      fill: [["I ___ as a nurse since 2019.", ["have worked", "work", "worked"], "Continua até hoje: “have worked”."], ["In 2020, I ___ to a new company.", ["moved", "have moved", "move"], "Data terminada: passado simples."], ["I'm applying ___ the cashier job.", ["for", "on", "at"], "“Apply for” uma vaga."]],
    },
    fr: {
      g: "Passé composé ou présent + depuis",
      x: "O que terminou pede “passé composé”: “j'ai travaillé dans une banque”. O que continua pede presente com “depuis”: “je travaille en vente depuis six ans”.",
      ex: [["Je suis cuisinier depuis huit ans.", "Sou cozinheiro há oito anos."], ["J'ai géré une équipe de cinq personnes.", "Gerenciei uma equipe de cinco pessoas."], ["Je postule pour le poste de commis.", "Estou me candidatando à vaga de atendente."]],
      bad: "J'ai travaillé ici depuis 2021.", good: "Je travaille ici depuis 2021.",
      why: "Se ainda trabalha lá, use o presente com “depuis”.",
      cult: "No Québec, o currículo se chama “C.V.” ou “curriculum vitæ” e não leva foto. Profissões como enfermagem e engenharia exigem registro em uma ordem profissional, com prova de francês.",
      fill: [["Je ___ en construction depuis 2019.", ["travaille", "ai travaillé", "travaillais"], "Continua: presente + “depuis”."], ["En 2020, j'___ changé d'emploi.", ["ai", "avais", "es"], "Fato terminado: “passé composé”."], ["Je suis disponible ___ temps plein.", ["à", "en", "de"], "“À temps plein” = período integral."]],
    },
  },
  m11: {
    can: "Contar uma experiência com começo, meio e resultado numa entrevista.",
    en: {
      g: "O método STAR",
      x: "Entrevistas canadenses pedem exemplos reais. Responda em quatro passos: situação, tarefa, ação e resultado. Fale do que você fez, com “I” e não “we”, e feche com um número: “I cut wait times by twenty percent”.",
      ex: [["Can I take a moment to think about that?", "Posso pensar um instante?"], ["In my last role, I was responsible for training new staff.", "No meu último cargo, eu era responsável por treinar os novos."], ["As a result, complaints dropped by half.", "Como resultado, as reclamações caíram pela metade."]],
      bad: "I am a very hard-working person.", good: "Last year, I trained four people while running the front desk.",
      why: "Adjetivos sobre si convencem pouco. Um exemplo concreto prova a mesma coisa.",
      cult: "No fim perguntam se você tem dúvidas: leve duas. Boas opções são “What does success look like in this role?” e “What are the next steps?”. Mandar um e-mail curto de agradecimento no mesmo dia é bem-visto.",
      fill: [["I was responsible ___ the schedule.", ["for", "of", "with"], "“Responsible for”."], ["We reduced costs ___ 15 percent.", ["by", "in", "of"], "Variação: “by” + número."], ["Tell me about a time you ___ with a difficult customer.", ["dealt", "deal", "dealing"], "Fato passado: “dealt with”."]],
    },
    fr: {
      g: "Imparfait e passé composé juntos",
      x: "Ao contar um exemplo, o cenário vai no “imparfait” e a ação no “passé composé”: “nous manquions de personnel, alors j'ai réorganisé l'horaire”. Feche com o resultado.",
      ex: [["J'étais responsable de la formation.", "Eu era responsável pelo treinamento."], ["Un client était mécontent, alors je l'ai rappelé.", "Um cliente estava insatisfeito, então liguei de volta para ele."], ["Résultat : les plaintes ont diminué de moitié.", "Resultado: as reclamações caíram pela metade."]],
      bad: "Quand j'ai travaillé là, il y a eu beaucoup de clients chaque jour.", good: "Quand je travaillais là, il y avait beaucoup de clients chaque jour.",
      why: "Cenário e rotina no passado pedem “imparfait”.",
      cult: "Na entrevista, comece com “vous”. No Québec, é comum o entrevistador propor o “tu” rapidamente: espere a iniciativa vir dele e acompanhe.",
      fill: [["Nous ___ une petite équipe à l'époque.", ["étions", "avons été", "sommes"], "Cenário: “imparfait”."], ["Un jour, le système ___ en panne.", ["est tombé", "tombait", "tombe"], "Acontecimento pontual: “passé composé”."], ["J'étais responsable ___ inventaire.", ["de l'", "pour l'", "à l'"], "“Responsable de”."]],
    },
  },
  m12: {
    can: "Escrever e-mails claros, combinar prazos e participar de reuniões.",
    en: {
      g: "Suavizar pedidos",
      x: "No trabalho, pedidos diretos soam rudes. Suavize com “Would you mind”, “I was wondering if” ou “Just a quick reminder”. Depois de “mind”, o verbo leva ing: “would you mind sending”.",
      ex: [["Would you mind sending me the file?", "Você se importaria de me mandar o arquivo?"], ["I was wondering if we could move the meeting.", "Será que poderíamos mudar a reunião?"], ["Just following up on my last email.", "Só retomando meu último e-mail."]],
      bad: "Send me the report until Friday.", good: "Could you send me the report by Friday?",
      why: "Prazo final é “by”. “Until” indica que algo dura até lá.",
      cult: "Chame colegas e chefes pelo primeiro nome. Feedback vem embrulhado em elogio: “This is great, maybe we could…” costuma significar que é para mudar. Leia a parte depois do “maybe”.",
      fill: [["Would you mind ___ the door?", ["closing", "to close", "close"], "“Mind” + verbo com ing."], ["Please reply ___ Thursday at noon.", ["by", "until", "in"], "Prazo final: “by”."], ["I was wondering ___ you had time today.", ["if", "that", "what"], "“I was wondering if…”"]],
    },
    fr: {
      g: "O condicional de cortesia",
      x: "Para pedir sem mandar, use o condicional: “pourriez-vous”, “j'aimerais”, “serait-il possible de”. O prazo final é “d'ici”: “d'ici vendredi”.",
      ex: [["Pourriez-vous m'envoyer le document ?", "Poderia me enviar o documento?"], ["Serait-il possible de déplacer la réunion ?", "Seria possível mudar a reunião?"], ["Je fais un suivi concernant mon courriel.", "Estou retomando meu e-mail."]],
      bad: "Envoyez-moi le rapport jusqu'à vendredi.", good: "Pourriez-vous m'envoyer le rapport d'ici vendredi ?",
      why: "Prazo final é “d'ici”. E o condicional deixa o pedido educado.",
      cult: "No Québec se diz “courriel”, e não “e-mail” ou “mail”. O francês é a língua normal do trabalho por lei. Feche mensagens formais com “Cordialement” ou “Bonne journée”.",
      fill: [["___-vous me rappeler demain ?", ["Pourriez", "Pouvoir", "Pouvons"], "Cortesia: “pourriez-vous”."], ["J'ai besoin du document ___ mercredi.", ["d'ici", "jusqu'à", "depuis"], "Prazo final: “d'ici”."], ["Serait-il possible ___ se voir lundi ?", ["de", "à", "que"], "“Possible de” + infinitivo."]],
    },
  },
  m13: {
    can: "Falar do tempo, se preparar para o frio e puxar conversa com vizinhos.",
    en: {
      g: "O it do clima e as tag questions",
      x: "Clima sempre leva o sujeito “it”: “it's snowing”. Para puxar conversa, feche com uma pergunta curta: “It's cold today, isn't it?”. Muitos canadenses usam “eh?” com a mesma função.",
      ex: [["It's freezing out there, isn't it?", "Está um gelo lá fora, né?"], ["Bundle up! It feels like minus thirty.", "Se agasalha! A sensação é de menos trinta."], ["I have to shovel the driveway.", "Tenho que tirar a neve da entrada da garagem."]],
      bad: "Is very cold today.", good: "It's very cold today.",
      why: "Em inglês a frase precisa de sujeito, mesmo no clima: “it's cold”.",
      cult: "Em muitas cidades, limpar a neve da calçada em frente de casa é obrigação do morador, com prazo e multa. Vista-se em camadas e confira o “wind chill”, a sensação térmica com vento.",
      fill: [["___ snowing again this morning.", ["It's", "Is", "There"], "Clima: “it's”."], ["You're not from here, ___ you?", ["are", "aren't", "do"], "Frase negativa, pergunta positiva: “are you?”"], ["Put ___ your gloves before you go.", ["on", "in", "up"], "Vestir: “put on”."]],
    },
    fr: {
      g: "Il fait, il neige e o hein do Québec",
      x: "O tempo usa “il fait”: “il fait froid”. Neve e chuva têm verbo próprio: “il neige”, “il pleut”. Para puxar conversa, feche com “hein ?”: “il fait froid, hein ?”.",
      ex: [["Il fait frette à matin !", "Está um gelo hoje de manhã! (bem informal)"], ["Il a neigé toute la nuit.", "Nevou a noite toda."], ["Mets ta tuque et tes mitaines.", "Põe o gorro e as luvas."]],
      bad: "Il est froid aujourd'hui.", good: "Il fait froid aujourd'hui.",
      why: "O tempo usa “il fait”. “Il est froid” descreve uma coisa fria.",
      cult: "“Frette” é mais frio que “froid”: palavra bem quebequense e informal. No Québec, pneus de inverno são obrigatórios de primeiro de dezembro a quinze de março.",
      fill: [["Il ___ moins vingt ce matin.", ["fait", "est", "a"], "Temperatura: “il fait”."], ["Attention, il ___ beaucoup.", ["neige", "fait neige", "est neige"], "Nevar tem verbo próprio: “neiger”."], ["N'oublie pas ta ___, il fait froid.", ["tuque", "cravate", "ceinture"], "“Tuque” é o gorro de inverno."]],
    },
  },
  m14: {
    can: "Defender uma opinião com argumentos, exemplos e contrapontos.",
    en: {
      g: "Conectores que organizam o argumento",
      x: "Mostre a estrutura: opinião, razão, exemplo e conclusão. Contraste com “however” entre duas frases, e com “although” dentro de uma só. Conceda antes de rebater: “That's a fair point, but”.",
      ex: [["Although rent is higher, big cities offer more jobs.", "Embora o aluguel seja mais alto, cidades grandes têm mais vagas."], ["I see your point; however, I'm not fully convinced.", "Entendo seu ponto; no entanto, não estou totalmente convencido."], ["For instance, my commute dropped to ten minutes.", "Por exemplo, meu trajeto caiu para dez minutos."]],
      bad: "Although it's expensive, but it's worth it.", good: "Although it's expensive, it's worth it.",
      why: "Com “although” não se usa “but” na mesma frase: um dos dois basta.",
      cult: "Discordar de frente é raro. Expressões como “I might be wrong, but” ou “I'm not sure I agree” são discordâncias claras, só que educadas. Nas provas, essa concessão mostra domínio do idioma.",
      fill: [["___ the weather, the festival was a success.", ["Despite", "Although", "However"], "“Despite” + substantivo."], ["The plan is cheap. ___, it won't last.", ["However", "Although", "Despite"], "Entre frases: “However,”."], ["I'm in favour ___ longer parental leave.", ["of", "for", "to"], "“In favour of”."]],
    },
    fr: {
      g: "Conectores e subjuntivo",
      x: "Depois de “bien que” e “il est important que”, use o subjuntivo: “bien que ce soit cher”. Entre frases, contraste com “cependant” ou “toutefois”. Conceda antes de rebater: “certes… mais”.",
      ex: [["Bien que ce soit cher, ça vaut la peine.", "Embora seja caro, vale a pena."], ["Certes, le loyer est élevé, mais les emplois sont là.", "É verdade que o aluguel é alto, mas os empregos estão lá."], ["Il est essentiel que chacun participe.", "É essencial que cada um participe."]],
      bad: "Bien que c'est cher, j'aime la ville.", good: "Bien que ce soit cher, j'aime la ville.",
      why: "“Bien que” pede subjuntivo: “ce soit”.",
      cult: "No TEF e no TCF, a nota sobe quando você reconhece o outro lado antes de defender o seu. Prepare três conectores de cada tipo: para somar, para contrastar e para concluir.",
      fill: [["Bien qu'il ___ tard, elle travaille.", ["soit", "est", "sera"], "“Bien que” + subjuntivo."], ["C'est cher. ___, la qualité est bonne.", ["Cependant", "Bien que", "Malgré"], "Entre frases: “cependant”."], ["___ le prix, je le recommande.", ["Malgré", "Bien que", "Toutefois"], "“Malgré” + substantivo."]],
    },
  },
  m15: {
    can: "Entender e usar expressões que os canadenses falam no dia a dia.",
    en: {
      g: "Phrasal verbs e expressões fixas",
      x: "Em expressões fixas, o sentido está no conjunto, não em cada palavra. “Give up” é desistir e “figure out” é descobrir. Aprenda cada uma dentro de uma frase, nunca em lista solta.",
      ex: [["I can't figure out this form.", "Não consigo entender este formulário."], ["Let's grab a coffee and catch up.", "Vamos tomar um café e pôr a conversa em dia."], ["No worries, I'll sort it out.", "Sem problema, eu resolvo."]],
      bad: "I feel miss of you.", good: "I really miss you.",
      why: "Sentir falta é “miss”: “I miss my family”.",
      cult: "“Sorry” no Canadá nem sempre é culpa: serve para passar, chamar alguém e até quando pisam no seu pé. Já “we should grab a coffee sometime” é gentileza. Se quiser mesmo, proponha um dia.",
      fill: [["I finally figured ___ how the app works.", ["out", "up", "off"], "“Figure out” = descobrir."], ["I ___ my family back in Brazil.", ["miss", "lose", "lack"], "Sentir falta: “miss”."], ["Don't give ___! You're almost there.", ["up", "off", "on"], "“Give up” = desistir."]],
    },
    fr: {
      g: "Expressões do Québec",
      x: "Na fala, “tu” pode virar partícula de pergunta: “tu viens-tu ?”. “Pantoute” quer dizer de jeito nenhum e “c'est plate” é que pena ou que chato. Reconheça todas, mas na prova use o francês padrão.",
      ex: [["C'est pas grave pantoute.", "Não tem problema nenhum."], ["J'ai-tu le temps d'y aller ?", "Será que dá tempo de eu ir?"], ["Je m'ennuie de ma famille.", "Sinto falta da minha família."]],
      bad: "Je manque ma famille.", good: "Ma famille me manque.",
      why: "Com “manquer”, quem faz falta é o sujeito: “ma famille me manque”.",
      cult: "Em lojas e com colegas, o “tu” aparece rápido e não é falta de respeito. Com idosos, chefes novos e no serviço público, comece com “vous”.",
      fill: [["Mes amis me ___ beaucoup.", ["manquent", "manque", "manquez"], "Sujeito é “mes amis”: plural."], ["Ce film est ___, on s'endort.", ["plate", "correct", "le fun"], "“Plate” = chato."], ["Ça me dérange pas ___.", ["pantoute", "tantôt", "asteure"], "“Pantoute” = de jeito nenhum."]],
    },
  },
};

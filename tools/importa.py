#!/usr/bin/env python3
"""Copia iniziale delle ricette adatte alla casa da Cambusa Critica, più le 10 della vecchia Menù CreAttivi.

uso: python3 tools/importa.py /percorso/cambusa-critica/data
Si usa una volta sola: da lì in poi i dati di Menù CreAttivi vivono in data/ e si modificano qui.
"""
import json, re, sys
from pathlib import Path

src, dst = Path(sys.argv[1]), Path(__file__).parent.parent / 'data'
if (dst / 'ricette.json').exists():
    sys.exit('data/ricette.json esiste già: rifare l\'importazione cancellerebbe le ricette aggiunte dopo.')
load = lambda n: json.loads((src / n).read_text())
ingredienti = {i['name'].lower(): i for i in load('ingredients.json')}
calendario = {v['name']: v['mesi'] for v in load('stagionalita.json')['verdura']}

for nome, sezione in [('Fave secche sgusciate', 'Secco'), ('Cipollotti', 'Fresco'), ('Olio per friggere', 'Condimenti')]:
    ingredienti.setdefault(nome.lower(), {'name': nome, 'sezione': sezione})

PRIMA = re.compile(r'ammoll|sera prima|giorno prima|lievitare', re.I)
CATEGORIE = {'primo', 'secondo', 'contorno', 'piatto_unico'}
ricette = []
for r in load('recipes.json'):
    nome = r['name'].strip()
    pane = r['category'] == 'pane' and nome in ('Pane bianco', 'Pane integrale')
    if nome == 'NIENTE' or not (r['category'] in CATEGORIE or pane) or re.search('sacco|trapper', nome, re.I):
        continue
    ricette.append({
        'nome': nome, 'categoria': r['category'], 'etichette': r['flags'], 'minuti': r['time_min'],
        'mesi': r['months_fresh'], 'forno': bool(r['ele']),
        'ingredienti': [{'nome': i['name'], 'dose': i['dose'], 'unita': i['unit']} for i in r['ingredients']],
        'testo': r['recipe'].strip(), **({'prima': 'Ceci in ammollo dal giorno prima'} if nome == 'Falafel' else {}), **({'notaStagione': r['nota_stagione']} if r.get('nota_stagione') else {}),
    })


def vecchia(nome, categoria, etichette, minuti, ingr, testo, forno=False, prima=None, nota=''):
    ing, mesi = [], set(range(1, 13))
    for voce in ingr.split(','):
        n, dose, unita = (voce.strip().rsplit(' ', 2) if not voce.strip().endswith(' qb')
                          else (voce.strip()[:-3], '0', 'qb'))
        assert n.lower() in ingredienti, n
        ing.append({'nome': n, 'dose': float(dose), 'unita': unita})
        cal = ingredienti[n.lower()].get('calendario')
        if cal:
            mesi &= set(calendario[cal])
    ricette.append({'nome': nome, 'categoria': categoria, 'etichette': etichette, 'minuti': minuti, 'mesi': sorted(mesi),
                    'forno': forno, 'ingredienti': ing, 'testo': testo, 'daRivedere': nota or 'Dosi e tempi da controllare.',
                    **({'prima': prima} if prima else {})})


vecchia('Fave e erbette', 'primo', ['LEGUMI', 'VERDURA'], 110,
    'fave secche sgusciate 50 gr, patate 30 gr, bietole 300 gr, zucchine 150 gr, aglio 0.2 spicchio, olio EVO 10 ml, sale marino 0.75 gr, mentuccia qb',
    "Mettere a bagno le fave per almeno 3 ore. Scolarle e metterle in una casseruola, coprirle con le patate e aggiungere acqua fino a 2 dita sopra. Far bollire con il coperchio per 90 minuti. Passare fave e patate al passaverdura o con il frullatore a immersione. Rimettere sul fuoco e mescolare. Quando il purè è caldo spegnere e aggiungere il sale e metà dell'olio. A parte lessare le bietole e trifolare le zucchine con aglio, olio e mentuccia. Servire le verdure accanto al purè di fave.",
    prima='Fave in ammollo almeno 3 ore', nota="L'aglio era nel testo ma non tra gli ingredienti: dose aggiunta, da confermare. Tempo stimato.")
vecchia('Insalatona di finocchi e pinoli', 'contorno', ['VERDURA', 'INSALATA'], 15,
    'finocchi 85 gr, parmigiano 20 gr, pinoli 10 gr, olio EVO 10 ml, limone qb, sale marino 0.75 gr, pepe qb',
    'Pulire e lavare i finocchi, tagliarli a spicchi sottili e adagiarli in un piatto di portata. Coprirli con i pinoli e condirli con olio, succo di limone, sale e pepe. Coprire con il parmigiano a scaglie e servire subito.',
    nota='Era tra i secondi: proposta come contorno. Tempo stimato.')
vecchia('Pollo ai peperoni', 'secondo', ['CARNEBIANCA'], 40,
    'petto di pollo 70 gr, peperone 50 gr, aglio 0.2 spicchio, prezzemolo 0.7 gr, olive nere snocciolate 10 gr, olio EVO 5 ml, sale marino 0.75 gr, pepe qb',
    'Tagliare il petto di pollo a cubetti o striscioline e rosolare con olio e aglio. Aggiungere i peperoni lavati, puliti e tagliati a striscioline. Cuocere per 25 minuti. A fine cottura aggiungere le olive, il prezzemolo fresco, sale e pepe.')
vecchia('Pollo alla genovese', 'secondo', ['CARNEBIANCA'], 60,
    'pollo 80 gr, cipolla bianca 30 gr, aglio 0.2 spicchio, semi di finocchio 5 gr, olive nere snocciolate 15 gr, olio EVO 3 ml, rosmarino 0.35 gr, timo qb, alloro 0.7 gr, limone qb, sale marino 0.75 gr, pepe qb',
    "Rosolare la cipolla nell'olio, unire aglio e semi di finocchio. Aggiungere il pollo tagliato a pezzi e farlo rosolare. Aggiungere gli aromi, la buccia di limone grattugiata e le olive. Cuocere coperto a fuoco basso per 35-40 minuti. Prima di servire salare, pepare e aggiungere il succo di limone.",
    nota='5 g di semi di finocchio a testa sembrano troppi. Tempo stimato.')
vecchia('Polpette di melanzane', 'secondo', ['UOVA', 'VERDURA'], 70,
    'melanzana 120 gr, uova 0.5 unità, pan grattato 20 gr, parmigiano 10 gr, aglio 0.2 spicchio, basilico 0.35 gr, prezzemolo 0.7 gr, sale marino 0.75 gr, pepe qb, olio per friggere qb',
    'Riscaldare il forno a 200°C. Tagliare le melanzane a metà e infornare per 20 minuti. Quando sono morbide, prelevare la polpa e metterla in una terrina. Schiacciare con una forchetta e unire gli altri ingredienti. Formare delle palline grosse come noci, passarle nel pangrattato e cuocerle al forno o friggerle. Si possono servire con un sugo di pomodoro.',
    forno=True, nota='20 minuti di forno per le melanzane a metà sembrano pochi. Tempo stimato.')
vecchia('Pomodori gratinati', 'contorno', ['VERDURA'], 60,
    'pomodori 2 unità, capperi 5 gr, aglio 0.2 spicchio, pan grattato 10 gr, cipolla bianca 50 gr, uvetta 5 gr, pinoli 5 gr, olive nere snocciolate 10 gr, olio EVO 10 ml, sale marino 0.75 gr, pepe qb',
    'Riscaldare il forno a 180°C. Lavare i pomodori, eliminare la parte superiore e svuotarli tenendo da parte polpa e succo. Salare e pepare. Soffriggere aglio e cipolla, aggiungere la polpa dei pomodori e far asciugare il sugo. In una scodella mescolare tutti gli ingredienti, compresa l’uvetta ammollata. Farcire i pomodori e infornare per 30 minuti.',
    forno=True, nota='Era tra i secondi, ma ha poche proteine: proposta come contorno. Tempo stimato.')
vecchia('Pizza ai carciofi', 'piatto_unico', ['PIZZA', 'FORMAGGIO', 'VERDURA'], 60,
    'farina tipo 0 130 gr, lievito di birra 5 gr, ricotta salata 30 gr, carciofi 0.5 unità, acciughe 5 gr, olio EVO 4 ml, acqua 100 ml, sale marino 0.2 gr, pepe qb',
    'Disporre a fontana la farina e il sale in una ciotola capiente. Stemperare il lievito in poca acqua tiepida e lasciare riposare 10 minuti. Unire alla farina il lievito e l’acqua e mescolare. Su un ripiano infarinato lavorare l’impasto, tirandolo e ripiegandolo più volte, finché non è più appiccicoso. Metterlo in una ciotola coperta con un canovaccio e lasciarlo lievitare due ore e mezza. Stenderlo nella teglia con le mani, senza mattarello, e lasciarlo riposare al tiepido ancora mezz’ora. Scaldare il forno a 220°C. Fare delle fossette con la punta delle dita e distribuire i carciofi a fettine sottili, le acciughe e la ricotta spezzettata. Salare, pepare e irrorare con poco olio. Infornare per 25-30 minuti e condire con l’olio rimasto.',
    forno=True, prima='Impasto: 3 ore di lievitazione', nota='Tempo stimato, senza la lievitazione (il testo originale indicava 90 minuti). 5 g di lievito a testa sembrano troppi.')
vecchia('Zuppa di ceci e crostini', 'piatto_unico', ['LEGUMI', 'MINESTRA'], 150,
    'ceci secchi 35 gr, cipollotti 25 gr, carote 20 gr, olio EVO 10 ml, rosmarino 0.7 gr, pane bianco 50 gr, sale marino qb, pepe qb',
    "Lessare i ceci, lavati e messi in ammollo la sera prima. Pulire le carote e tagliarle a cubetti; affettare finemente i cipollotti. Soffriggerli e aggiungere i ceci lessati. Salare e far insaporire qualche minuto. Coprire con acqua calda e cuocere a fuoco medio-basso per mezz'ora. Tagliare il pane a cubetti, tostarlo in padella e alla fine aggiungere l'olio. Servire la zuppa con i crostini, qualche foglia di rosmarino e un filo di olio crudo.",
    prima='Ceci in ammollo dalla sera prima', nota='Tempo stimato, compresa la lessatura dei ceci secchi.')
vecchia('Peperoni ripieni mediterranei', 'contorno', ['VERDURA'], 45,
    'peperone 1 unità, capperi 5 gr, aglio 0.3 spicchio, pan grattato 10 gr, prezzemolo 1 gr, uvetta 10 gr, pinoli 5 gr, olio EVO 10 ml, sale marino 0.75 gr, pepe qb',
    'Riscaldare il forno a 200°C. Tagliare i peperoni in quarti e pulirli. Cuocerli sulla griglia del forno per 10 minuti. In una scodella mescolare tutti gli altri ingredienti, compresa l’uvetta ammollata. Riempire i peperoni con il composto e cuocere in forno per altri 15-20 minuti.',
    forno=True, nota='Il tempo indicato era 30 minuti: portato a 45 contando la preparazione.')
vecchia('Verza in agro', 'contorno', ['VERDURA'], 45,
    'verza 250 gr, cipolla bianca 30 gr, aceto 3 ml, olio EVO 5 ml, alloro 0.7 gr, sale marino 0.75 gr, pepe qb',
    "Lavare e pulire bene la verza. Tagliare le foglie a strisce sottili. Tagliare la cipolla e soffriggerla. Unire la verza, salare, pepare, mescolare e aggiungere una foglia di alloro. Cuocere coperto a fuoco basso per 25 minuti. Spruzzare l'aceto e cuocere senza coperchio per altri 5 minuti.")

usati = {i['nome'].lower() for r in ricette for i in r['ingredienti']}
mancanti = usati - ingredienti.keys()
assert not mancanti, mancanti
assert all(r['mesi'] for r in ricette), 'ricetta senza mesi'
voci = [{'nome': i['name'], 'reparto': i['sezione'], 'carnePesce': i.get('vegetariano') is False,
         'allergeni': i.get('allergeni', []), 'nonComprare': i.get('tipo') == 'non_acquistare'}
        for k, i in sorted(ingredienti.items()) if k in usati]
for nome, dati in (('ricette.json', ricette), ('ingredienti.json', voci)):
    (dst / nome).write_text(json.dumps(dati, ensure_ascii=False, indent=1) + '\n')
print(len(ricette), 'ricette,', len(voci), 'ingredienti; con preparazione anticipata nel testo:',
      [r['nome'] for r in ricette if PRIMA.search(r['testo'])])

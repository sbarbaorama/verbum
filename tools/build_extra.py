"""Writes data/verbs.json and data/false-friends.json from the compact tables below."""
import json

NL = chr(10)

# English irregular verbs: base | past simple | past participle | Italian
EN = """
be|was/were|been|essere
become|became|become|diventare
begin|began|begun|cominciare
bite|bit|bitten|mordere
blow|blew|blown|soffiare
break|broke|broken|rompere
bring|brought|brought|portare
build|built|built|costruire
buy|bought|bought|comprare
catch|caught|caught|prendere al volo
choose|chose|chosen|scegliere
come|came|come|venire
cost|cost|cost|costare
cut|cut|cut|tagliare
do|did|done|fare
draw|drew|drawn|disegnare
dream|dreamt/dreamed|dreamt/dreamed|sognare
drink|drank|drunk|bere
drive|drove|driven|guidare
eat|ate|eaten|mangiare
fall|fell|fallen|cadere
feed|fed|fed|nutrire
feel|felt|felt|sentire, provare
fight|fought|fought|combattere
find|found|found|trovare
fly|flew|flown|volare
forget|forgot|forgotten|dimenticare
forgive|forgave|forgiven|perdonare
freeze|froze|frozen|congelare
get|got|got/gotten|ottenere
give|gave|given|dare
go|went|gone|andare
grow|grew|grown|crescere
hang|hung|hung|appendere
have|had|had|avere
hear|heard|heard|udire
hide|hid|hidden|nascondere
hit|hit|hit|colpire
hold|held|held|tenere
hurt|hurt|hurt|fare male
keep|kept|kept|conservare
know|knew|known|sapere, conoscere
lay|laid|laid|posare
lead|led|led|guidare, condurre
learn|learnt/learned|learnt/learned|imparare
leave|left|left|lasciare, partire
lend|lent|lent|prestare
let|let|let|lasciar fare
lie|lay|lain|giacere
lose|lost|lost|perdere
make|made|made|fare, fabbricare
mean|meant|meant|significare
meet|met|met|incontrare
pay|paid|paid|pagare
put|put|put|mettere
read|read|read|leggere
ride|rode|ridden|cavalcare, andare in bici
ring|rang|rung|suonare, telefonare
rise|rose|risen|sorgere, salire
run|ran|run|correre
say|said|said|dire
see|saw|seen|vedere
sell|sold|sold|vendere
send|sent|sent|mandare
set|set|set|fissare
shake|shook|shaken|scuotere
shine|shone|shone|brillare
shoot|shot|shot|sparare
show|showed|shown|mostrare
shut|shut|shut|chiudere
sing|sang|sung|cantare
sit|sat|sat|sedere
sleep|slept|slept|dormire
speak|spoke|spoken|parlare
spend|spent|spent|spendere
stand|stood|stood|stare in piedi
steal|stole|stolen|rubare
swim|swam|swum|nuotare
take|took|taken|prendere
teach|taught|taught|insegnare
tear|tore|torn|strappare
tell|told|told|raccontare, dire
think|thought|thought|pensare
throw|threw|thrown|lanciare
understand|understood|understood|capire
wake|woke|woken|svegliare
wear|wore|worn|indossare
win|won|won|vincere
write|wrote|written|scrivere
"""

# French: infinitive | Italian | présent (6) | participe passé | auxiliary
FR = """
être|essere|suis es est sommes êtes sont|été|avoir
avoir|avere|ai as a avons avez ont|eu|avoir
aller|andare|vais vas va allons allez vont|allé|être
faire|fare|fais fais fait faisons faites font|fait|avoir
dire|dire|dis dis dit disons dites disent|dit|avoir
pouvoir|potere|peux peux peut pouvons pouvez peuvent|pu|avoir
vouloir|volere|veux veux veut voulons voulez veulent|voulu|avoir
devoir|dovere|dois dois doit devons devez doivent|dû|avoir
savoir|sapere|sais sais sait savons savez savent|su|avoir
voir|vedere|vois vois voit voyons voyez voient|vu|avoir
venir|venire|viens viens vient venons venez viennent|venu|être
tenir|tenere|tiens tiens tient tenons tenez tiennent|tenu|avoir
prendre|prendere|prends prends prend prenons prenez prennent|pris|avoir
mettre|mettere|mets mets met mettons mettez mettent|mis|avoir
partir|partire|pars pars part partons partez partent|parti|être
sortir|uscire|sors sors sort sortons sortez sortent|sorti|être
dormir|dormire|dors dors dort dormons dormez dorment|dormi|avoir
connaître|conoscere|connais connais connaît connaissons connaissez connaissent|connu|avoir
croire|credere|crois crois croit croyons croyez croient|cru|avoir
boire|bere|bois bois boit buvons buvez boivent|bu|avoir
lire|leggere|lis lis lit lisons lisez lisent|lu|avoir
écrire|scrivere|écris écris écrit écrivons écrivez écrivent|écrit|avoir
vivre|vivere|vis vis vit vivons vivez vivent|vécu|avoir
suivre|seguire|suis suis suit suivons suivez suivent|suivi|avoir
ouvrir|aprire|ouvre ouvres ouvre ouvrons ouvrez ouvrent|ouvert|avoir
recevoir|ricevere|reçois reçois reçoit recevons recevez reçoivent|reçu|avoir
attendre|aspettare|attends attends attend attendons attendez attendent|attendu|avoir
finir|finire|finis finis finit finissons finissez finissent|fini|avoir
choisir|scegliere|choisis choisis choisit choisissons choisissez choisissent|choisi|avoir
parler|parlare|parle parles parle parlons parlez parlent|parlé|avoir
manger|mangiare|mange manges mange mangeons mangez mangent|mangé|avoir
commencer|cominciare|commence commences commence commençons commencez commencent|commencé|avoir
acheter|comprare|achète achètes achète achetons achetez achètent|acheté|avoir
appeler|chiamare|appelle appelles appelle appelons appelez appellent|appelé|avoir
envoyer|inviare|envoie envoies envoie envoyons envoyez envoient|envoyé|avoir
mourir|morire|meurs meurs meurt mourons mourez meurent|mort|être
naître|nascere|nais nais naît naissons naissez naissent|né|être
conduire|guidare|conduis conduis conduit conduisons conduisez conduisent|conduit|avoir
courir|correre|cours cours court courons courez courent|couru|avoir
rire|ridere|ris ris rit rions riez rient|ri|avoir
"""

# Spanish: infinitive | Italian | presente (6) | pretérito indefinido (6)
ES = """
ser|essere|soy eres es somos sois son|fui fuiste fue fuimos fuisteis fueron
estar|stare, essere|estoy estás está estamos estáis están|estuve estuviste estuvo estuvimos estuvisteis estuvieron
ir|andare|voy vas va vamos vais van|fui fuiste fue fuimos fuisteis fueron
haber|avere (ausiliare)|he has ha hemos habéis han|hube hubiste hubo hubimos hubisteis hubieron
tener|avere|tengo tienes tiene tenemos tenéis tienen|tuve tuviste tuvo tuvimos tuvisteis tuvieron
hacer|fare|hago haces hace hacemos hacéis hacen|hice hiciste hizo hicimos hicisteis hicieron
poder|potere|puedo puedes puede podemos podéis pueden|pude pudiste pudo pudimos pudisteis pudieron
querer|volere|quiero quieres quiere queremos queréis quieren|quise quisiste quiso quisimos quisisteis quisieron
decir|dire|digo dices dice decimos decís dicen|dije dijiste dijo dijimos dijisteis dijeron
venir|venire|vengo vienes viene venimos venís vienen|vine viniste vino vinimos vinisteis vinieron
poner|mettere|pongo pones pone ponemos ponéis ponen|puse pusiste puso pusimos pusisteis pusieron
salir|uscire|salgo sales sale salimos salís salen|salí saliste salió salimos salisteis salieron
saber|sapere|sé sabes sabe sabemos sabéis saben|supe supiste supo supimos supisteis supieron
ver|vedere|veo ves ve vemos veis ven|vi viste vio vimos visteis vieron
dar|dare|doy das da damos dais dan|di diste dio dimos disteis dieron
traer|portare|traigo traes trae traemos traéis traen|traje trajiste trajo trajimos trajisteis trajeron
oír|udire|oigo oyes oye oímos oís oyen|oí oíste oyó oímos oísteis oyeron
conocer|conoscere|conozco conoces conoce conocemos conocéis conocen|conocí conociste conoció conocimos conocisteis conocieron
dormir|dormire|duermo duermes duerme dormimos dormís duermen|dormí dormiste durmió dormimos dormisteis durmieron
pedir|chiedere|pido pides pide pedimos pedís piden|pedí pediste pidió pedimos pedisteis pidieron
sentir|sentire|siento sientes siente sentimos sentís sienten|sentí sentiste sintió sentimos sentisteis sintieron
pensar|pensare|pienso piensas piensa pensamos pensáis piensan|pensé pensaste pensó pensamos pensasteis pensaron
volver|tornare|vuelvo vuelves vuelve volvemos volvéis vuelven|volví volviste volvió volvimos volvisteis volvieron
jugar|giocare|juego juegas juega jugamos jugáis juegan|jugué jugaste jugó jugamos jugasteis jugaron
empezar|cominciare|empiezo empiezas empieza empezamos empezáis empiezan|empecé empezaste empezó empezamos empezasteis empezaron
encontrar|trovare|encuentro encuentras encuentra encontramos encontráis encuentran|encontré encontraste encontró encontramos encontrasteis encontraron
leer|leggere|leo lees lee leemos leéis leen|leí leíste leyó leímos leísteis leyeron
conducir|guidare|conduzco conduces conduce conducimos conducís conducen|conduje condujiste condujo condujimos condujisteis condujeron
hablar|parlare|hablo hablas habla hablamos habláis hablan|hablé hablaste habló hablamos hablasteis hablaron
comer|mangiare|como comes come comemos coméis comen|comí comiste comió comimos comisteis comieron
vivir|vivere|vivo vives vive vivimos vivís viven|viví viviste vivió vivimos vivisteis vivieron
buscar|cercare|busco buscas busca buscamos buscáis buscan|busqué buscaste buscó buscamos buscasteis buscaron
"""

# False friends: foreign word | what it really means | tempting Italian word | how to say that Italian word
FALSE = {
"en": """
library|biblioteca|libreria|bookshop
parents|genitori|parenti|relatives
factory|fabbrica|fattoria|farm
actually|in realtà|attualmente|currently
eventually|alla fine|eventualmente|possibly
argument|litigio, discussione|argomento|topic
sensible|ragionevole|sensibile|sensitive
morbid|morboso|morbido|soft
magazine|rivista|magazzino|warehouse
camera|macchina fotografica|camera|room
pretend|fingere|pretendere|to expect, to demand
attend|frequentare, partecipare a|attendere|to wait
terrific|fantastico|terrificante|terrifying
confidence|fiducia, sicurezza|confidenza|familiarity
educated|istruito|educato|polite
rumour|voce, pettegolezzo|rumore|noise
lecture|lezione universitaria|lettura|reading
novel|romanzo|novella|short story
annoy|infastidire|annoiare|to bore
notice|avviso|notizia|news
stranger|sconosciuto|straniero|foreigner
crude|grezzo, rozzo|crudo|raw
sympathetic|comprensivo|simpatico|nice
exit|uscita|esito|outcome
firm|ditta|firma|signature
journal|rivista specialistica, diario|giornale|newspaper
estate|tenuta, patrimonio|estate|summer
mansion|villa signorile|mansione|task
cold|freddo|caldo|hot
brave|coraggioso|bravo|good
""",
"fr": """
cave|cantina|cava|la carrière
cantine|mensa|cantina|la cave
salir|sporcare|salire|monter
fermer|chiudere|fermare|arrêter
facteur|postino|fattore|le fermier
gare|stazione|gara|la compétition
timbre|francobollo|timbro|le cachet
magasin|negozio|magazzino|l'entrepôt
morceau|pezzo|morso|la morsure
car|pullman|carro|le char
assez|abbastanza|assai|très
confiture|marmellata|confetti|les dragées
embrasser|baciare|abbracciare|serrer dans ses bras
amende|multa|mandorla|l'amande
panneau|cartello|panno|le chiffon
garder|tenere, custodire|guardare|regarder
collège|scuola media|collegio|l'internat
manche|manica|mancia|le pourboire
sale|sporco|sale|le sel
""",
"es": """
burro|asino|burro|la mantequilla
salir|uscire|salire|subir
subir|salire|subire|sufrir
gamba|gambero|gamba|la pierna
embarazada|incinta|imbarazzata|avergonzada
guardería|asilo nido|guardaroba|el guardarropa
aceite|olio|aceto|el vinagre
largo|lungo|largo|ancho
vaso|bicchiere|vaso|el jarrón
topo|talpa|topo|el ratón
carta|lettera|carta|el papel
oficina|ufficio|officina|el taller
caldo|brodo|caldo|el calor
guardar|conservare|guardare|mirar
seta|fungo|seta|la seda
habitación|camera|abitazione|la vivienda
mancha|macchia|mancia|la propina
éxito|successo|esito|el resultado
suceso|avvenimento|successo|el éxito
primo|cugino|primo|el primero
contestar|rispondere|contestare|protestar
presumir|vantarsi|presumere|suponer
""",
}


def rows(block, n):
    out = [line.split("|") for line in block.strip().split(NL)]
    for r in out:
        assert len(r) == n, r
    return out


def dump(path, data):
    parts = []
    for key, items in data.items():
        body = ("," + NL).join(json.dumps(i, ensure_ascii=False) for i in items)
        parts.append(json.dumps(key) + ":[" + NL + body + NL + "]")
    with open(path, "w", encoding="utf-8", newline=NL) as f:
        f.write("{" + ("," + NL).join(parts) + "}" + NL)
    print(path, {k: len(v) for k, v in data.items()})


def six(s):
    forms = s.split(" ")
    assert len(forms) == 6, s
    return forms


dump("data/verbs.json", {
    "en": [{"v": v, "it": it, "past": p, "pp": pp} for v, p, pp, it in rows(EN, 4)],
    "fr": [{"v": v, "it": it, "pres": six(pr), "pp": pp, "aux": aux} for v, it, pr, pp, aux in rows(FR, 5)],
    "es": [{"v": v, "it": it, "pres": six(pr), "past": six(pa)} for v, it, pr, pa in rows(ES, 4)],
})
dump("data/false-friends.json", {
    lang: [{"w": w, "means": m, "it": it, "say": say} for w, m, it, say in rows(block, 4)]
    for lang, block in FALSE.items()
})

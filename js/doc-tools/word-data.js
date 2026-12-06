/* Compact English lexicon used by the Word Counter's heuristic tagger.
 *
 * This is intentionally a lexicon + suffix approach, not a trained POS model.
 * It gives useful approximate counts for English prose and is labelled as an
 * estimate in the interface. Other languages are counted for words, sentences
 * and punctuation but not assigned part-of-speech labels.
 */

export const PRONOUNS = new Set(`
i me my mine myself we us our ours ourselves you your yours yourself yourselves
he him his himself she her hers herself it its itself they them their theirs themselves
this that these those who whom whose which what whatever whoever whomever whichever
someone somebody something anyone anybody anything everyone everybody everything
no one nobody nothing none each either neither both few many several all any some
one another other others such
`.trim().split(/\s+/));

export const AUXILIARIES = new Set(`
am is are was were be been being have has had having do does did doing
will would shall should can could may might must ought
`.trim().split(/\s+/));

export const COMMON_VERBS = new Set(`
accept achieve add adjust admire admit adopt advise afford agree allow alter analyse analyze
announce answer appear apply appreciate approach approve argue arise arrange arrive ask
assist assume assure attach attack attempt attend attract avoid awake bake balance ban
base bear beat become begin behave believe belong bend bet bind bite blend bless block
blow boil book boost borrow bother bounce break breathe breed bring broadcast build burn
burst buy calculate call calm cancel capture care carry carve catch cause celebrate
change charge chase check cheer choose claim clean clear climb close coach collect combine
come comfort command comment commit communicate compare compete complain complete compose
concentrate concern conclude conduct confirm connect consider consist contain continue
contribute control convert convince cook copy correct cost cough count cover crack crash
create cross cry cure cut damage dance deal decide declare decline decorate decrease
dedicate defend define delay deliver demand demonstrate deny depend describe deserve
design desire destroy detail detect determine develop die differ dig direct disagree
discover discuss dislike display distribute divide do donate double doubt drag draw dream
dress drink drive drop earn ease eat edit educate effect elect embrace employ empty
enable encourage end enjoy ensure enter entertain escape establish estimate evaluate
examine exceed exchange excite excuse exercise exist expand expect experience explain
explore express extend face fail fall favour favor fear feed feel fetch fight figure fill
film find finish fire fit fix flee float flow fly focus fold follow force forget forgive
form found freeze gain gather generate get give go govern grab grant greet grow guarantee
guess guide handle hang happen harm hate have head hear help hide hold hope host hug hunt
hurt identify ignore illustrate imagine implement imply import impose improve include
increase indicate influence inform inherit initiate injure insert insist inspect inspire
install intend interest interpret introduce invent invest investigate invite involve
join joke judge jump keep kick kill kiss knock know label land last laugh launch lead
lean learn leave lend let lie lift light like limit link list listen live load locate
lock look lose love lower maintain make manage mark marry match matter mean measure meet
mention mind miss mix move name need notice obtain occur offer open operate oppose
organise organize overcome owe own pack paint park participate pass pause pay perform
permit persuade pick place plan plant play please point possess post pour practise
practice praise pray predict prefer prepare present preserve press prevent print produce
promise promote propose protect prove provide publish pull purchase push put qualify
question quit raise reach read realise realize receive recognise recognize recommend
record recover reduce refer reflect refuse regard register regret reject relax release
rely remain remember remind remove rent repair repeat replace reply report represent
request require rescue research reserve resist resolve respond rest restore result retain
retire return reveal review ride ring rise risk roll run rush save say search secure see
seek seem select sell send serve set settle shake share shift shine ship shoot shop show
shut sign sing sink sit sleep slide slow smile solve sort sound speak spend split spread
stand start state stay steal step stick stop store strengthen stretch strike struggle
study submit succeed suffer suggest suit supply support suppose surprise survive suspect
swim switch take talk target teach tear tell tend test thank think threaten throw tie
touch train transfer transform translate travel treat trust try turn understand undertake
unite update upgrade use vary visit vote wait wake walk want warn wash watch wear weigh
welcome win wish withdraw wonder work worry write
`.trim().split(/\s+/));

export const COMMON_ADJECTIVES = new Set(`
able absent absolute abstract academic acceptable accurate active actual acute additional
adequate advanced afraid aggressive alive alternative amazing ambitious ancient angry
annual anxious apparent appropriate artificial attractive automatic available average
aware awful bad balanced basic beautiful beneficial best better big bitter black blank
blind blue bold boring brave brief bright brilliant broad broken brown busy calm capable
careful careless central certain cheap cheerful chief chronic civil clean clear clever
close cold comfortable common competitive complete complex confident conscious constant
convenient cool correct costly creative critical crowded cruel curious current daily
dangerous dark dead dear deep definite delicious dependent different difficult digital
direct dirty disabled distinct diverse domestic double dry dual due dull dynamic eager
early easy economic educational effective efficient elderly electric electronic elegant
emotional empty enormous entire equal essential eternal ethical exact excellent exciting
expensive experienced expert explicit external extra extreme fair false familiar famous
fantastic far fast fat favourite favorite federal few fierce final financial fine firm
first fit flat flexible fluent foreign formal former fortunate free frequent fresh friendly
full fun funny future general generous gentle genuine giant glad global golden good
grand grateful great green gross guilty happy hard harsh healthy heavy helpful high
historic holy honest horrible hot huge human humble hungry ideal ill illegal immediate
important impossible impressive independent individual industrial informal initial inner
innocent intense interesting internal international large last late leading legal
legitimate likely limited little live local lonely long loose loud lovely low loyal
lucky mad magic major male marine massive mature maximum mean medical medium mental
mere middle mild military minimum minor mobile modern modest moral mutual narrow national
native natural naval near necessary negative nervous new next nice noble normal notable
novel obvious odd official old only open opposite optimistic ordinary organic original
other outer outstanding overall painful pale parallel particular passive past patient
peaceful perfect permanent personal physical plain pleasant pleased polite poor popular
positive possible potential powerful practical precious precise pregnant prepared present
pretty previous primary prime private probable productive professional profitable
proper proud public pure quick quiet rapid rare raw ready real realistic reasonable
recent red regional regular relative relevant reliable religious remarkable remote
responsible rich right rough round royal rural sad safe satisfactory scared scientific
secondary secret secure senior sensible sensitive separate serious severe sharp short
shy sick significant silent silly similar simple single skilled slight slim slow small
smart smooth social soft solid sorry special specific spectacular spiritual splendid
stable standard steady steep sticky still straight strange strategic strict strong
stupid successful sudden sufficient suitable super sure surprising sweet swift tall
technical temporary tender tense terrible thick thin third thorough tight tiny tired
top total tough traditional tragic tremendous true typical ugly ultimate unable
uncomfortable unconscious unfair unexpected unique universal unknown unusual upper
urban urgent useful usual valid valuable various vast verbal very violent virtual
visible visual vital vivid voluntary vulnerable warm weak wealthy weird welcome western
wet white whole wide wild willing wise wonderful wooden worried wrong yellow young
`.trim().split(/\s+/));

export const COMMON_ADVERBS = new Set(`
about above abroad absent absolutely accidentally accurately across actually additionally
after afterwards again against ago ahead almost alone along already also although always
anyway anywhere apart apparently approximately around aside automatically away back
badly barely basically before behind below beneath beside besides better beyond briefly
brightly carefully certainly clearly closely commonly completely constantly correctly
currently daily deeply definitely deliberately directly downstairs downtown early easily
elsewhere enough entirely equally especially essentially even eventually ever everywhere
exactly extremely fairly finally firmly first forever fortunately frequently fully
generally gently gradually greatly happily hardly heavily here highly honestly hopefully
however immediately increasingly indeed initially instead jointly just largely last
late later lately least less likely literally little locally long loudly low mainly
maybe meanwhile merely mildly mostly much naturally nearly necessarily never nevertheless
newly next nicely no nobody normally not now nowhere obviously occasionally often once
only openly otherwise outside overall particularly perhaps personally please politely
possibly practically precisely probably properly quickly quietly quite rarely rather
really recently regularly relatively repeatedly right roughly sadly safely scarcely
second seldom seriously severely shortly significantly similarly simply since slightly
slowly so softly soon specifically still strongly suddenly surely together tomorrow
tonight too totally truly typically ultimately unfortunately upstairs usually very
virtually well wet widely yesterday yet
`.trim().split(/\s+/));

export const PREPOSITIONS = new Set(`
aboard about above across after against along amid among around as at before behind below
beneath beside besides between beyond by concerning despite down during except for from
in inside into like near of off on onto opposite out outside over past per regarding
round since through throughout till to toward towards under underneath unlike until up
upon versus via with within without
`.trim().split(/\s+/));

export const CONJUNCTIONS = new Set(`
and but or nor for yet so although because since unless until while whereas whether
though if when where why how than that
`.trim().split(/\s+/));

export const DETERMINERS = new Set(`
a an the this that these those my your his her its our their some any no every each
either neither another both few many much more most several all enough
`.trim().split(/\s+/));

/* A curated list of common English proverbs and sayings. Detection is exact
 * phrase matching after normalisation, so it is honest about its limits. */
export const PROVERBS = [
  'a bird in the hand is worth two in the bush',
  'a chain is only as strong as its weakest link',
  'a journey of a thousand miles begins with a single step',
  'a picture is worth a thousand words',
  'a rolling stone gathers no moss',
  'a stitch in time saves nine',
  'actions speak louder than words',
  'all good things must come to an end',
  'all that glitters is not gold',
  'all roads lead to rome',
  'an apple a day keeps the doctor away',
  'an ounce of prevention is worth a pound of cure',
  'as you sow so shall you reap',
  'beauty is in the eye of the beholder',
  'better late than never',
  'better safe than sorry',
  'birds of a feather flock together',
  'blood is thicker than water',
  'cleanliness is next to godliness',
  'curiosity killed the cat',
  'do not count your chickens before they hatch',
  'do not judge a book by its cover',
  'do not put all your eggs in one basket',
  'do not cry over spilled milk',
  'easier said than done',
  'every cloud has a silver lining',
  'every dog has its day',
  'familiarity breeds contempt',
  'fortune favours the bold',
  'fortune favors the bold',
  'good things come to those who wait',
  'haste makes waste',
  'honesty is the best policy',
  'if it ain t broke do not fix it',
  'if you cant beat them join them',
  'ignorance is bliss',
  'it takes two to tango',
  'it is always darkest before the dawn',
  'it is better to be safe than sorry',
  'it is no use crying over spilled milk',
  'it is the thought that counts',
  'knowledge is power',
  'laughter is the best medicine',
  'let sleeping dogs lie',
  'look before you leap',
  'make hay while the sun shines',
  'many hands make light work',
  'money does not grow on trees',
  'necessity is the mother of invention',
  'never judge a book by its cover',
  'never put off until tomorrow what you can do today',
  'no pain no gain',
  'no news is good news',
  'once bitten twice shy',
  'one man s trash is another man s treasure',
  'out of sight out of mind',
  'practice makes perfect',
  'prevention is better than cure',
  'rome was not built in a day',
  'silence is golden',
  'slow and steady wins the race',
  'the early bird catches the worm',
  'the grass is always greener on the other side',
  'the pen is mightier than the sword',
  'the squeaky wheel gets the grease',
  'there is no place like home',
  'there is no smoke without fire',
  'there is no time like the present',
  'time and tide wait for no man',
  'time heals all wounds',
  'time is money',
  'too many cooks spoil the broth',
  'two heads are better than one',
  'when in rome do as the romans do',
  'when the going gets tough the tough get going',
  'where there is a will there is a way',
  'you can lead a horse to water but you cannot make it drink',
  'you cannot judge a book by its cover',
  'you reap what you sow'
];

export function normaliseForProverbs(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

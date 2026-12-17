import type {
  DraftParticipant,
  ExpenseCategory,
  ExpenseDraft,
} from "~/lib/ai/expense";

/**
 * Deterministic, multilingual parser for spoken expenses.
 *
 * Used on the server when no AI provider is configured and in the browser to
 * fill the draft live while the user is still speaking. It never invents an
 * amount or a person: anything it is unsure about stays empty for the user to
 * fill in the preview.
 */

export interface LocalParseResult {
  draft: ExpenseDraft;
  matches: Record<string, never[]>;
  transcript: string;
}

const DIGIT_RANGES: Array<[number, number]> = [
  [0x0966, 0x096f], // Devanagari
  [0x09e6, 0x09ef], // Bengali
  [0x0a66, 0x0a6f], // Gurmukhi
  [0x0ae6, 0x0aef], // Gujarati
  [0x0b66, 0x0b6f], // Odia
  [0x0be6, 0x0bef], // Tamil
  [0x0c66, 0x0c6f], // Telugu
  [0x0ce6, 0x0cef], // Kannada
  [0x0d66, 0x0d6f], // Malayalam
  [0x0660, 0x0669], // Arabic-Indic
  [0x06f0, 0x06f9], // Extended Arabic-Indic
];

/** Convert digits from Indian / Arabic scripts to ASCII. */
export function normalizeDigits(input: string): string {
  let out = "";
  for (const char of input) {
    const code = char.codePointAt(0) ?? 0;
    const range = DIGIT_RANGES.find(([start, end]) => code >= start && code <= end);
    out += range ? String(code - range[0]) : char;
  }
  return out;
}

function parseAmount(raw: string): number {
  const numeric = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.round(numeric * 100);
}

const CURRENCY =
  "₹|rs\\.?|inr|rupees?|rupaye?|rupiya|रुपये?|रुपए?|रुपया|टका|টাকা|ரூபாய்|ரூபா|రూపాయలు|రూపాయి|രൂപ|ರೂಪಾಯಿ|રૂપિયા|ਰੁਪਏ|روپے|روپیہ";

function findAmountMinor(text: string): number | null {
  const pre = new RegExp(`(?:${CURRENCY})\\s*(\\d[\\d,]*(?:\\.\\d{1,2})?)`, "i");
  const post = new RegExp(`(\\d[\\d,]*(?:\\.\\d{1,2})?)\\s*(?:${CURRENCY})`, "i");
  const bare = /(\d[\d,]*(?:\.\d{1,2})?)/;
  const match = text.match(pre) || text.match(post) || text.match(bare);
  if (!match) return null;
  const minor = parseAmount(match[1]);
  return minor > 0 ? minor : null;
}

const CATEGORY_KEYWORDS: Record<Exclude<ExpenseCategory, "other">, string[]> = {
  food: [
    "dinner", "lunch", "breakfast", "brunch", "food", "coffee", "cafe",
    "pizza", "restaurant", "biryani", "snack", "chai", "khana", "tiffin",
    "खाना", "खाने", "लंच", "डिनर", "नाश्ता", "चाय", "रेस्टोरेंट", "बिरयानी",
    "जेवण", "खाणं", "कॉफी", "नाश्ता", "चहा",
    "খাবার", "লাঞ্চ", "ডিনার", "নাস্তা", "কফি",
    "சாப்பாடு", "உணவு", "டிபன்", "பிரியாணி",
    "భోజనం", "టిఫిన్", "భోజనాలు", "బిర్యానీ",
    "ಆಹಾರ", "ಭೋಜನ", "ಉಪಹಾರ", "ಬಿರಿಯಾನಿ", "ಟಿಫಿನ್", "ಟಿಫಿನ್", "ಕಾಫಿ", "ಚಹಾ",
    "ഭക്ഷണം", "ഭക്ഷണ", "ചായ",
    "ભોજન", "ભોજન", "નાસ્તો", "ચા",
    "ਖਾਣਾ", "ਚਾਹ", "ਨਾਸ਼ਤਾ",
    "کھانا", "لنچ", "ڈنر", "چائے", "ناشتہ",
  ],
  cabs: [
    "cab", "taxi", "uber", "ola", "auto", "rickshaw", "metro", "bus",
    "train", "ride", "petrol", "diesel",
    "कैब", "टैक्सी", "ऑटो", "रिक्शा", "मेट्रो", "बस", "ट्रेन", "पेट्रोल",
    "टॅक्सी", "रिक्षा",
    "রিকশা", "ট্যাক্সি", "বাস", "ট্রেন",
    "டாக்சி", "பேருந்து", "ரயில்", "ஆட்டோ",
    "టాక్సీ", "బస్సు", "రైలు", "ఆటో",
    "ಟ್ಯಾಕ್ಸಿ", "ಬಸ್", "ರೈಲು", "ಆಟೋ",
    "ടാക്സി", "ബസ്", "ട്രെയിൻ", "ഓട്ടോ",
    "ટેક્સી", "બસ", "ટ્રેન", "રિક્ષા",
    "ਟੈਕਸੀ", "ਬੱਸ", "ਰੇਲ", "ਆਟੋ",
    "ٹیکسی", "بس", "ٹرین", "رکشہ",
  ],
  groceries: [
    "grocery", "groceries", "kirana", "vegetable", "vegetables", "sabzi",
    "milk", "doodh", "fruit", "fruits", "market",
    "किराना", "सब्जी", "सब्जियां", "दूध", "फल", "बाजार",
    "মুদি", "বাজার", "সবজি", "দুধ", "ফল",
    "காய்கறி", "காய்கறிகள்", "பால்", "பழம்", "சந்தை", "மளிகை",
    "కూరగాయలు", "పాలు", "పండ్లు", "మార్కెట్", "కిరాణా",
    "ಕಿರಾಣಿ", "ತರಕಾರಿ", "ಹಾಲು", "ಮಾರುಕಟ್ಟೆ",
    "പലചരക്ക്", "പച്ചക്കറി", "പാൽ", "മാർക്കറ്റ്",
    "કરિયાણા", "શાકભાજી", "દૂધ", "બજાર",
    "ਕਿਰਾਨਾ", "ਸਬਜ਼ੀ", "ਦੁੱਧ", "ਬਾਜ਼ਾਰ",
    "کریانہ", "سبزی", "دودھ", "بازار",
  ],
  hospital: [
    "doctor", "hospital", "clinic", "medicine", "medicines", "medical",
    "pharmacy", "dawa", "tablet",
    "दवा", "दवाई", "डॉक्टर", "अस्पताल", "क्लिनिक", "मेडिकल",
    "ওষুধ", "ডাক্তার", "হাসপাতাল", "ক্লিনিক",
    "மருத்துவர்", "மருந்து", "மருத்துவமனை", "மாத்திரை",
    "డాక్టర్", "మందు", "మందులు", "ఆసుపత్రి", "క్లినిక్",
    "ವೈದ್ಯರು", "ಔಷಧ", "ಆಸ್ಪತ್ರೆ", "ಕ್ಲಿನಿಕ್",
    "ഡോക്ടർ", "മരുന്ന്", "ആശുപത്രി", "ക്ലിനിക്",
    "ડૉક્ટર", "દવા", "હોસ્પિટલ", "ક્લિનિક",
    "ਡਾਕਟਰ", "ਦਵਾਈ", "ਹਸਪਤਾਲ", "ਕਲੀਨਿਕ",
    "ڈاکٹر", "دوا", "ہسپتال", "کلینک",
  ],
  shopping: [
    "shopping", "clothes", "shirt", "shoes", "mall", "kapde", "dress",
    "gift", "amazon", "flipkart", "myntra",
    "कपड़े", "शॉपिंग", "जूते", "मॉल", "गिफ्ट",
    "শপিং", "জামা", "জুতো", "মল",
    "ஷாப்பிங்", "துணி", "கடை", "ஷூ",
    "షాపింగ్", "బట్టలు", "షూ", "మాల్",
    "ಶಾಪಿಂಗ್", "ಬಟ್ಟೆ", "ಚಪ್ಪಲಿ", "ಮಾಲ್",
    "ഷോപ്പിംഗ്", "വസ്ത്രം", "ചെരുപ്പ്", "മാൾ",
    "શોપિંગ", "કપડાં", "બૂટ", "મોલ",
    "ਖਰੀਦਦਾਰੀ", "ਕੱਪੜੇ", "ਜੁੱਤੇ", "ਮੌਲ",
    "شاپنگ", "کپڑے", "جوتے", "مال",
  ],
  bills: [
    "bill", "bills", "electricity", "bijli", "recharge", "mobile",
    "internet", "wifi", "broadband", "gas", "cylinder", "water", "rent",
    "बिजली", "बिल", "रिचार्ज", "गैस", "पानी", "इंटरनेट", "किराया",
    "বিদ্যুৎ", "বিল", "রিচার্জ", "গ্যাস", "পানি", "ইন্টারনেট", "ভাড়া",
    "மின்சாரம்", "பில்", "ரீசார்ஜ்", "கேஸ்", "தண்ணீர்", "இணையம்", "வாடகை",
    "కరెంట్", "బిల్లు", "రీచార్జ్", "గ్యాస్", "నీళ్లు", "ఇంటర్నెట్", "అద్దె",
    "ವಿದ್ಯುತ್", "ಬಿಲ್", "ರೀಚಾರ್ಜ್", "ಗ್ಯಾಸ್", "ನೀರು", "ಇಂಟರ್ನೆಟ್", "ಬಾಡಿಗೆ",
    "വൈദ്യുതി", "ബിൽ", "റീചാർജ്", "ഗ്യാസ്", "വെള്ളം", "ഇന്റർനെറ്റ്", "വാടക",
    "વીજળી", "બિલ", "રિચાર્જ", "ગેસ", "પાણી", "ઇન્ટરનેટ", "ભાડું",
    "ਬਿਜਲੀ", "ਬਿੱਲ", "ਰੀਚਾਰਜ", "ਗੈਸ", "ਪਾਣੀ", "ਇੰਟਰਨੈੱਟ", "ਕਿਰਾਇਆ",
    "بجلی", "بل", "ریچارج", "گیس", "پانی", "انٹرنیٹ", "کرایہ",
  ],
};

const CATEGORY_ORDER: Array<Exclude<ExpenseCategory, "other">> = [
  "hospital",
  "groceries",
  "cabs",
  "food",
  "shopping",
  "bills",
];

const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  food: "Food",
  cabs: "Cab",
  shopping: "Shopping",
  bills: "Bill",
  groceries: "Groceries",
  hospital: "Hospital",
  other: "Expense",
};

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isAsciiWord(keyword: string): boolean {
  return /^[a-z0-9 ]+$/i.test(keyword);
}

function hasKeyword(haystack: string, keyword: string): boolean {
  if (!keyword) return false;
  if (isAsciiWord(keyword)) {
    return new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(keyword.toLowerCase())}(?:[^a-z0-9]|$)`, "i").test(
      haystack,
    );
  }
  return haystack.includes(keyword);
}

function detectCategory(
  text: string,
): { category: ExpenseCategory; matchedKeyword: string | null } {
  const lower = text.toLowerCase();
  for (const category of CATEGORY_ORDER) {
    for (const keyword of CATEGORY_KEYWORDS[category]) {
      if (hasKeyword(lower, keyword.toLowerCase()) || text.includes(keyword)) {
        return { category, matchedKeyword: keyword };
      }
    }
  }
  return { category: "other", matchedKeyword: null };
}

const DESCRIPTION_CUT =
  /\s+(?:with|between|among|and|split|divide|divided|share|shared|equally|equal|amongst|बांट|बाँट|बराबर|के\s*साथ|के\s*बीच|और|साथ|सोबत|बरोबर|आणि|সাথে|এবং|আর|மற்றும்|உடன்|మరియు|తో|ಮತ್ತು|ಜೊತೆ|കൂടെ|ഒപ്പം|સાથે|અને|ਨਾਲ|ਅਤੇ|اور|ساتھ|کے\s*ساتھ)\b|[,.;!?]/i;

function detectDescription(
  text: string,
  category: ExpenseCategory,
  matchedKeyword: string | null,
): string {
  const explicit = text.match(
    /(?:for|on|at|about|for a|for the)\s+([\p{L}][\p{L}\p{N}\s'&-]{1,40})/iu,
  );
  if (explicit) {
    const cut = explicit[1].split(DESCRIPTION_CUT)[0].trim();
    const cleaned = cut
      .replace(/\s+/g, " ")
      .replace(/^(?:a|an|the)\s+/i, "")
      .trim();
    if (cleaned.length >= 2) {
      return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
  }
  if (category !== "other" && matchedKeyword) {
    // Use the spoken keyword when it is a readable title (e.g. "Lunch", "Cab").
    const keyword = matchedKeyword.trim();
    if (keyword.length >= 3 && /^[\p{L}][\p{L}\s-]+$/u.test(keyword)) {
      return keyword.charAt(0).toUpperCase() + keyword.slice(1);
    }
  }
  return CATEGORY_LABEL[category];
}

const NAME_CONNECTORS = new Set([
  "with", "between", "among", "amongst", "and",
  "aur", "saath", "sath", "beech", "bich",
  "और", "साथ", "बीच", "सोबत", "बरोबर", "आणि", "सह",
  "এবং", "আর", "ও", "সাথে", "মধ্যে",
  "மற்றும்", "உடன்", "இடையே",
  "మరియు", "తో", "మధ్య",
  "ಮತ್ತು", "ಜೊತೆ", "ನಡುವೆ",
  "മറ്റും", "കൂടെ", "ഒപ്പം", "ഇടയിൽ",
  "અને", "સાથે", "વચ્ચે",
  "ਅਤੇ", "ਨਾਲ", "ਵਿਚਕਾਰ",
  "اور", "ساتھ", "درمیان",
]);

const STOP_WORDS = new Set([
  // English function words and split vocabulary
  "a", "an", "the", "i", "me", "my", "mine", "myself", "you", "your", "we",
  "us", "our", "he", "she", "it", "they", "them", "his", "her", "their",
  "is", "are", "was", "were", "be", "been", "am", "being", "to", "of", "in",
  "on", "at", "for", "from", "by", "as", "into", "about", "this", "that",
  "these", "those", "there", "here", "who", "what", "where", "when", "why",
  "how", "which", "have", "has", "had", "do", "does", "did", "will", "would",
  "should", "could", "can", "may", "might", "must", "not", "no", "yes", "ok",
  "okay", "please", "just", "only", "also", "too", "all", "some", "any",
  "then", "than", "so", "but", "if", "or", "while", "each", "per", "every",
  "split", "equally", "equal", "divide", "divided", "share", "shared",
  "pay", "paid", "spend", "spent", "paying", "total", "amount", "cost",
  "bill", "bills", "expense", "money", "rupees", "rupee", "rs", "inr", "cash",
  "upi", "custom", "different", "unequal", "between", "among", "with", "and",
  "people", "person", "peoples", "friends", "friend", "guys", "everyone",
  "everybody", "everyone's", "group", "today", "yesterday", "tomorrow",
  "morning", "afternoon", "evening", "night", "was", "were", "went", "going",
  "add", "make", "change", "remove", "set", "update", "to", "my", "share",
  "part", "contribution", "each", "equal", "equally", "together", "me",
  "lunch", "dinner", "breakfast", "brunch", "food", "coffee", "cafe", "snack",
  "snacks", "biryani", "pizza", "restaurant", "cab", "taxi", "uber", "ola",
  "auto", "rickshaw", "metro", "bus", "train", "ride", "petrol", "diesel",
  "grocery", "groceries", "kirana", "vegetable", "vegetables", "sabzi", "milk",
  "doodh", "fruit", "fruits", "market", "doctor", "hospital", "clinic",
  "medicine", "medicines", "medical", "pharmacy", "dawa", "tablet", "shopping",
  "clothes", "shirt", "shoes", "mall", "kapde", "dress", "gift", "electricity",
  "bijli", "recharge", "mobile", "internet", "wifi", "broadband", "gas",
  "cylinder", "water", "rent", "ticket", "tickets", "movie", "movies",
  // Hindi / Marathi
  "मैं", "मुझे", "मेरा", "मेरी", "मेरे", "हम", "हमें", "हमारा", "हमारी",
  "आप", "तुम", "वह", "वे", "यह", "का", "की", "के", "को", "में", "पर", "से",
  "और", "साथ", "बीच", "बराबर", "बांट", "बाँट", "बांटो", "करो", "करना", "किया",
  "हुआ", "हुई", "हुए", "था", "थी", "थे", "है", "हैं", "गया", "गई", "गए", "लिए",
  "रुपये", "रुपए", "रुपया", "पैसे", "पैसा", "खाना", "खाने", "लंच", "डिनर",
  "नाश्ता", "चाय", "दोस्त", "दोस्तों", "लोग", "सब", "कुल", "बिल", "किराया",
  "लिया", "दिया", "दिए", "डालो", "जोड़ो", "हटाओ", "बदलो", "कम", "ज़्यादा",
  // Bengali
  "আমি", "আমাকে", "আমার", "আমরা", "তুমি", "আপনি", "সে", "এবং", "আর", "ও",
  "সাথে", "মধ্যে", "এর", "কে", "টা", "টাকা", "খাবার", "লাঞ্চ", "ডিনার",
  "বন্ধু", "বন্ধুরা", "সব", "মোট", "বিল", "ভাগ", "সমান", "করো", "করুন",
  "হয়েছে", "আজ", "গতকাল", "কাল", "আমাদের", "আরও",
  // Tamil
  "நான்", "என்", "என்னை", "நாங்கள்", "நீ", "அவர்", "மற்றும்", "உடன்",
  "இடையே", "க்கு", "ஐ", "இல்", "ரூபாய்", "சாப்பாடு", "உணவு", "நண்பன்",
  "நண்பர்கள்", "எல்லாம்", "மொத்தம்", "பில்", "பங்கு", "சமமாக", "பிரி",
  // Telugu
  "నేను", "నా", "నన్ను", "మేము", "మనం", "నువ్వు", "అతను", "మరియు", "తో",
  "మధ్య", "కి", "ను", "లో", "రూపాయలు", "భోజనం", "టిఫిన్", "స్నేహితులు",
  "అందరూ", "మొత్తం", "బిల్లు", "వాటా", "సమానంగా", "పంచు",
  // Kannada
  "ನಾನು", "ನನ್ನ", "ನಮ್ಮ", "ನೀನು", "ಅವರು", "ಮತ್ತು", "ಜೊತೆ", "ನಡುವೆ",
  "ಗೆ", "ಅನ್ನು", "ರೂಪಾಯಿ", "ಆಹಾರ", "ಭೋಜನ", "ಸ್ನೇಹಿತರು", "ಎಲ್ಲಾ", "ಒಟ್ಟು",
  "ಬಿಲ್", "ಪಾಲು", "ಸಮಾನವಾಗಿ", "ಹಂಚಿ",
  // Malayalam
  "ഞാൻ", "എന്റെ", "ഞങ്ങൾ", "നീ", "അവൻ", "അവർ", "ഒപ്പം", "കൂടെ", "ഇടയിൽ",
  "ന്", "ഇൽ", "രൂപ", "ഭക്ഷണം", "സുഹൃത്തുക്കൾ", "എല്ലാം", "ആകെ", "ബിൽ",
  "വിഹിതം", "തുല്യമായി", "പങ്കിടുക",
  // Gujarati
  "હું", "મને", "મારું", "અમે", "તું", "તમે", "તે", "અને", "સાથે", "વચ્ચે",
  "નું", "ને", "માં", "રૂપિયા", "ભોજન", "મિત્રો", "બધા", "કુલ", "બિલ", "ભાગ",
  "સમાન", "વહેંચો",
  // Punjabi
  "ਮੈਂ", "ਮੈਨੂੰ", "ਮੇਰਾ", "ਅਸੀਂ", "ਤੂੰ", "ਤੁਸੀਂ", "ਉਹ", "ਅਤੇ", "ਨਾਲ",
  "ਵਿਚਕਾਰ", "ਦਾ", "ਦੀ", "ਦੇ", "ਨੂੰ", "ਵਿੱਚ", "ਰੁਪਏ", "ਖਾਣਾ", "ਦੋਸਤ",
  "ਸਾਰੇ", "ਕੁੱਲ", "ਬਿੱਲ", "ਹਿੱਸਾ", "ਬਰਾਬਰ", "ਵੰਡੋ",
  // Urdu
  "میں", "مجھے", "میرا", "ہم", "تم", "آپ", "وہ", "اور", "ساتھ", "درمیان",
  "کا", "کی", "کے", "کو", "میں", "سے", "روپے", "کھانا", "دوست", "سب",
  "کل", "بل", "حصہ", "برابر", "تقسیم",
  // Marathi
  "आज", "आणि", "सोबत", "बरोबर", "सह", "चा", "ची", "चे", "ला", "चं", "मध्ये",
  "खाल्लं", "घेतलं", "गेलो", "रुपये", "रुपए", "पैसे", "खाणं", "जेवण", "चहा",
  // Romanised Hinglish
  "main", "mein", "mujhe", "mera", "meri", "mere", "hum", "humne", "aap",
  "tum", "wo", "yeh", "ka", "ki", "ke", "ko", "se", "par", "aur", "saath",
  "sath", "beech", "bich", "barabar", "baant", "banto", "karo", "karna",
  "kiya", "hua", "hui", "hue", "tha", "thi", "the", "hai", "hain", "gaya",
  "gayi", "gaye", "liye", "rupaye", "rupiya", "paise", "paisa", "khana",
  "khane", "dost", "doston", "log", "sab", "kul", "bhar", "diya", "liya",
  "daalo", "jodo", "hatao", "badlo", "zyada", "kam", "wala", "wali", "wale",
]);

/** Words that attach to the previous name ("Rohan ke saath", "रोहन के साथ"). */
const POSTPOSITIONS = new Set([
  "ke", "ki", "ka", "के", "की", "का", "এর", "ের", "ன்", "யின்",
  "کے", "کی", "کا",
]);

/** Connectors that are glued to the end of a name ("சாராவுடன்", "ரோஹனுடன்"). */
const GLUED_CONNECTORS = [
  "வுடன்", "உடன்", "வோடு", "ஓடு", "னுடன்", "னோடு", "తో", "జೊತೆ", "ಕೂಡ", "ಜೊತೆ",
  "യോട്", "നോട്",
];

function gluedConnectorStem(token: string): string | null {
  if (isLatin(token)) return null;
  for (const suffix of GLUED_CONNECTORS) {
    if (token.endsWith(suffix)) {
      const stem = token.slice(0, -suffix.length);
      if (stem.length >= 2) return stem;
    }
  }
  return null;
}

/** Category and currency words in every supported language, used to avoid
 *  mistaking them for a person's name. */
const NON_NAME_WORDS = new Set<string>();
for (const keywords of Object.values(CATEGORY_KEYWORDS)) {
  for (const keyword of keywords) NON_NAME_WORDS.add(keyword.toLowerCase());
}
for (const word of [
  "₹", "rs", "rs.", "inr", "rupee", "rupees", "rupaye", "rupaya", "rupiya",
  "रुपये", "रुपए", "रुपया", "टका", "টাকা", "ரூபாய்", "ரூபா", "రూపాయలు",
  "రూపాయి", "രൂപ", "ರೂಪಾಯಿ", "રૂપિયા", "ਰੁਪਏ", "روپے", "روپیہ", "টাকায়",
  "रुपयों", "rुपये", "ripaye", "taka", "takar", "rubai", "rupaay",
]) {
  NON_NAME_WORDS.add(word.toLowerCase());
}

/**
 * Strip common case/postposition suffixes that are glued to a name in Indian
 * languages: Bengali "রোহানের", Tamil "சாராவுடன்", Telugu "రోహన్‌తో", etc.
 * Only strips when a readable stem (≥ 2 chars) remains.
 */
function stripNameSuffix(token: string): string {
  const suffixes: Array<[RegExp, string]> = [
    [/(?:ের|এর)$/u, ""], // Bengali genitive
    [/(?:வுடன்|உடன்|வோடு|ஓடு)$/u, ""], // Tamil "with"
    [/(?:னுடன்|னோடு)$/u, ""], // Tamil after -n
    [/(?:తో|కి|కు)$/u, ""], // Telugu "with / to"
    [/(?:ಜೊತೆ|ಒಂದಿಗೆ|ಗೆ)$/u, ""], // Kannada
    [/(?:യോട്|നോട്|ക്ക്)$/u, ""], // Malayalam
  ];
  for (const [pattern, replacement] of suffixes) {
    if (pattern.test(token)) {
      const stem = token.replace(pattern, replacement);
      if (stem.length >= 2) return stem;
    }
  }
  return token;
}

const SCRIPT_RANGES: Array<[RegExp, string]> = [
  [/[\u0900-\u097f]/, "Devanagari"],
  [/[\u0980-\u09ff]/, "Bengali"],
  [/[\u0a00-\u0a7f]/, "Gurmukhi"],
  [/[\u0a80-\u0aff]/, "Gujarati"],
  [/[\u0b00-\u0b7f]/, "Odia"],
  [/[\u0b80-\u0bff]/, "Tamil"],
  [/[\u0c00-\u0c7f]/, "Telugu"],
  [/[\u0c80-\u0cff]/, "Kannada"],
  [/[\u0d00-\u0d7f]/, "Malayalam"],
  [/[\u0600-\u06ff]/, "Arabic"],
];

function tokenize(text: string): string[] {
  return text
    .split(/[\s,.;:!?()"'“”‘’]+/u)
    .map((token) => token.replace(/^[-–—]+|[-–—]+$/g, ""))
    .filter(Boolean);
}

function isLatin(token: string): boolean {
  return /^[A-Za-z][A-Za-z'.-]*$/.test(token);
}

function isNumericToken(token: string): boolean {
  return /^[\d,]+(?:\.\d+)?$/.test(token);
}

function titleCaseLatin(token: string): string {
  return token
    .split("-")
    .map((part) =>
      part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : part,
    )
    .join("-");
}

function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").replace(/^[-'’]+|[-'’]+$/g, "").trim();
}

function extractNames(text: string): string[] {
  const tokens = tokenize(text);
  const names: string[] = [];
  const seen = new Set<string>();

  const addName = (parts: string[]) => {
    const joined = cleanName(parts.map(stripNameSuffix).join(" "));
    if (!joined) return;
    const key = joined.toLowerCase();
    if (key === "you" || key === "me") return;
    if (STOP_WORDS.has(key)) return;
    if (seen.has(key)) return;
    seen.add(key);
    names.push(joined);
  };

  const isCandidate = (token: string): boolean => {
    if (!token) return false;
    const lower = token.toLowerCase();
    if (isNumericToken(token)) return false;
    if (NAME_CONNECTORS.has(lower)) return false;
    if (STOP_WORDS.has(lower)) return false;
    if (NON_NAME_WORDS.has(lower)) return false;
    if (isLatin(token)) {
      if (/^[A-Z]/.test(token)) return token.length >= 2;
      // Lowercase Latin words ("with ayesha", "rohan ke saath") are accepted
      // unless they are common words / categories from the stop lists.
      return token.length >= 3;
    }
    return token.length >= 2;
  };

  let collecting = false;
  let current: string[] = [];
  const flush = () => {
    if (current.length) addName(current);
    current = [];
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const lower = token.toLowerCase();
    if (NAME_CONNECTORS.has(lower)) {
      // "Ayesha, Sara and Rohan" / "आयशा और सारा" / "ரோஹன் மற்றும் சாரா":
      // names listed just before the connector belong to the same list. Walk
      // back until a stop word, skipping a postposition like "ke"/"के".
      let back = i - 1;
      let steps = 0;
      while (back >= 0 && steps < 5) {
        const prev = tokens[back];
        if (POSTPOSITIONS.has(prev.toLowerCase())) {
          back -= 1;
          steps += 1;
          continue;
        }
        if (!isCandidate(prev)) break;
        addName([isLatin(prev) ? titleCaseLatin(prev) : prev]);
        back -= 1;
        steps += 1;
      }
      flush();
      collecting = true;
      continue;
    }

    // A name with the connector glued on ("சாராவுடன்" = "with Sara").
    const glued = gluedConnectorStem(token);
    if (glued) {
      if (isCandidate(glued)) addName([glued]);
      flush();
      collecting = true;
      continue;
    }

    if (!collecting) continue;

    if (!isCandidate(token)) {
      flush();
      collecting = false;
      continue;
    }

    if (current.length >= 2) flush();
    current.push(isLatin(token) ? titleCaseLatin(token) : token);
  }
  flush();

  return names.slice(0, 12);
}

function detectSplitMode(text: string): "equal" | "unequal" {
  const lower = text.toLowerCase();
  if (
    /unequal|not equally|not equal|custom (?:amount|amounts|split|share|shares)|different (?:amount|amounts|share|shares)|अलग[- ]?अलग|बराबर नहीं|असमान|अलग अलग/.test(
      lower,
    )
  ) {
    return "unequal";
  }
  return "equal";
}

/** Parse a spoken transcript into a reviewable expense draft. */
export function parseExpenseLocally(transcript: string): LocalParseResult {
  const normalized = normalizeDigits(transcript.trim()).replace(/\s+/g, " ");
  const totalMinor = findAmountMinor(normalized);
  const { category, matchedKeyword } = detectCategory(normalized);
  const description = detectDescription(normalized, category, matchedKeyword);
  const names = extractNames(normalized);
  const splitMode = detectSplitMode(normalized);

  const participants: DraftParticipant[] = [
    { name: "You", amountMinor: null, isCreator: true },
    ...names.map((name) => ({
      name,
      amountMinor: null,
      isCreator: false,
    })),
  ];

  const missing: string[] = [];
  if (totalMinor === null) missing.push("total");
  if (names.length === 0) missing.push("participants");

  const draft: ExpenseDraft = {
    totalMinor,
    description,
    merchant: null,
    category: category === "other" ? "other" : category,
    date: null,
    splitMode,
    participants,
    paidBy: "You",
    paymentStatus: null,
    missing,
    question:
      totalMinor === null
        ? "How much was the total?"
        : names.length === 0
          ? "Who should split this with you?"
          : null,
  };

  return { draft, matches: {}, transcript };
}

/** Add a short hint describing the language/script recognised in a transcript. */
export function detectTranscriptScript(transcript: string): string | null {
  for (const [pattern, label] of SCRIPT_RANGES) {
    if (pattern.test(transcript)) return label;
  }
  return null;
}

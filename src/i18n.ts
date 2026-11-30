const dictionary = {
  app: ['Udhaar Khata','उधार खाता'], customers: ['Customers','ग्राहक'], reports: ['Reports','रिपोर्ट'], settings: ['Settings','सेटिंग्स'],
  homeLabel: ['Your store ledger','आपकी दुकान का खाता'], receive: ['Total to receive','कुल लेना है'], search: ['Search customers','ग्राहक खोजें'],
  addCustomer: ['Add customer','ग्राहक जोड़ें'], editCustomer: ['Edit customer','ग्राहक बदलें'], name: ['Name','नाम'], phone: ['Mobile number','मोबाइल नंबर'], address: ['Address (optional)','पता (वैकल्पिक)'],
  save: ['Save','सहेजें'], cancel: ['Cancel','रद्द करें'], edit: ['Edit','बदलें'], delete: ['Delete','हटाएँ'], back: ['Back','वापस'],
  none: ['Your customer list is empty','ग्राहक सूची खाली है'], noneHelp: ['Add a customer to start recording credit.','उधार दर्ज करने के लिए ग्राहक जोड़ें।'],
  noMatches: ['No customers match your search','कोई ग्राहक नहीं मिला'], noEntries: ['No transactions yet','अभी कोई लेनदेन नहीं है'],
  noEntriesHelp: ['Use the buttons below to record credit or a payment.','उधार या भुगतान दर्ज करने के लिए नीचे के बटन दबाएँ।'],
  gave: ['You Gave','आपने दिए'], got: ['You Got','आपको मिले'], owes: ['To receive','लेना है'], settled: ['Settled','हिसाब बराबर'], advance: ['Advance','अग्रिम'],
  amount: ['Amount','राशि'], date: ['Date','तारीख'], note: ['Note (optional)','नोट (वैकल्पिक)'], clear: ['Clear','साफ़ करें'], erase: ['Erase digit','अंक हटाएँ'],
  customerError: ['Enter a customer name.','ग्राहक का नाम डालें।'],
  duplicate: ['A customer already uses this mobile number.','इस नंबर का ग्राहक पहले से मौजूद है।'], missing: ['This record is no longer available.','यह रिकॉर्ड अब उपलब्ध नहीं है।'],
  entryLocked: ['This entry is linked to a reversal.','यह लेनदेन एक उलट प्रविष्टि से जुड़ा है।'],
  entryError: ['Enter a valid date and an amount from ₹0.01 to ₹9,99,99,99,999.99.','सही तारीख और ₹0.01 से ₹9,99,99,99,999.99 तक की राशि डालें।'],
  generalError: ['Something went wrong. Please try again.','कुछ गड़बड़ हुई। फिर कोशिश करें।'], quota: ['Storage is full. Export a backup before freeing space.','स्टोरेज भर गया है। जगह खाली करने से पहले बैकअप लें।'],
  saved: ['Saved','सहेजा गया'], entrySaved: ['Transaction saved','लेनदेन सहेजा गया'], removed: ['Deleted','हटा दिया गया'],
  deleteCustomer: ['Delete this customer and all their transactions?','ग्राहक और उनके सभी लेनदेन हटाएँ?'], deleteEntry: ['Delete this transaction?','यह लेनदेन हटाएँ?'],
  whatsapp: ['WhatsApp','व्हाट्सऐप'], sms: ['SMS','एसएमएस'], share: ['Share ledger image','खाते की तस्वीर साझा करें'], imageError: ['The ledger image could not be created.','खाते की तस्वीर नहीं बन सकी।'],
  today: ['Today','आज'], week: ['This week','इस हफ़्ते'], month: ['This month','इस महीने'], custom: ['Custom range','चुनी हुई अवधि'],
  start: ['From','से'], end: ['To','तक'], given: ['Total given','कुल उधार दिया'], received: ['Total received','कुल भुगतान मिला'], pending: ['Pending at end date','अंतिम तारीख पर बकाया'], invalidRange: ['Choose a valid date range.','सही तारीखें चुनें।'],
  language: ['App language','ऐप की भाषा'], speechLanguage: ['Voice language','बोलने की भाषा'], theme: ['Appearance','रंग-रूप'], light: ['Light','हल्का'], dark: ['Dark','गहरा'], system: ['System default','फ़ोन जैसा'],
  data: ['Data & backups','डेटा और बैकअप'], backup: ['Export backup','बैकअप डाउनलोड करें'], restore: ['Restore backup','बैकअप वापस लाएँ'], replace: ['Replace all customers and transactions with this backup?','सभी ग्राहक और लेनदेन इस बैकअप से बदलें?'],
  backupError: ['Choose a valid Udhaar Khata backup.','उधार खाते का सही बैकअप चुनें।'], restored: ['Backup restored','बैकअप वापस आ गया'], exported: ['Backup downloaded','बैकअप डाउनलोड हुआ'],
  reminders: ['Weekly backup reminder','साप्ताहिक बैकअप याद दिलाएँ'], backupDue: ['It’s time to export a backup.','बैकअप लेने का समय हो गया है।'],
  storage: ['Protect local storage','स्थानीय स्टोरेज सुरक्षित करें'], persisted: ['Persistent storage is enabled.','स्थायी स्टोरेज चालू है।'], denied: ['The browser did not grant persistent storage.','ब्राउज़र ने स्थायी स्टोरेज की अनुमति नहीं दी।'],
  pin: ['4-digit PIN','4 अंकों का पिन'], setPin: ['Set PIN','पिन लगाएँ'], removePin: ['Remove PIN','पिन हटाएँ'], pinHelp: ['The PIN locks this app on this device.','पिन इस फ़ोन पर ऐप लॉक करता है।'],
  unlock: ['Unlock','खोलें'], wrongPin: ['Enter the correct 4-digit PIN.','सही 4 अंकों का पिन डालें।'], pinInvalid: ['Enter exactly 4 digits.','ठीक 4 अंक डालें।'],
  install: ['Install app','ऐप इंस्टॉल करें'], later: ['Later','बाद में'], iphone: ['On iPhone, open Share → Add to Home Screen.','iPhone पर शेयर → होम स्क्रीन पर जोड़ें चुनें।'],
  holdMic: ['Hold to speak','दबाकर बोलें'], releaseMic: ['Release to review','जाँचने के लिए छोड़ें'], listening: ['Listening…','सुन रहे हैं…'], stop: ['Stop listening','सुनना बंद करें'],
  voiceUnsupported: ['Voice is unavailable in this browser. You can type instead.','इस ब्राउज़र में बोलकर दर्ज नहीं कर सकते। टाइप करें।'],
  micDenied: ['Allow microphone access in your browser, or type instead.','माइक्रोफ़ोन की अनुमति दें या टाइप करें।'],
  voiceError: ['Voice couldn’t connect. Check your connection or type instead.','बोलने की सेवा नहीं मिली। कनेक्शन देखें या टाइप करें।'],
  noSpeech: ['No clear speech detected. Try again or type instead.','आवाज़ साफ़ नहीं आई। फिर बोलें या टाइप करें।'],
  voiceReview: ['Review voice entry','बोली गई जानकारी जाँचें'], voiceHint: ['Try “Ramesh ko 500 rupees udhaar diya”','कहें “रमेश को 500 रुपये उधार दिया”'],
  voiceInternet: ['Voice recognition may use your browser’s online service.','बोली पहचानने के लिए ब्राउज़र इंटरनेट का उपयोग कर सकता है।'],
  confirm: ['Confirm','पुष्टि करें'], type: ['Type instead','टाइप करें'], choose: ['Choose a customer','ग्राहक चुनें'], unknown: ['No matching customer','मिलता हुआ ग्राहक नहीं मिला'],
  check: ['Check the amount and transaction type.','राशि और लेनदेन का प्रकार जाँचें।'], view: ['View ledger','खाता देखें'], balance: ['Balance','बकाया'], reload: ['Reload app','ऐप फिर खोलें'],
  loading: ['Opening ledger…','खाता खुल रहा है…'], privacy: ['Records stay in this browser. Export backups before switching devices.','रिकॉर्ड इसी ब्राउज़र में रहते हैं। फ़ोन बदलने से पहले बैकअप लें।'],
} as const
export type Key = keyof typeof dictionary
export type Lang = 'en' | 'hi'
export const translate = (lang: Lang, key: Key) => dictionary[key][lang === 'hi' ? 1 : 0]
export const reminderText = (lang: Lang, name: string, due: string) => lang === 'hi'
  ? `नमस्ते ${name}, आपके दुकान के खाते में ${due} बकाया है। कृपया समय मिलने पर भुगतान करें। धन्यवाद!`
  : `Hi ${name}, ${due} is pending on your shop account. Please pay when you can. Thank you!`





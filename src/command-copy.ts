import type { Language } from './commands'
const copy = {
 title:['Voice commands','बोलकर आदेश दें','குரல் கட்டளைகள்','ಧ್ವನಿ ಆದೇಶಗಳು'],
 input:['Command or answer','आदेश या जवाब','கட்டளை அல்லது பதில்','ಆದೇಶ ಅಥವಾ ಉತ್ತರ'],
 interpret:['Interpret','समझें','புரிந்துகொள்','ಅರ್ಥೈಸು'],
 enhanced:['AI Enhanced Mode','AI उन्नत मोड','AI மேம்பட்ட பயன்முறை','AI ಸುಧಾರಿತ ಮೋಡ್'],
 standard:['Standard Voice Mode','सामान्य वॉइस मोड','சாதாரண குரல் பயன்முறை','ಸಾಮಾನ್ಯ ಧ್ವನಿ ಮೋಡ್'],
 clarifyType:['Is this credit or repayment?','उधार दिया या भुगतान मिला?','கடன் கொடுத்தீர்களா அல்லது பணம் பெற்றீர்களா?','ಸಾಲ ಕೊಟ್ಟಿರಾ ಅಥವಾ ಮರುಪಾವತಿ ಪಡೆದಿರಾ?'],
 clarifyAmount:['What is the amount?','राशि कितनी है?','தொகை எவ்வளவு?','ಮೊತ್ತ ಎಷ್ಟು?'],
 clarifyName:['Which customer? Say the name or select a customer.','कौन से ग्राहक? नाम बोलें या चुनें।','எந்த வாடிக்கையாளர்? பெயரைச் சொல்லவும் அல்லது தேர்ந்தெடுக்கவும்.','ಯಾವ ಗ್ರಾಹಕ? ಹೆಸರು ಹೇಳಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ.'],
 clarifyDate:['What is the transaction date? Use YYYY-MM-DD.','लेनदेन की तारीख क्या है? YYYY-MM-DD डालें।','பரிவர்த்தனை தேதி என்ன? YYYY-MM-DD பயன்படுத்தவும்.','ವಹಿವಾಟಿನ ದಿನಾಂಕ ಯಾವುದು? YYYY-MM-DD ಬಳಸಿ.'],
 clarify:['Please describe the command again.','कृपया आदेश फिर से बताएं।','கட்டளையை மீண்டும் சொல்லவும்.','ದಯವಿಟ್ಟು ಆದೇಶವನ್ನು ಮತ್ತೆ ಹೇಳಿ.'],
 confirm:['Confirm these changes? Say yes or tap Confirm.','इन बदलावों की पुष्टि करें? हाँ बोलें या पुष्टि दबाएँ।','மாற்றங்களை உறுதிசெய்ய ஆம் என்று சொல்லவும் அல்லது உறுதி என்பதைத் தொடவும்.','ಬದಲಾವಣೆಗಳನ್ನು ದೃಢೀಕರಿಸಲು ಹೌದು ಎಂದು ಹೇಳಿ ಅಥವಾ ದೃಢೀಕರಿಸಿ ಒತ್ತಿ.'],
 listenResult:['Read result aloud','नतीजा बोलें','முடிவை வாசிக்கவும்','ಫಲಿತಾಂಶ ಓದಿ'],
 saved:['Changes saved.','बदलाव सहेजे गए।','மாற்றங்கள் சேமிக்கப்பட்டன.','ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.'],
 current:['Current balance','अभी का बकाया','தற்போதைய இருப்பு','ಪ್ರಸ್ತುತ ಬಾಕಿ'],
 expected:['After this change','बदलाव के बाद','மாற்றத்திற்குப் பின்','ಬದಲಾವಣೆಯ ನಂತರ'],
 reverse:['Reverse transaction','लेनदेन उलटें','பரிவர்த்தனையைத் திருப்பவும்','ವಹಿವಾಟನ್ನು ಹಿಂತಿರುಗಿಸಿ'],
 none:['No matching records.','कोई रिकॉर्ड नहीं मिला।','பொருந்தும் பதிவுகள் இல்லை.','ಹೊಂದುವ ದಾಖಲೆಗಳಿಲ್ಲ.'],
 stale:['The balance changed. Review the updated amounts and confirm again.','बकाया बदल गया। नई राशि देखकर फिर से पुष्टि करें।','இருப்பு மாறியது. புதிய தொகையைப் பார்த்து மீண்டும் உறுதிசெய்யவும்.','ಬಾಕಿ ಬದಲಾಗಿದೆ. ಹೊಸ ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ದೃಢೀಕರಿಸಿ.'],
 duplicate:['This command was already saved or matches a recent entry.','यह आदेश पहले ही सहेजा गया है या हाल के लेनदेन जैसा है।','இந்த கட்டளை ஏற்கெனவே சேமிக்கப்பட்டது அல்லது சமீபத்திய பதிவைப் போல உள்ளது.','ಈ ಆದೇಶ ಈಗಾಗಲೇ ಉಳಿಸಲಾಗಿದೆ ಅಥವಾ ಇತ್ತೀಚಿನ ದಾಖಲೆಯಂತಿದೆ.'],
 credit:['Credit','उधार','கடன்','ಸಾಲ'],
 repayment:['Repayment','भुगतान','திருப்பிச் செலுத்துதல்','ಮರುಪಾವತಿ'],
} as const
export type CommandKey = keyof typeof copy
export const commandText = (language: Language,key: CommandKey) => copy[key][['en','hi','ta','kn'].indexOf(language)]



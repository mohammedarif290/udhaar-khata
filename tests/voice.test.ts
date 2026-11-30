import { expect, test } from 'vitest'
import { chooseTranscript, parseVoice } from '../src/voice'
const customers = ['Ramesh','Sunita','Suresh','Sharma','Shukla'].map((name,i) => ({ name, id: String(i), phone: '987654321' + i, address: '' }))
const samples = [
  [
    "Ramesh ko 500 rupees udhaar diya",
    "gave",
    500,
    "Ramesh"
  ],
  [
    "Add 250 credit to Sharma ji",
    "gave",
    250,
    "Sharma"
  ],
  [
    "Suresh gave 1000 rupees",
    "got",
    1000,
    "Suresh"
  ],
  [
    "Sunita ne paanch sau diye",
    "got",
    500,
    "Sunita"
  ],
  [
    "Show Ramesh balance",
    "balance",
    0,
    "Ramesh"
  ],
  [
    "Rameshh ko five hundred credit",
    "gave",
    500,
    "Ramesh"
  ],
  [
    "Ramesha paid 1.5k",
    "got",
    1500,
    "Ramesh"
  ],
  [
    "Sukla bhai received 2 thousand",
    "got",
    2000,
    "Shukla"
  ],
  [
    "Sunita ne dhai sau diye",
    "got",
    250,
    "Sunita"
  ],
  [
    "Sunita ne dedh sau diye",
    "got",
    150,
    "Sunita"
  ],
  [
    "Ramesh ko do hazaar de diya",
    "gave",
    2000,
    "Ramesh"
  ],
  [
    "Suresh paid pachas rupaye",
    "got",
    50,
    "Suresh"
  ],
  [
    "Add 1,25,000 rupees credit for Sharma sir",
    "gave",
    125000,
    "Sharma"
  ],
  [
    "I gave 23.75 to Sunita",
    "gave",
    23.75,
    "Sunita"
  ],
  [
    "Received 500 from Shukla uncle",
    "got",
    500,
    "Shukla"
  ],
  [
    "Sunita jama 850",
    "got",
    850,
    "Sunita"
  ],
  [
    "Suresh 80 rupaye wapas",
    "got",
    80,
    "Suresh"
  ],
  [
    "Lent Ramesh two hundred and fifty",
    "gave",
    250,
    "Ramesh"
  ],
  [
    "Sharma baaki sau",
    "gave",
    100,
    "Sharma"
  ],
  [
    "Show Shukla outstanding",
    "balance",
    0,
    "Shukla"
  ],
  [
    "Credit 14 to Ramesh",
    "gave",
    14,
    "Ramesh"
  ],
  [
    "Paid 0.01 from Sharma",
    "got",
    0.01,
    "Sharma"
  ],
  [
    "Received ninety nine from Sunita",
    "got",
    99,
    "Sunita"
  ],
  [
    "Received seventy five from Suresh",
    "got",
    75,
    "Suresh"
  ],
  [
    "Sharma paid three thousand and twenty",
    "got",
    3020,
    "Sharma"
  ],
  [
    "Shukla ko ek lakh udhaar diya",
    "gave",
    100000,
    "Shukla"
  ],
  [
    "Add teen sau credit to Sunita aunty",
    "gave",
    300,
    "Sunita"
  ],
  [
    "Ramesh ko chaar hazar credit",
    "gave",
    4000,
    "Ramesh"
  ],
  [
    "Ramesh paid das rupaye",
    "got",
    10,
    "Ramesh"
  ],
  [
    "Shukla paid bees rupees",
    "got",
    20,
    "Shukla"
  ],
  [
    "Sunita mila saat sau",
    "got",
    700,
    "Sunita"
  ],
  [
    "Suresh mila aath sau",
    "got",
    800,
    "Suresh"
  ],
  [
    "Suresh gave nine hundred rupees",
    "got",
    900,
    "Suresh"
  ],
  [
    "Add twenty one credit to Ramesh",
    "gave",
    21,
    "Ramesh"
  ],
  [
    "Sunita paid six hundred and two",
    "got",
    602,
    "Sunita"
  ],
  [
    "Suunita paid 350",
    "got",
    350,
    "Sunita"
  ],
  [
    "Sunitha paid 230",
    "got",
    230,
    "Sunita"
  ],
  [
    "Shuklaa paid 50",
    "got",
    50,
    "Shukla"
  ],
  [
    "Sureshh paid 80",
    "got",
    80,
    "Suresh"
  ],
  [
    "Sharrma paid 50",
    "got",
    50,
    "Sharma"
  ],
  [
    "रमेश को ५०० रुपये उधार दिया",
    "gave",
    500,
    "Ramesh"
  ],
  [
    "सुनीता ने पाँच सौ दिए",
    "got",
    500,
    "Sunita"
  ],
  [
    "सुरेश ने ढाई सौ दिए",
    "got",
    250,
    "Suresh"
  ],
  [
    "शर्मा जी ने डेढ़ सौ दिए",
    "got",
    150,
    "Sharma"
  ]
] as const
test.each(samples)('%s', (sentence, kind, rupees, name) => {
  const parsed = parseVoice(sentence, customers)
  expect(parsed.kind).toBe(kind)
  expect(parsed.paise).toBe(rupees * 100)
  expect(parsed.matches.map(c => c.name)).toEqual([name])
})
test('keeps conflicting numbers for manual review', () => {
  const result = parseVoice('Ramesh paid 500 or 600', customers)
  expect(result.ambiguous).toBe(true)
  expect(result.paise).toBe(0)
})
test('returns equally good names', () => {
  const result = parseVoice('Ramesh paid 20', [...customers, { ...customers[0], id: 'another' }])
  expect(result.matches).toHaveLength(2)
})
test('uses the selected ledger for a nameless amount', () => {
  expect(parseVoice('received 20', customers, '2').matches[0].name).toBe('Suresh')
})
test('selects a more useful alternative', () => {
  expect(chooseTranscript([{ text: 'noise', confidence: .9 },{ text:'Sunita paid 85', confidence: .6 }], customers)?.text).toBe('Sunita paid 85')
})


const consonants: Record<string,string> = {
  क:'k',ख:'kh',ग:'g',घ:'gh',ङ:'n',च:'ch',छ:'chh',ज:'j',झ:'jh',ञ:'n',
  ट:'t',ठ:'th',ड:'d',ढ:'dh',ण:'n',त:'t',थ:'th',द:'d',ध:'dh',न:'n',
  प:'p',फ:'ph',ब:'b',भ:'bh',म:'m',य:'y',र:'r',ल:'l',व:'v',श:'sh',ष:'sh',स:'s',ह:'h',
}
const marks: Record<string,string> = { 'ा':'a','ि':'i','ी':'i','ु':'u','ू':'u','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','्':'','ं':'n','ँ':'n','़':'' }
const vowels: Record<string,string> = { अ:'a',आ:'a',इ:'i',ई:'i',उ:'u',ऊ:'u',ऋ:'ri',ए:'e',ऐ:'ai',ओ:'o',औ:'au' }

export function romanize(word: string) {
  const characters = Array.from(word)
  let out = ''
  for (let i = 0; i < characters.length; i++) {
    const char = characters[i], next = characters[i + 1]
    if (Object.hasOwn(consonants, char)) {
      out += consonants[char]
      if (Object.hasOwn(marks, next) && !['ं','ँ','़'].includes(next)) { out += marks[next]; i++ }
      else if (next) out += 'a'
    } else out += vowels[char] ?? marks[char] ?? char
  }
  return out
}


import type { Project, Scene } from "./types";

export const GENRES = [
  "ดราม่า",
  "สยองขวัญ",
  "แอคชั่น",
  "โรแมนติก",
  "สารคดี",
] as const;

export type Gradient = { name: string; c: [string, string, string] };

export const GRADIENTS: Gradient[] = [
  { name: "ทองรุ่งอรุณ", c: ["#3a2400", "#b7791f", "#f7d67e"] },
  { name: "ค่ำคืนในเมือง", c: ["#05070f", "#17203d", "#2d4a7a"] },
  { name: "ป่าลึกลับ", c: ["#04120a", "#123d26", "#3f8a54"] },
  { name: "เลือดและเงา", c: ["#160404", "#541515", "#a72d2d"] },
  { name: "ทะเลหมอก", c: ["#0a2025", "#1d5a61", "#82c8cb"] },
  { name: "รักแรก", c: ["#2a0e22", "#8a2f68", "#f0a4c8"] },
  { name: "ทรายร้อน", c: ["#2d1a04", "#8a5a16", "#e8c16d"] },
  { name: "ม่วงลึกลับ", c: ["#130826", "#3b1d6e", "#8a55d8"] },
  { name: "ฝนพรำ", c: ["#10151b", "#334652", "#7b99a7"] },
  { name: "ไฟนีออน", c: ["#0d0220", "#4d137c", "#ff2e88"] },
  { name: "แสงเทียน", c: ["#1c0f04", "#6a3510", "#f59e4c"] },
  { name: "ขาวดำคลาสสิก", c: ["#020202", "#3a3a3a", "#a8a8a8"] },
];

/**
 * Thai has no spaces between words, so counting whitespace tokens badly
 * under-estimates speech length. Thai voice-over runs at roughly
 * 750 characters per minute, which is what every timing hint uses.
 */
export const CHARS_PER_MINUTE = 750;
export const TARGET_CHARS = CHARS_PER_MINUTE * 60; // ≈ 45,000 chars for 1 hour

/** characters that actually get spoken (Thai + latin + digits) */
export const spokenChars = (text: string) =>
  (text ?? "").replace(/\s+/g, "").length;

export const estimateMinutes = (text: string) => spokenChars(text) / CHARS_PER_MINUTE;

export const estimateSeconds = (text: string, min = 4) =>
  Math.max(min, Math.round(estimateMinutes(text) * 60));

export const TARGET_WORDS = TARGET_CHARS; // kept for older call sites (char-based)

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export const emptyProject = (title = "หนังเรื่องใหม่"): Project => ({
  id: "",
  title,
  genre: "ดราม่า",
  target: 60,
  script: "",
  scenes: [
    {
      id: uid(),
      title: "ฉากเปิดเรื่อง",
      narration: "เขียนบทบรรยายของซีนนี้ที่นี่…",
      duration: 120,
      gradient: 0,
      voice: "",
    },
  ],
});

export const emptyScene = (index: number): Scene => ({
  id: uid(),
  title: `ซีนที่ ${index}`,
  narration: "",
  duration: 120,
  gradient: index % GRADIENTS.length,
  voice: "",
});

/* ---------- demo film: 27 scenes / 3 acts / ~60 minutes ---------- */

type Beat = {
  title: string;
  place: string;
  thing: string;
  person: string;
  feeling: string;
};

const BEATS: Beat[] = [
  { title: "ตั๋วขากลับ", place: "สถานีรถไฟเก่า", thing: "ตั๋วรถไฟใบเก่า", person: "ลุงสมชาย", feeling: "ความคิดถึง" },
  { title: "บ้านที่เงียบลง", place: "บ้านไม้เก่าริมน้ำ", thing: "กุญแจบ้านสนิมเกรอะ", person: "ยายทอง", feeling: "ความเหงา" },
  { title: "จดหมายของแม่", place: "ห้องรับแขกที่ฝุ่นจับ", thing: "จดหมายที่ยังไม่ได้เปิด", person: "แม่", feeling: "ความสงสัย" },
  { title: "ตลาดเช้าที่ยังจำได้", place: "ตลาดเช้าริมแม่น้ำ", thing: "ตะกร้าสานใบเก่า", person: "ป้าแจ่ม", feeling: "ความอบอุ่น" },
  { title: "หีบไม้ใต้บันได", place: "ห้องเก็บของใต้บันได", thing: "หีบไม้ใบเก่า", person: "พ่อ", feeling: "ความประหลาดใจ" },
  { title: "โรงหนังที่หลับใหล", place: "โรงหนังเก่ากลางหมู่บ้าน", thing: "ป้ายโรงหนังที่สีลอก", person: "ลุงฉาย", feeling: "ความเสียดาย" },
  { title: "เสียงจากห้องฉาย", place: "ห้องฉายหนังชั้นบน", thing: "เครื่องฉายหนังโบราณ", person: "ลุงฉาย", feeling: "ความหวังเล็กๆ" },
  { title: "เพื่อนเก่าที่ตลาด", place: "ร้านกาแฟริมตลาด", thing: "สมุดภาพถ่ายเก่า", person: "ดาว", feeling: "มิตรภาพ" },
  { title: "คำสัญญาในคืนฝน", place: "ระเบียงบ้านไม้", thing: "ร่มคันเก่าของแม่", person: "แม่", feeling: "คำสัญญา" },
  { title: "แผนซ่อมโรงหนัง", place: "ลานกลางหมู่บ้าน", thing: "แผนผังโรงหนังวาดมือ", person: "ผู้ใหญ่บ้าน", feeling: "ความมุ่งมั่น" },
  { title: "ช่างไม้กับไม้เก่า", place: "โรงไม้ท้ายหมู่บ้าน", thing: "ไม้สักเก่าที่เก็บไว้", person: "ช่างไม้บุญ", feeling: "ความเคารพ" },
  { title: "เงินที่ยังขาดอยู่", place: "ร้านขายของชำ", thing: "สมุดบัญชีเล่มเล็ก", person: "ป้าแจ่ม", feeling: "ความกังวล" },
  { title: "เด็กๆ ในหมู่บ้าน", place: "สนามหน้าโรงเรียน", thing: "ลูกโป่งสีทอง", person: "น้องฟ้า", feeling: "ความสดใส" },
  { title: "หนังเรื่องแรกที่หายไป", place: "ห้องเก็บฟิล์มหลังโรง", thing: "ม้วนฟิล์มที่ขาดหาย", person: "ลุงฉาย", feeling: "ความเสียดาย" },
  { title: "ความขัดแย้งในที่ประชุม", place: "ศาลากลางหมู่บ้าน", thing: "ไมโครโฟนตัวเก่า", person: "ผู้ใหญ่บ้าน", feeling: "ความตึงเครียด" },
  { title: "พายุที่พัดมา", place: "ริมแม่น้ำกลางพายุ", thing: "ผ้าใบคลุมหลังคา", person: "ชาวบ้านทุกคน", feeling: "ความหวาดกลัว" },
  { title: "วันที่เกือบยอมแพ้", place: "ระเบียงโรงหนังตอนดึก", thing: "โคมไฟดวงเดียว", person: "มะลิ", feeling: "ความท้อแท้" },
  { title: "จดหมายฉบับที่สอง", place: "โต๊ะไม้หน้าบ้าน", thing: "จดหมายฉบับที่สอง", person: "แม่", feeling: "กำลังใจ" },
  { title: "มือทุกคู่ช่วยกัน", place: "ลานหน้าโรงหนัง", thing: "ถังสีและแปรงทาสี", person: "ชาวบ้านทุกคน", feeling: "พลังของชุมชน" },
  { title: "ป้ายไฟดวงแรก", place: "หน้าโรงหนังยามเย็น", thing: "ป้ายไฟดวงแรก", person: "ช่างไฟน้อย", feeling: "ความตื่นเต้น" },
  { title: "ซ้อมฉายรอบแรก", place: "ห้องฉายหนังชั้นบน", thing: "ม้วนฟิล์มทดลอง", person: "ลุงฉาย", feeling: "ความลุ้นระทึก" },
  { title: "คืนก่อนวันฉาย", place: "โรงหนังที่สว่างไสว", thing: "เก้าอี้ไม้แถวหน้า", person: "ดาว", feeling: "ความฝัน" },
  { title: "วันฉายรอบปฐมทัศน์", place: "โรงหนังที่เต็มไปด้วยผู้คน", thing: "ตั๋วหนังใบแรก", person: "ยายทอง", feeling: "ความภาคภูมิใจ" },
  { title: "หนังที่ฉายให้แม่ดู", place: "เก้าอี้แถวกลางโรงหนัง", thing: "ที่นั่งว่างของแม่", person: "แม่", feeling: "น้ำตาแห่งความสุข" },
  { title: "เสียงปรบมือ", place: "โรงหนังหลังหนังจบ", thing: "ดอกไม้ช่อเล็ก", person: "เด็กๆ ในหมู่บ้าน", feeling: "ความซาบซึ้ง" },
  { title: "รุ่งเช้าหลังงาน", place: "ริมแม่น้ำยามเช้า", thing: "แสงทองบนผิวน้ำ", person: "มะลิ", feeling: "ความสงบ" },
  { title: "บ้านที่รอเราอยู่", place: "บ้านไม้เก่าริมน้ำ", thing: "กุญแจบ้านดอกเดิม", person: "ทุกคนในหมู่บ้าน", feeling: "บ้านที่แท้จริง" },
];

const ACT1 = [
  "เช้าวันนั้น {place} ยังเงียบเหมือนทุกวัน แต่มะลิรู้สึกได้ว่าอากาศเปลี่ยนไป เธอก้าวเข้ามาช้าๆ มองไปรอบตัวด้วยสายตาที่ทั้งคุ้นเคยและแปลกใหม่ กลิ่นเก่าๆ ลอยมาแตะจมูก เสียงลมพัดผ่านช่องไม้ดังเบาๆ เหมือนกำลังทักทายคนที่ห่างหายไปนาน เธอหยุดยืนอยู่ตรงนั้นครู่หนึ่ง แล้วสูดหายใจลึกๆ เพื่อเก็บทุกอย่างไว้ในใจ",
  "เสียงแรกของวันที่ {place} ดังขึ้นพร้อมกับแสงแดดที่ส่องลอดเข้ามา มะลิเดินเข้ามาด้วยหัวใจที่เต้นแรงกว่าปกติ เธอจำทุกมุมของที่นี่ได้ แม้เวลาจะผ่านไปนานหลายปี ทุกย่างก้าวทำให้ความทรงจำเก่าๆ ผุดขึ้นมาทีละภาพ ทั้งรอยยิ้ม เสียงหัวเราะ และน้ำตา ที่เคยเกิดขึ้นที่นี่ เธอรู้ว่าวันนี้จะไม่เหมือนวันเก่าๆ อีกแล้ว",
  "ที่ {place} เวลาดูเหมือนจะเดินช้าลงเป็นพิเศษ มะลิยืนมองสิ่งตรงหน้าอย่างตั้งใจ เธอเห็นร่องรอยของวันเวลาที่ผ่านไป เห็นความเปลี่ยนแปลงที่ค่อยๆ เกิดขึ้นอย่างเงียบเชียบ แต่ในความเก่าแก่เหล่านั้น ยังมีเรื่องราวมากมายซ่อนอยู่ รอให้ใครสักคนกลับมาฟังมันอีกครั้ง และวันนี้ เธอคือคนคนนั้น",
];

const ACT2 = [
  "มะลินึกถึง {person} ขึ้นมาทันที คนที่เคยอยู่ตรงนี้ คนที่เคยพูดประโยคสั้นๆ แต่จำได้จนถึงวันนี้ เธอจำได้ว่าเคยหัวเราะด้วยกันตรงนี้ เคยร้องไห้ด้วยกันตรงนี้ และเคยสัญญากันว่าจะกลับมา ความรู้สึก {feeling} ค่อยๆ เอ่อขึ้นมาในอก เธอเอื้อมมือไปแตะ {thing} เบาๆ เหมือนกำลังแตะมือของคนที่จากไป และบอกกับตัวเองว่า ความทรงจำไม่เคยหายไปไหนเลย",
  "ภาพของ {person} ผุดขึ้นมาในใจของมะลิอย่างชัดเจน เสียงพูด ท่าทาง และรอยยิ้มของคนคนนั้นยังอยู่ในความจำทุกอย่าง เธอคิดถึงวันที่ทุกอย่างยังง่ายกว่านี้ วันที่ไม่ต้องจากบ้านไปไกล วันที่ {thing} ยังเป็นแค่ของธรรมดาๆ ชิ้นหนึ่ง ไม่ใช่ของที่มีความหมายมากมายอย่างวันนี้ ความรู้สึก {feeling} ทำให้เธอเข้าใจว่า บางสิ่งมีค่าเพราะคนที่ผูกพันกับมัน",
  "มะลิหลับตาลงชั่วครู่แล้วนึกถึง {person} อีกครั้ง เธอนึกถึงคำพูดสุดท้ายที่ได้ยิน นึกถึงสายตาที่มองมาอย่างห่วงใย และนึกถึงความเงียบที่ตามมาหลังจากนั้น {thing} ตรงหน้าทำให้เรื่องราวเหล่านั้นกลับมาชัดเจนอีกครั้ง ราวกับเวลาไม่เคยผ่านไปเลย ความรู้สึก {feeling} ไม่ได้ทำให้เธอเศร้าอย่างเดียว แต่มันทำให้เธออยากทำบางอย่างให้ดีกว่าเดิม",
];

const ACT3 = [
  "แล้วเสียงของ {person} ก็ดังขึ้นจากด้านหลัง ทำให้มะลิตกใจเล็กน้อย แต่ก็ยิ้มออกมาทันที ทั้งสองคนคุยกันเรื่องเก่าๆ ถามไถ่สารทุกข์สุขดิบ และหัวเราะให้กับเรื่องตลกที่เคยเกิดขึ้นนานมาแล้ว ระหว่างนั้น {thing} กลายเป็นจุดเริ่มต้นของบทสนทนาที่ยาวขึ้น บทสนทนาที่พาไปสู่ความจริงบางอย่างที่มะลิยังไม่เคยรู้ และความจริงนั้นกำลังจะเปลี่ยนแผนทั้งหมดของเธอไปตลอดกาล",
  "จู่ๆ {person} ก็เดินเข้ามาพร้อมกับรอยยิ้มที่คุ้นเคย ทั้งสองคนทักทายกันอย่างอบอุ่น เหมือนเวลาไม่เคยทำให้ห่างกันเลย พวกเขาคุยกันถึงเรื่องที่ค้างคาใจมานาน ถึงสิ่งที่อยากบอกแต่ไม่มีโอกาส และถึง {thing} ที่กลายเป็นพยานของเรื่องราวทั้งหมด มะลิฟังอย่างตั้งใจ เพราะทุกคำพูดในวันนี้ มีความหมายมากกว่าที่เธอคิดไว้ในตอนแรก",
  "มะลิยังไม่ทันได้ตั้งตัว {person} ก็พูดประโยคหนึ่งขึ้นมา ประโยคที่ทำให้เธอต้องหยุดคิด ประโยคที่ทำให้หัวใจเต้นแรงขึ้น และทำให้ {thing} ตรงหน้าดูสำคัญขึ้นมาทันที ทั้งสองคนมองหน้ากันอยู่ครู่หนึ่ง ก่อนจะเริ่มคุยกันอย่างจริงจังมากขึ้น คุยกันถึงอดีต ปัจจุบัน และอนาคตที่กำลังจะมาถึงในอีกไม่นานนี้",
];

const ACT4 = [
  "ความจริงที่เพิ่งรู้ทำให้มะลิต้องตัดสินใจครั้งสำคัญ เธอรู้ว่าถ้าเลือกทางที่ง่าย ทุกอย่างก็จะจบลงอย่างเงียบๆ แต่ถ้าเลือกทางที่ยาก เธอจะต้องลงมือทำอะไรบางอย่างที่ยิ่งใหญ่กว่าตัวเอง เธอมองไปที่ {thing} อีกครั้ง แล้วมองไปที่ {place} รอบตัว หัวใจของเธอบอกว่า อย่าปล่อยให้ที่นี่เงียบหายไปอีกเลย ความรู้สึก {feeling} ในตอนนี้ กลายเป็นแรงผลักดันให้เธอก้าวไปข้างหน้า",
  "มะลิยืนนิ่งอยู่สักพักเพื่อทบทวนทุกอย่างที่เกิดขึ้น เธอรู้ว่าการตัดสินใจครั้งนี้ไม่ง่ายเลย เพราะมันไม่ใช่เรื่องของเธอคนเดียว แต่มันเป็นเรื่องของ {person} เป็นเรื่องของทุกคน และเป็นเรื่องของ {place} แห่งนี้ด้วย เธอสูดหายใจลึกๆ แล้วบอกกับตัวเองว่า ถ้าไม่เริ่มวันนี้ ก็คงไม่มีวันไหนที่พร้อมกว่านี้อีกแล้ว ความรู้สึก {feeling} จึงกลายเป็นจุดเริ่มต้นของการเปลี่ยนแปลง",
  "ในที่สุดมะลิก็เข้าใจแล้วว่าสิ่งที่เธอตามหามาตลอด ไม่ได้อยู่ไกลเลย มันอยู่ใน {thing} ชิ้นนี้ อยู่ใน {place} แห่งนี้ และอยู่ในหัวใจของ {person} ที่ยังเฝ้ารออยู่เสมอ เธอยิ้มให้กับตัวเองอย่างโล่งใจ แล้วตัดสินใจว่าจะไม่วิ่งหนีอีกต่อไป เธอจะอยู่ตรงนี้ จะเผชิญหน้ากับทุกอย่าง และจะทำให้เรื่องราวของที่นี่กลับมามีชีวิตอีกครั้ง",
];

const ACT5 = [
  "เมื่อพระอาทิตย์เริ่มคล้อยต่ำลง มะลิก็มองเห็น {place} ในแสงที่ต่างออกไป แสงทองส่องลงมาบน {thing} ทำให้มันดูอบอุ่นและมีชีวิตขึ้นมาอย่างน่าประหลาด เธอรู้ว่าการเดินทางของวันนี้ยังไม่จบ แต่มันเพิ่งเริ่มต้นขึ้นเท่านั้น เธอเก็บเรื่องราวทั้งหมดไว้ในใจ แล้วเดินออกไปอย่างช้าๆ พร้อมกับความหวังที่สว่างขึ้นกว่าเดิม และพร้อมจะกลับมาอีกครั้งในวันพรุ่งนี้",
  "มะลิเก็บ {thing} ไว้อย่างทะนุถนอม แล้วมองไปรอบๆ {place} เป็นครั้งสุดท้ายก่อนจะจากไปในวันนี้ เธอรู้สึกว่าหัวใจของตัวเองเบาลงอย่างบอกไม่ถูก เหมือนได้วางภาระบางอย่างลงไปแล้ว แต่ก็ได้หยิบความหวังชิ้นใหม่ขึ้นมาแทน เธอเดินออกไปพร้อมกับรอยยิ้ม เพราะรู้ว่าพรุ่งนี้ จะมีเรื่องราวดีๆ รอเธออยู่อีกมากมาย",
  "ก่อนจะจาก {place} ไปในวันนี้ มะลิหันกลับมามองอีกครั้งหนึ่ง แล้วกระซิบเบาๆ ว่า ขอบคุณที่ยังรออยู่ เธอรู้ว่า {thing} จะยังอยู่ตรงนี้ และ {person} จะยังอยู่ในใจของเธอเสมอ ไม่ว่าวันข้างหน้าจะเป็นอย่างไร เธอก็จะไม่ลืมวันนี้ วันที่ทุกอย่างเริ่มเปลี่ยนไป และวันที่เธอได้กลับมาเป็นตัวเองอีกครั้งอย่างแท้จริง",
];

const ACT6 = [
  "หลังจากนั้น มะลิก็เริ่มลงมือทำบางอย่างเล็กๆ ที่เธอทำได้ในวันนี้ เธอจัดของให้เข้าที่ เช็ดฝุ่นออกเบาๆ และยิ้มให้กับตัวเอง เพราะรู้ว่าทุกก้าวเล็กๆ จะพาไปสู่สิ่งที่ยิ่งใหญ่กว่าเดิม",
  "มะลิหยิบสมุดเล่มเล็กขึ้นมาจดสิ่งที่ต้องทำในวันพรุ่งนี้ เธอเขียนอย่างตั้งใจ ทีละข้อ ทีละข้อ และรู้สึกว่าหัวใจของตัวเองเริ่มเบาลง เพราะตอนนี้เธอมีแผนที่ชัดเจนแล้ว",
  "ก่อนจะก้าวต่อไป มะลิมองไปรอบๆ อีกครั้งแล้วบอกกับตัวเองว่า ไม่ต้องรีบ ไม่ต้องกลัว แค่เดินไปทีละก้าวก็พอแล้ว และก้าวแรกในวันนี้ ก็เป็นก้าวที่สำคัญที่สุดแล้ว",
];

const ACT7 = [
  "เมื่อทุกอย่างเริ่มเข้าที่ มะลิก็รู้ว่าซีนนี้ยังไม่จบ แต่มันกำลังพาเธอไปสู่ซีนต่อไปอย่างสวยงาม เธอเก็บความรู้สึกนี้ไว้ในใจ แล้วเตรียมพร้อมสำหรับเรื่องราวที่จะมาถึงในอีกไม่นาน",
  "มะลิเดินออกจากที่นั่นด้วยหัวใจที่เต็มไปด้วยความหวัง เธอรู้ว่าหนทางข้างหน้ายังอีกยาวไกล แต่เธอก็พร้อมแล้วที่จะเดินต่อไป ไม่ว่าจะเจออะไรก็ตาม",
  "และแล้วซีนนี้ก็ค่อยๆ จบลงด้วยรอยยิ้มของมะลิ รอยยิ้มที่บอกว่า เธอพร้อมแล้วสำหรับบทต่อไปของชีวิต และพร้อมแล้วที่จะทำให้ทุกอย่างดีขึ้นกว่าเดิม",
];

const fill = (tpl: string, b: Beat) =>
  tpl
    .replaceAll("{place}", b.place)
    .replaceAll("{thing}", b.thing)
    .replaceAll("{person}", b.person)
    .replaceAll("{feeling}", b.feeling);

/** Builds the 27-scene demo film, normalised to exactly one hour. */
export function createDemoProject(): Project {
  const drafts = BEATS.map((beat, i) => {
    const narration = [ACT1, ACT2, ACT3, ACT4, ACT5]
      .map((group) => fill(group[i % 3], beat))
      .join(" ");
    return {
      id: uid(),
      title: beat.title,
      narration,
      duration: estimateSeconds(narration, 30),
      gradient: i % GRADIENTS.length,
      voice: "",
    };
  });

  // scale + round the scene timings so the demo really lasts 60:00
  const raw = drafts.reduce((sum, s) => sum + s.duration, 0) || 1;
  const factor = (60 * 60) / raw;
  const scenes: Scene[] = drafts.map((scene) => ({
    ...scene,
    duration: Math.max(20, Math.round(scene.duration * factor)),
  }));
  const drift = 3600 - scenes.reduce((sum, s) => sum + s.duration, 0);
  if (scenes.length) {
    const last = scenes[scenes.length - 1];
    last.duration = Math.max(20, last.duration + drift);
  }

  const script = scenes
    .map(
      (s, i) =>
        `${i % 2 === 0 ? "INT. " : "EXT. "}${s.title} — ${
          i < 9 ? "องก์ 1" : i < 18 ? "องก์ 2" : "องก์ 3"
        }\n${s.narration}`,
    )
    .join("\n\n");

  return {
    id: "",
    title: "บ้านที่รอเรา — หนังยาว 1 ชั่วโมง",
    genre: "ดราม่า",
    target: 60,
    script,
    scenes,
  };
}

/* ---------- helpers ---------- */

export const clock = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

export const clockLong = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor(sec / 60) % 60;
  const s = Math.floor(sec % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
    s,
  ).padStart(2, "0")}`;
};

export const srtTime = (sec: number) => {
  const ms = Math.floor((sec % 1) * 1000);
  const s = Math.floor(sec) % 60;
  const m = Math.floor(sec / 60) % 60;
  const h = Math.floor(sec / 3600);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
    s,
  ).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
};

export const totalDuration = (scenes: Scene[]) =>
  scenes.reduce((sum, s) => sum + Number(s.duration || 0), 0);

export const actOf = (seconds: number) =>
  seconds < 1200 ? 1 : seconds < 2400 ? 2 : 3;

export const scenesOfAct = (scenes: Scene[], act: number) => {
  const out: Scene[] = [];
  let cursor = 0;
  for (const s of scenes) {
    if (actOf(cursor) === act) out.push(s);
    cursor += Number(s.duration || 0);
  }
  return out;
};

/** Splits a script into scenes using blank lines between blocks. */
export function parseScriptToScenes(script: string): Scene[] {
  const blocks = script
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (!blocks.length) return [];
  return blocks.map((block, i) => {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const header = lines[0] || `ซีนที่ ${i + 1}`;
    const hasHeader = /^(INT\.|EXT\.|ฉาก|SCENE)/i.test(header);
    const title = hasHeader
      ? header
          .replace(/^(INT\.|EXT\.)\s*/i, "")
          .replace(/[-–—].*$/, "")
          .trim() || `ซีนที่ ${i + 1}`
      : `ซีนที่ ${i + 1}`;
    const narration = hasHeader ? lines.slice(1).join(" ") : lines.join(" ");
    return {
      id: uid(),
      title,
      narration: narration || "บรรยายซีนนี้",
      duration: estimateSeconds(narration, 20),
      gradient: i % GRADIENTS.length,
      voice: "",
    };
  });
}

export function downloadBlob(data: Blob | string, filename: string, type = "text/plain;charset=utf-8") {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function projectToSrt(project: Project) {
  let cursor = 0;
  let out = "";
  project.scenes.forEach((scene, i) => {
    const start = cursor;
    const end = start + scene.duration;
    out += `${i + 1}\n${srtTime(start)} --> ${srtTime(end)}\n${scene.title}\n${scene.narration}\n\n`;
    cursor = end;
  });
  return out;
}

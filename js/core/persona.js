// Fictional test-account generator. Everything here is made up.
// Emails use the reserved ".test" top-level domain (RFC 2606), which can never deliver mail.

const FIRST_NAMES = [
  { ar: 'سلمى', en: 'Salma' }, { ar: 'راكان', en: 'Rakan' }, { ar: 'لين', en: 'Leen' },
  { ar: 'فارس', en: 'Faris' }, { ar: 'جود', en: 'Joud' }, { ar: 'نواف', en: 'Nawaf' },
  { ar: 'ريما', en: 'Reema' }, { ar: 'تميم', en: 'Tamim' }, { ar: 'غلا', en: 'Ghala' },
  { ar: 'مازن', en: 'Mazen' }, { ar: 'شهد', en: 'Shahad' }, { ar: 'زياد', en: 'Ziyad' },
];
const LAST_NAMES = [
  { ar: 'المختبري', en: 'Almukhtabari' }, { ar: 'التجريبي', en: 'Altajribi' },
  { ar: 'الافتراضي', en: 'Aliftiradi' }, { ar: 'المحاكي', en: 'Almuhaki' },
  { ar: 'التدريبي', en: 'Altadribi' },
];
const DEPARTMENTS = [
  { ar: 'الموارد البشرية', en: 'Human Resources' }, { ar: 'المالية', en: 'Finance' },
  { ar: 'المبيعات', en: 'Sales' }, { ar: 'تقنية المعلومات', en: 'IT' },
  { ar: 'خدمة العملاء', en: 'Customer Service' },
];

// Typical weak passwords offered by the "suggest an example" button.
export const EXAMPLE_PASSWORDS = Object.freeze([
  'Riyadh2024!', 'Password123', 'Mohammed1990', 'qwerty123', 'P@ssw0rd', 'Hilal2030',
  'Sara@1995', 'Welcome1', 'حشسسصخقي', 'ksa12345',
]);

function randomInt(max) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

const pick = (list) => list[randomInt(list.length)];

export function generatePersona() {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const number = 100 + randomInt(900);
  const username = `${first.en.toLowerCase()}.${number}`;
  return {
    name: { ar: `${first.ar} ${last.ar}`, en: `${first.en} ${last.en}` },
    username,
    email: `${username}@miran-lab.test`,
    department: pick(DEPARTMENTS),
    employeeId: `LAB-${String(10000 + randomInt(90000))}`,
  };
}

export function exampleWeakPassword(previous) {
  let p = pick(EXAMPLE_PASSWORDS);
  if (p === previous) p = pick(EXAMPLE_PASSWORDS);
  return p;
}

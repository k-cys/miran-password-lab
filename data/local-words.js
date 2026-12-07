// MIRAN local word lists (authored for this lab).
// Arabic-context words that generic English lists miss: names, places, teams and phrases
// that people in Saudi Arabia and the wider Arabic-speaking world often put in passwords.
// Ordered roughly from most to least likely. Read-only educational data.

// Common first names written in Latin letters (several spellings).
export const NAMES_LATIN = Object.freeze([
  'mohammed', 'mohamed', 'muhammad', 'mohammad', 'ahmed', 'ahmad', 'abdullah', 'abdallah',
  'ali', 'omar', 'umar', 'khaled', 'khalid', 'fahad', 'fahd', 'faisal', 'saud', 'sultan',
  'abdulaziz', 'abdulrahman', 'abdulrhman', 'nasser', 'naser', 'saad', 'saleh', 'salman',
  'turki', 'yousef', 'yusuf', 'youssef', 'ibrahim', 'hassan', 'hasan', 'hussein', 'hussain',
  'majed', 'majid', 'mansour', 'mishal', 'meshal', 'nawaf', 'nayef', 'rakan', 'rayan',
  'sami', 'talal', 'tariq', 'tareq', 'waleed', 'walid', 'yasser', 'yaser', 'ziad', 'ziyad',
  'hamad', 'hamed', 'bandar', 'badr', 'bader', 'majed', 'hatem', 'hazem', 'osama', 'usama',
  'fatima', 'fatimah', 'aisha', 'aishah', 'maryam', 'mariam', 'noura', 'nora', 'norah',
  'sara', 'sarah', 'reem', 'rim', 'hind', 'huda', 'hala', 'lama', 'lamia', 'layla', 'laila',
  'leen', 'lina', 'dana', 'dalal', 'ghada', 'haifa', 'jawaher', 'joud', 'jood', 'khadija',
  'latifa', 'lulwa', 'maha', 'manal', 'mona', 'muna', 'nada', 'najla', 'nouf', 'nuf', 'rana',
  'rawan', 'razan', 'renad', 'shahad', 'shaden', 'wafa', 'wejdan', 'yara', 'zainab', 'zaynab',
]);

// Cities, regions and places.
export const PLACES = Object.freeze([
  'riyadh', 'jeddah', 'jiddah', 'makkah', 'mecca', 'madinah', 'medina', 'dammam', 'khobar',
  'dhahran', 'taif', 'tabuk', 'abha', 'hail', 'qassim', 'buraidah', 'jazan', 'jizan', 'najran',
  'yanbu', 'jubail', 'ahsa', 'alahsa', 'hofuf', 'khamis', 'baha', 'arar', 'sakaka', 'jouf',
  'neom', 'alula', 'diriyah', 'qatif', 'saudi', 'ksa', 'arabia', 'najd', 'hejaz', 'hijaz',
  'dubai', 'cairo', 'kuwait', 'doha', 'bahrain', 'oman', 'amman', 'beirut',
]);

// Football clubs and other common interests.
export const TEAMS = Object.freeze([
  'hilal', 'alhilal', 'nassr', 'alnassr', 'nasr', 'ittihad', 'alittihad', 'ahli', 'alahli',
  'shabab', 'alshabab', 'ettifaq', 'ittifaq', 'taawoun', 'fateh', 'raed', 'fayha', 'barca',
  'barcelona', 'realmadrid', 'madrid', 'liverpool', 'arsenal', 'chelsea', 'ronaldo', 'messi',
  'cr7', 'neymar', 'benzema', 'zaeem', 'alameed',
]);

// Phrases and words common in Arabic-speaking contexts (Latin letters).
export const PHRASES = Object.freeze([
  'allah', 'bismillah', 'alhamdulillah', 'alhamdolillah', 'mashallah', 'inshallah', 'subhanallah',
  'habibi', 'habibti', 'hayati', 'galbi', 'qalbi', 'omri', 'yalla', 'salam', 'salaam', 'shukran',
  'vision', 'vision2030', 'ksa2030', 'saudi2030', 'falcon', 'saqr', 'sagr', 'king', 'prince',
  'ameer', 'amir', 'malik', 'sheikh', 'shaikh', 'family', 'mama', 'baba', 'mom', 'dad',
]);

// Arabic-script words (used to detect them when typed on an English keyboard layout,
// for example "lpl]" is "محمد" typed with the keyboard set to English).
export const ARABIC_WORDS = Object.freeze([
  'محمد', 'احمد', 'عبدالله', 'علي', 'عمر', 'خالد', 'فهد', 'فيصل', 'سعود', 'سلطان', 'ناصر',
  'سعد', 'صالح', 'سلمان', 'تركي', 'يوسف', 'ابراهيم', 'حسن', 'حسين', 'فاطمة', 'عائشة', 'مريم',
  'نورة', 'سارة', 'ريم', 'هند', 'الله', 'بسم', 'الحمد', 'حبيبي', 'حبيبتي', 'قلبي', 'حياتي',
  'الرياض', 'جدة', 'مكة', 'المدينة', 'الدمام', 'السعودية', 'الهلال', 'النصر', 'الاتحاد',
  'الاهلي', 'مران', 'كلمة', 'سر', 'مرور', 'كلمةالسر', 'كلمةالمرور', 'امي', 'ابي', 'عائلتي',
]);

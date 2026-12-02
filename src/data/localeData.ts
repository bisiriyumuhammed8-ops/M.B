export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  examplePhone: string;
}

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeName: string;
}

export type LanguageCode = 'en' | 'yo' | 'ig' | 'ha' | 'pcm' | 'fr' | 'es' | 'ar';

export const COUNTRIES: CountryOption[] = [
  { code: 'NG', name: 'Nigeria', dialCode: '+234', examplePhone: '0801 234 5678' },
  { code: 'GH', name: 'Ghana', dialCode: '+233', examplePhone: '024 123 4567' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', examplePhone: '0712 345 678' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', examplePhone: '082 123 4567' },
  { code: 'CM', name: 'Cameroon', dialCode: '+237', examplePhone: '671 234 567' },
  { code: 'BJ', name: 'Benin', dialCode: '+229', examplePhone: '97 12 34 56' },
  { code: 'TG', name: 'Togo', dialCode: '+228', examplePhone: '90 12 34 56' },
  { code: 'NE', name: 'Niger', dialCode: '+227', examplePhone: '90 12 34 56' },
  { code: 'CI', name: "Côte d'Ivoire", dialCode: '+225', examplePhone: '07 12 34 56 78' },
  { code: 'SN', name: 'Senegal', dialCode: '+221', examplePhone: '77 123 45 67' },
  { code: 'EG', name: 'Egypt', dialCode: '+20', examplePhone: '010 1234 5678' },
  { code: 'MA', name: 'Morocco', dialCode: '+212', examplePhone: '0612 345 678' },
  { code: 'ET', name: 'Ethiopia', dialCode: '+251', examplePhone: '091 123 4567' },
  { code: 'TZ', name: 'Tanzania', dialCode: '+255', examplePhone: '0712 345 678' },
  { code: 'UG', name: 'Uganda', dialCode: '+256', examplePhone: '0712 345 678' },
  { code: 'RW', name: 'Rwanda', dialCode: '+250', examplePhone: '0788 123 456' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', examplePhone: '07700 900123' },
  { code: 'US', name: 'United States', dialCode: '+1', examplePhone: '555 234 5678' },
  { code: 'CA', name: 'Canada', dialCode: '+1', examplePhone: '416 555 0123' },
  { code: 'IE', name: 'Ireland', dialCode: '+353', examplePhone: '085 123 4567' },
  { code: 'FR', name: 'France', dialCode: '+33', examplePhone: '06 12 34 56 78' },
  { code: 'DE', name: 'Germany', dialCode: '+49', examplePhone: '0151 12345678' },
  { code: 'ES', name: 'Spain', dialCode: '+34', examplePhone: '612 34 56 78' },
  { code: 'IT', name: 'Italy', dialCode: '+39', examplePhone: '312 345 6789' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', examplePhone: '06 12345678' },
  { code: 'PT', name: 'Portugal', dialCode: '+351', examplePhone: '912 345 678' },
  { code: 'BE', name: 'Belgium', dialCode: '+32', examplePhone: '0470 12 34 56' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', examplePhone: '079 123 45 67' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', examplePhone: '050 123 4567' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', examplePhone: '050 123 4567' },
  { code: 'QA', name: 'Qatar', dialCode: '+974', examplePhone: '3312 3456' },
  { code: 'IN', name: 'India', dialCode: '+91', examplePhone: '98100 12345' },
  { code: 'PK', name: 'Pakistan', dialCode: '+92', examplePhone: '0300 1234567' },
  { code: 'CN', name: 'China', dialCode: '+86', examplePhone: '138 0013 8000' },
  { code: 'JP', name: 'Japan', dialCode: '+81', examplePhone: '090 1234 5678' },
  { code: 'KR', name: 'South Korea', dialCode: '+82', examplePhone: '010 1234 5678' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', examplePhone: '012 345 6789' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', examplePhone: '8123 4567' },
  { code: 'AU', name: 'Australia', dialCode: '+61', examplePhone: '0412 345 678' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', examplePhone: '11 91234 5678' },
  { code: 'MX', name: 'Mexico', dialCode: '+52', examplePhone: '55 1234 5678' },
];

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'yo', label: 'Yoruba', nativeName: 'Yorùbá' },
  { code: 'ig', label: 'Igbo', nativeName: 'Igbo' },
  { code: 'ha', label: 'Hausa', nativeName: 'Hausa' },
  { code: 'pcm', label: 'Nigerian Pidgin', nativeName: 'Pidgin' },
  { code: 'fr', label: 'French', nativeName: 'Français' },
  { code: 'es', label: 'Spanish', nativeName: 'Español' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية' },
];

export interface AuthLocaleStrings {
  portalBadge: string;
  welcomeCopy: string;
  trustLine: string;
  signInTab: string;
  createAccountTab: string;
  countryLabel: string;
  languageLabel: string;
  countryNumberLabel: string;
  fullNameLabel: string;
  emailOrPhoneLabel: string;
  emailOrPhoneHint: string;
  emailOptionalLabel: string;
  phoneOptionalLabel: string;
  passwordLabel: string;
  passwordHint: string;
  confirmPasswordLabel: string;
  signInButton: string;
  createAccountButton: string;
  pleaseWait: string;
  newPrompt: string;
  newAction: string;
  existingPrompt: string;
  existingAction: string;
}

export const AUTH_TRANSLATIONS: Record<LanguageCode, AuthLocaleStrings> = {
  en: {
    portalBadge: 'Member Portal',
    welcomeCopy:
      'Choose your country and language, then sign in with your email address or phone number — or create a free account — to explore laptops, pricing, training, and delivery.',
    trustLine:
      'Verified member access protects live pricing, system photos, and your saved bookings.',
    signInTab: 'Sign In',
    createAccountTab: 'Create Account',
    countryLabel: 'Country',
    languageLabel: 'Language',
    countryNumberLabel: 'Country Code',
    fullNameLabel: 'Full Name',
    emailOrPhoneLabel: 'Email Address or Phone Number',
    emailOrPhoneHint: 'Select your country code for phone login, or type your email address.',
    emailOptionalLabel: 'Email Address (Optional if entering phone)',
    phoneOptionalLabel: 'Phone Number (Optional if entering email)',
    passwordLabel: 'Password',
    passwordHint: 'Minimum 8 characters',
    confirmPasswordLabel: 'Confirm Password',
    signInButton: 'Sign In & Enter Website',
    createAccountButton: 'Create Account & Enter',
    pleaseWait: 'Please wait...',
    newPrompt: 'New here?',
    newAction: 'Create a free account',
    existingPrompt: 'Already have an account?',
    existingAction: 'Sign in instead',
  },
  yo: {
    portalBadge: 'Ẹnu-ọ̀nà Ọmọ-ẹgbẹ́',
    welcomeCopy:
      'Yan orílẹ̀-èdè àti èdè rẹ, lẹ́yìn náà wọlé pẹ̀lú ímeèlì tàbí nọ́ńbà fóònù rẹ — tàbí ṣẹ̀dá àkọọ́lẹ̀ ọ̀fẹ́ — láti rí kọ̀ǹpútà, iye owó, ìdánilẹ́kọ̀ọ́ àti ìfijiṣẹ́.',
    trustLine:
      'Ìwọlé tí a fìdí rẹ̀ múlẹ̀ ń dáàbò bo iye owó, àwọn àwòrán ẹ̀rọ àti ìforúkọsílẹ̀ rẹ.',
    signInTab: 'Wọlé',
    createAccountTab: 'Ṣẹ̀dá Àkọọ́lẹ̀',
    countryLabel: 'Orílẹ̀-èdè',
    languageLabel: 'Èdè',
    countryNumberLabel: 'Kóòdù Orílẹ̀-èdè',
    fullNameLabel: 'Orúkọ Rẹ Lẹ́kùn-únrẹ́rẹ́',
    emailOrPhoneLabel: 'Ímeèlì tàbí Nọ́ńbà Fóònù',
    emailOrPhoneHint: 'Yan kóòdù orílẹ̀-èdè rẹ fún fóònù, tàbí tẹ ímeèlì rẹ.',
    emailOptionalLabel: 'Ímeèlì (Kò pọn dandan tí o bá tẹ fóònù)',
    phoneOptionalLabel: 'Nọ́ńbà Fóònù (Kò pọn dandan tí o bá tẹ ímeèlì)',
    passwordLabel: 'Ọ̀rọ̀ Aṣínà',
    passwordHint: 'Ó kéré jù lẹ́tà mẹ́jọ (8)',
    confirmPasswordLabel: 'Jẹ́rìísí Ọ̀rọ̀ Aṣínà',
    signInButton: 'Wọlé sí Ojú-ewé',
    createAccountButton: 'Ṣẹ̀dá Àkọọ́lẹ̀ kí o Wọlé',
    pleaseWait: 'Jọ̀wọ́ dúró...',
    newPrompt: 'Ṣé tuntun ni ọ́?',
    newAction: 'Ṣẹ̀dá àkọọ́lẹ̀ ọ̀fẹ́',
    existingPrompt: 'Ṣé o ti ní àkọọ́lẹ̀ tẹ́lẹ̀?',
    existingAction: 'Wọlé dípò rẹ̀',
  },
  ig: {
    portalBadge: 'Ọnụ Ụzọ Ndị Otu',
    welcomeCopy:
      'Họrọ obodo na asụsụ gị, wee banye na email ma ọ bụ nọmba ekwentị gị — ma ọ bụ mepee akaụntụ n’efu — iji hụ laptọọpụ, ọnụahịa, ọzụzụ na nnyefe.',
    trustLine:
      'Nbanye a kwadoro na-echekwa ọnụahịa, foto kọmputa na ndekọ gị.',
    signInTab: 'Banye',
    createAccountTab: 'Mepee Akaụntụ',
    countryLabel: 'Obodo',
    languageLabel: 'Asụsụ',
    countryNumberLabel: 'Koodu Obodo',
    fullNameLabel: 'Aha Gị Zuru Ezu',
    emailOrPhoneLabel: 'Email ma ọ bụ Nọmba Ekwentị',
    emailOrPhoneHint: 'Họrọ koodu obodo gị maka ekwentị, ma ọ bụ dee email gị.',
    emailOptionalLabel: 'Email (Ọ bụghị iwu ma ọ bụrụ na i tinyere ekwentị)',
    phoneOptionalLabel: 'Nọmba Ekwentị (Ọ bụghị iwu ma ọ bụrụ na i tinyere email)',
    passwordLabel: 'Okwuntụghe',
    passwordHint: 'Opekempe mkpụrụedemede 8',
    confirmPasswordLabel: 'Kwenye Okwuntụghe',
    signInButton: 'Banye n’ime Webụsaịtị',
    createAccountButton: 'Mepee Akaụntụ ma Banye',
    pleaseWait: 'Biko chere...',
    newPrompt: 'Ọ bụ onye ọhụrụ ka ị bụ?',
    newAction: 'Mepee akaụntụ n’efu',
    existingPrompt: 'Ị nweburu akaụntụ?',
    existingAction: 'Banye kama',
  },
  ha: {
    portalBadge: 'Ƙofar Mambobi',
    welcomeCopy:
      'Zaɓi ƙasarka da harshenka, sannan ka shiga da imel ko lambar wayarka — ko ka buɗe sabon asusu kyauta — don ganin kwamfutoci, farashi, horo da isarwa.',
    trustLine:
      'Ingantaccen shiga yana kare farashi, hotunan na’urori da bayananka.',
    signInTab: 'Shiga',
    createAccountTab: 'Buɗe Asusu',
    countryLabel: 'Ƙasa',
    languageLabel: 'Harshe',
    countryNumberLabel: 'Lambar Ƙasa',
    fullNameLabel: 'Cikakken Suna',
    emailOrPhoneLabel: 'Imel ko Lambar Waya',
    emailOrPhoneHint: 'Zaɓi lambar ƙasa don shiga da waya, ko rubuta imel ɗinka.',
    emailOptionalLabel: 'Imel (Ba dole ba idan ka sa lambar waya)',
    phoneOptionalLabel: 'Lambar Waya (Ba dole ba idan ka sa imel)',
    passwordLabel: 'Kalmar Sirri',
    passwordHint: 'Akalla haruffa 8',
    confirmPasswordLabel: 'Tabbatar da Kalmar Sirri',
    signInButton: 'Shiga Cikin Shafi',
    createAccountButton: 'Buɗe Asusu ka Shiga',
    pleaseWait: 'Da fatan za a jira...',
    newPrompt: 'Sabon zuwa ne?',
    newAction: 'Buɗe asusu kyauta',
    existingPrompt: 'Kana da asusu tuni?',
    existingAction: 'Shiga maimakon haka',
  },
  pcm: {
    portalBadge: 'Member Gate',
    welcomeCopy:
      'Select your country and language, then sign in with your email or phone number — or create free account — to check laptops, price, training, and delivery.',
    trustLine:
      'Member login dey protect live prices, laptop pictures, and all your orders.',
    signInTab: 'Sign In',
    createAccountTab: 'Create Account',
    countryLabel: 'Country',
    languageLabel: 'Language',
    countryNumberLabel: 'Country Code',
    fullNameLabel: 'Full Name',
    emailOrPhoneLabel: 'Email or Phone Number',
    emailOrPhoneHint: 'Pick your country code if na phone number, or just type your email.',
    emailOptionalLabel: 'Email (Optional if you put phone)',
    phoneOptionalLabel: 'Phone Number (Optional if you put email)',
    passwordLabel: 'Password',
    passwordHint: 'At least 8 characters',
    confirmPasswordLabel: 'Confirm Password',
    signInButton: 'Sign In & Enter Site',
    createAccountButton: 'Create Account & Enter',
    pleaseWait: 'Abeg wait small...',
    newPrompt: 'First time here?',
    newAction: 'Create free account',
    existingPrompt: 'You don get account before?',
    existingAction: 'Sign in instead',
  },
  fr: {
    portalBadge: 'Portail Membre',
    welcomeCopy:
      'Choisissez votre pays et votre langue, puis connectez-vous avec votre e-mail ou numéro de téléphone — ou créez un compte gratuit — pour voir nos ordinateurs, tarifs, formations et livraisons.',
    trustLine:
      'L’accès vérifié protège les tarifs en direct, les photos système et vos réservations.',
    signInTab: 'Connexion',
    createAccountTab: 'Créer un compte',
    countryLabel: 'Pays',
    languageLabel: 'Langue',
    countryNumberLabel: 'Indicatif pays',
    fullNameLabel: 'Nom complet',
    emailOrPhoneLabel: 'Adresse e-mail ou numéro de téléphone',
    emailOrPhoneHint: 'Choisissez l’indicatif pour le téléphone, ou saisissez votre e-mail.',
    emailOptionalLabel: 'E-mail (Optionnel si téléphone saisi)',
    phoneOptionalLabel: 'Numéro de téléphone (Optionnel si e-mail saisi)',
    passwordLabel: 'Mot de passe',
    passwordHint: '8 caractères minimum',
    confirmPasswordLabel: 'Confirmer le mot de passe',
    signInButton: 'Se connecter et entrer',
    createAccountButton: 'Créer le compte et entrer',
    pleaseWait: 'Veuillez patienter...',
    newPrompt: 'Nouveau ici ?',
    newAction: 'Créer un compte gratuit',
    existingPrompt: 'Vous avez déjà un compte ?',
    existingAction: 'Se connecter',
  },
  es: {
    portalBadge: 'Portal de Miembros',
    welcomeCopy:
      'Selecciona tu país e idioma, luego inicia sesión con tu correo o número de teléfono — o crea una cuenta gratis — para ver laptops, precios, capacitación y entregas.',
    trustLine:
      'El acceso verificado protege los precios en vivo, fotos de equipos y tus pedidos guardados.',
    signInTab: 'Iniciar sesión',
    createAccountTab: 'Crear cuenta',
    countryLabel: 'País',
    languageLabel: 'Idioma',
    countryNumberLabel: 'Código de país',
    fullNameLabel: 'Nombre completo',
    emailOrPhoneLabel: 'Correo electrónico o teléfono',
    emailOrPhoneHint: 'Elige tu código de país para teléfono o escribe tu correo.',
    emailOptionalLabel: 'Correo (Opcional si ingresas teléfono)',
    phoneOptionalLabel: 'Teléfono (Opcional si ingresas correo)',
    passwordLabel: 'Contraseña',
    passwordHint: 'Mínimo 8 caracteres',
    confirmPasswordLabel: 'Confirmar contraseña',
    signInButton: 'Entrar al sitio web',
    createAccountButton: 'Crear cuenta y entrar',
    pleaseWait: 'Por favor espera...',
    newPrompt: '¿Nuevo aquí?',
    newAction: 'Crear una cuenta gratis',
    existingPrompt: '¿Ya tienes cuenta?',
    existingAction: 'Inicia sesión',
  },
  ar: {
    portalBadge: 'بوابة الأعضاء',
    welcomeCopy:
      'اختر بلدك ولغتك، ثم سجل الدخول بالبريد الإلكتروني أو رقم الهاتف — أو أنشئ حسابًا مجانيًا — لاستعراض أجهزة اللابتوب والأسعار والتدريب والتوصيل.',
    trustLine: 'يحمي الدخول الموثق الأسعار المباشرة وصور الأجهزة وطلباتك المحفوظة.',
    signInTab: 'تسجيل الدخول',
    createAccountTab: 'إنشاء حساب',
    countryLabel: 'البلد',
    languageLabel: 'اللغة',
    countryNumberLabel: 'رمز الدولة',
    fullNameLabel: 'الاسم الكامل',
    emailOrPhoneLabel: 'البريد الإلكتروني أو رقم الهاتف',
    emailOrPhoneHint: 'اختر رمز الدولة للدخول برقم الهاتف، أو اكتب بريدك الإلكتروني.',
    emailOptionalLabel: 'البريد الإلكتروني (اختياري عند إدخال الهاتف)',
    phoneOptionalLabel: 'رقم الهاتف (اختياري عند إدخال البريد)',
    passwordLabel: 'كلمة المرور',
    passwordHint: '8 أحرف على الأقل',
    confirmPasswordLabel: 'تأكيد كلمة المرور',
    signInButton: 'تسجيل الدخول للموقع',
    createAccountButton: 'إنشاء حساب والدخول',
    pleaseWait: 'يرجى الانتظار...',
    newPrompt: 'جديد هنا؟',
    newAction: 'إنشاء حساب مجاني',
    existingPrompt: 'لديك حساب بالفعل؟',
    existingAction: 'تسجيل الدخول بدلاً من ذلك',
  },
};

export function getAuthStrings(code: string): AuthLocaleStrings {
  if (code in AUTH_TRANSLATIONS) {
    return AUTH_TRANSLATIONS[code as LanguageCode];
  }
  return AUTH_TRANSLATIONS.en;
}
